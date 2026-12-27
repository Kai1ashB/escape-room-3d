// In-game voice chat (skeleton).
//
// Topology: a star through the room's host, like the game data (net.js). The host places one
// PeerJS media call to each guest; guests never call each other, so no player ever learns
// another guest's IP address. The guest sends its voice up channel 0 of that call; the host
// sends back up to VOICE_SLOTS channels, channel k carrying the player whose `slot` is k
// (see relaySlots in voice-logic.js). The host forwards a remote track straight into the
// other calls with RTCRtpSender.replaceTrack, and only while that player's mic is on, so a
// quiet room costs no bandwidth. The room relays a tiny `{ t: 'voice', micOn }` message so
// everyone knows whose mic is on.
//
// Every call starts with a silent placeholder track, so listening needs no permission
// prompt. The microphone is only requested when the player turns it on; it is then swapped
// into every call with RTCRtpSender.replaceTrack (no renegotiation). Push-to-talk, mute and
// open mic just toggle the mic track's `enabled` flag (a disabled track sends silence).
//
// Remote voices are plain room-wide audio: everyone hears everyone at full volume in both ears, wherever they
// stand. A map whose puzzles depend on distance opts in with `proximityVoice: true` (none do
// yet); then each voice plays through its PannerNode at that player's position, with the
// listener at the camera. Output goes through a pluggable adapter
// (voice-output.js): by default voice.js runs its own AudioContext; call
// useAudioEngine(audio) to route through the shared audio engine instead.
//
// Done:
//   - star through the host with join/leave handling, retry with backoff when a call fails or drops,
//     calls that arrive before we're ready are picked up, full cleanup on leaving the room
//   - mic on/off (getUserMedia with echo cancellation, noise suppression, auto gain),
//     clear messages for blocked / missing / busy microphones and insecure pages
//   - push-to-talk (hold V) and open mic, mute, deafen, per-player volume (saved by name),
//     settings in the pause menu, persisted in localStorage
//   - HUD: your mic state and who's speaking (AnalyserNode level + hysteresis); elements
//     anywhere with data-player-id="<id>" also get the class `voice-speaking`
//   - `?debug=1` exposes window.__voice for tests (nothing is exposed otherwise)
// Next:
//   - noise gate / VAD for open mic (send silence below a level instead of room noise)
//   - TURN: calls use PeerJS's default ICE servers (Google STUN + PeerJS's free public TURN
//     relays). That relay is best-effort and shared; for reliable voice behind strict or
//     symmetric NATs, run our own TURN (e.g. coturn) and pass it via Peer `config.iceServers`
//     in net.js. Audio through a relay also adds latency and relay bandwidth (~40 kbit/s per
//     voice per direction with Opus). The host uploads each open mic to every other guest:
//     at most (n-1)·(n-2) forwarded voices, ~1.7 Mbit/s if all 8 players talk at once.
//   - voice activity in puzzles (e.g. a "speak to open" door) using the speaking detector
//   - occlusion (walls/door muffling via a lowpass), reverb per room, device picker
//   - Chrome's echo cancellation doesn't always cancel audio played through Web Audio;
//     headphones are recommended until that is solved (e.g. by playing via <audio> sinks)
import './voice.css';
import { on, emit } from './events.js';
import {
  micStatus, MIC_LABELS, VOICE_SLOTS, relaySlots, voiceLines, micOnSignal, micErrorMessage, volumeFor, effectiveGain,
  loadSettings, saveSettings, rmsLevel, createSpeakingDetector, applyVoiceMessage, MAX_VOLUME, tuneOpus,
} from './voice-logic.js';
import { createDefaultOutput, createEngineOutput, createVoiceStrip } from './voice-output.js';
import { audio } from './audio.js';

const PTT_CODE = 'KeyV';
const PTT_MODES = ['play', 'keypad', 'waiting', 'pause']; // where holding V talks (not while typing in chat)
const HEAD_OFFSET = 1.6; // other players' models stand on their feet; voices come from eye level
const CALL_TIMEOUT_MS = 10000;
const DISCONNECT_GRACE_MS = 5000;
const RETRY_MS = [1000, 2000, 4000, 8000];
const UNKNOWN_GRACE_MS = 10000;
const LEVEL_INTERVAL_MS = 80;
const DEBUG = new URLSearchParams(location.search).get('debug') === '1';
const MIC_CONSTRAINTS = {
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  video: false,
};

const $ = (id) => document.getElementById(id);
const settings = loadSettings();

let output = null; // current output adapter (created lazily)
const defaultMakeOutput = () => createDefaultOutput();
let makeOutput = defaultMakeOutput;
let session = null;
let selfId = null;
let isHost = false;
let hostId = null;
let gameMode = 'lobby';
let players = []; // latest state.players
let others = null; // Map id -> { mesh, target } from main.js
const peers = new Map(); // id -> peer record (see newPeer)
const remoteMic = new Map(); // id -> micOn, from the room
const mic = { stream: null, track: null, hardwareMuted: false, pending: false, error: '', source: null, analyzer: null, buf: null, level: 0, detector: createSpeakingDetector(), speaking: false };
let micGen = 0;
let silent = null; // { context, track }
let pttHeld = false;
let lastSentMicOn = false;
let levelTimer = null;
let noteTimer = null;

// ---------- Output ----------
function ensureOutput() {
  if (!output) output = makeOutput();
  return output;
}

// Switch where voices play (rebuilds every live audio graph on the new context).
export function setOutput(adapter) {
  const old = output;
  for (const rec of peers.values()) disconnectGraph(rec);
  detachMicAnalyzer();
  output = adapter;
  if (old && old !== adapter) old.dispose();
  for (const rec of peers.values()) connectGraph(rec);
  attachMicAnalyzer();
  syncSenders(); // the silent placeholder lives on the output's context
}

// Route voices through the shared audio engine (client/audio.js). One line in main.js:
//   import { audio } from './audio.js'; import { useAudioEngine } from './voice.js'; useAudioEngine(audio);
export function useAudioEngine(audio) {
  makeOutput = () => createEngineOutput(audio);
  setOutput(makeOutput());
}

function silentTrack() {
  const { context } = ensureOutput();
  if (!silent || silent.context !== context || silent.track.readyState === 'ended') {
    silent?.track.stop();
    // A MediaStreamDestination with nothing connected produces a silent audio track
    silent = { context, track: context.createMediaStreamDestination().stream.getAudioTracks()[0] };
  }
  return silent.track;
}

const sendTrack = () => mic.track && !mic.hardwareMuted ? mic.track : silentTrack();
const outStream = () => new MediaStream([sendTrack()]);

// The audio channels of a call, in m-line order
function lines(pc) {
  if (!pc || pc.connectionState === 'closed') return [];
  return voiceLines(pc.getTransceivers().filter((t) => t.receiver.track?.kind === 'audio'));
}

function audioSenders(pc) {
  return lines(pc).map((t) => t.sender);
}

// Voice goes ahead of other traffic when the connection is busy (and the browser allows it)
function prioritize(pc) {
  for (const sender of audioSenders(pc)) {
    try {
      const p = sender.getParameters();
      if (!p.encodings?.length) continue;
      for (const e of p.encodings) { e.priority = 'high'; e.networkPriority = 'high'; }
      sender.setParameters(p).catch(() => {});
    } catch {}
  }
}

function setSender(sender, track) {
  if (sender && sender.track !== track) sender.replaceTrack(track).catch((err) => console.warn('[voice] replaceTrack failed', err));
}

// Put the right audio on every outgoing channel
function syncSenders() {
  if (!session) return;
  if (isHost) return routeHost();
  const link = peers.get(hostId);
  setSender(lines(link?.call?.peerConnection)[0]?.sender, sendTrack());
}

// Host: forward each voice to every other guest, on the speaker's channel
function routeHost() {
  const sending = (id) => (id === selfId ? Boolean(mic.track) && !mic.hardwareMuted : remoteMic.get(id) === true && Boolean(peers.get(id)?.inTrack));
  const trackOf = (id) => (id == null ? null : id === selfId ? (mic.hardwareMuted ? null : mic.track) : peers.get(id)?.inTrack ?? null);
  for (const rec of peers.values()) {
    if (rec.state !== 'connected') continue;
    const chans = lines(rec.call?.peerConnection);
    relaySlots(players, rec.id, sending).forEach((id, k) => setSender(chans[k]?.sender, trackOf(id)));
  }
}

// Guest: each player's voice is the host call's channel for their slot
function routeGuest() {
  if (!session || isHost) return;
  const link = peers.get(hostId);
  const up = link?.state === 'connected';
  const chans = up ? lines(link.call?.peerConnection) : [];
  for (const rec of peers.values()) {
    const slot = playerById(rec.id)?.slot;
    const track = up && Number.isInteger(slot) && slot < VOICE_SLOTS ? chans[slot]?.receiver.track ?? null : null;
    if (rec !== link) rec.state = up ? 'connected' : 'connecting';
    if (track && rec.inTrack !== track) {
      rec.inTrack = track;
      attachStream(rec, new MediaStream([track]));
    } else if (!track && rec.inTrack) {
      rec.inTrack = null;
      detachStream(rec);
    }
  }
}

// ---------- Mic ----------
function status() {
  return micStatus({ hasMic: Boolean(mic.track), pending: mic.pending, mode: settings.mode, muted: settings.muted, sourceMuted: mic.hardwareMuted, pttHeld });
}

function applyTransmit() {
  const st = status();
  if (mic.track) mic.track.enabled = st.transmitting;
  const micOn = micOnSignal({ hasMic: Boolean(mic.track), muted: settings.muted, sourceMuted: mic.hardwareMuted });
  if (session && micOn !== lastSentMicOn) {
    lastSentMicOn = micOn;
    session.send({ t: 'voice', micOn });
  }
  syncSenders();
  renderHud();
  renderSettings();
}

async function enableMic() {
  settings.micWanted = true;
  saveSettings(settings);
  ensureOutput().resume();
  if (mic.track || mic.pending) return;
  if (!navigator.mediaDevices?.getUserMedia) return micFailed({ name: 'insecure' });
  const gen = ++micGen;
  mic.pending = true;
  mic.error = '';
  applyTransmit();
  try {
    const stream = await navigator.mediaDevices.getUserMedia(MIC_CONSTRAINTS);
    const track = stream.getAudioTracks()[0];
    if (gen !== micGen || !track) {
      stream.getTracks().forEach((t) => t.stop());
      if (gen === micGen) micFailed({ name: 'NotFoundError' });
      return;
    }
    track.enabled = false; // applyTransmit decides; never leak audio while push-to-talk is idle
    mic.stream = stream;
    mic.track = track;
    mic.hardwareMuted = track.muted;
    const onSourceMuteChange = () => {
      if (mic.track !== track || mic.hardwareMuted === track.muted) return;
      mic.hardwareMuted = track.muted;
      applyTransmit();
    };
    track.addEventListener('mute', onSourceMuteChange);
    track.addEventListener('unmute', onSourceMuteChange);
    track.addEventListener('ended', () => {
      if (mic.track !== track) return;
      disableMic();
      micFailed({ name: 'ended' });
    });
    mic.pending = false;
    attachMicAnalyzer();
    syncSenders();
    applyTransmit();
  } catch (err) {
    if (gen === micGen) micFailed(err);
  } finally {
    if (gen === micGen && mic.pending) {
      mic.pending = false;
      applyTransmit();
    }
  }
}

function micFailed(err) {
  mic.pending = false;
  mic.error = micErrorMessage(err);
  settings.micWanted = false;
  saveSettings(settings);
  showNote(mic.error, 8000);
  applyTransmit();
}

// keepWanted: release the device (e.g. leaving the room) but remember the player wants it on
function disableMic({ keepWanted = false } = {}) {
  micGen++;
  mic.pending = false;
  if (!keepWanted) {
    settings.micWanted = false;
    saveSettings(settings);
  }
  detachMicAnalyzer();
  mic.stream?.getTracks().forEach((t) => t.stop());
  mic.stream = mic.track = null;
  mic.hardwareMuted = false;
  mic.speaking = false;
  syncSenders();
  applyTransmit();
}

function attachMicAnalyzer() {
  if (!mic.stream || mic.analyzer) return;
  const { context } = ensureOutput();
  mic.source = context.createMediaStreamSource(mic.stream);
  mic.analyzer = context.createAnalyser();
  mic.analyzer.fftSize = 1024;
  mic.buf = new Float32Array(mic.analyzer.fftSize);
  mic.source.connect(mic.analyzer); // analyzers are pulled without reaching the speakers: no self-monitoring
}

function detachMicAnalyzer() {
  mic.source?.disconnect();
  mic.source = mic.analyzer = mic.buf = null;
  mic.detector.reset();
}

// Turn the mic back on at room entry only if the browser won't prompt (permission granted earlier).
async function restoreMic() {
  if (!settings.micWanted) return;
  let granted = false;
  try {
    granted = (await navigator.permissions?.query({ name: 'microphone' }))?.state === 'granted';
  } catch { /* browsers without the microphone permission query */ }
  if (granted && session) enableMic();
  else if (!granted) {
    settings.micWanted = false;
    saveSettings(settings);
    renderSettings();
  }
}

// ---------- Calls ----------
function newPeer(id) {
  const rec = {
    id,
    caller: isHost, // the host calls every guest; guests only answer the host
    call: null,
    inTrack: null, // this player's voice as it arrives here
    state: 'idle', // idle | connecting | connected
    seen: false, // listed in the room's players
    retries: 0,
    timers: {}, // connect, disconnect, retry, grace
    stream: null,
    audioEl: null,
    source: null,
    analyzer: null,
    buf: null,
    strip: null, // their volume slider
    panner: null,
    pos: null, // last position given to the panner
    detector: createSpeakingDetector(),
    speaking: false,
    level: 0,
  };
  peers.set(id, rec);
  return rec;
}

function clearTimer(rec, name) {
  clearTimeout(rec.timers[name]);
  delete rec.timers[name];
}

// Bring the calls in line with the room's player list.
function reconcile() {
  if (!session) return;
  const ids = new Set(players.map((p) => p.id).filter((id) => id !== selfId));
  for (const id of ids) {
    const rec = peers.get(id) || newPeer(id);
    rec.seen = true;
    clearTimer(rec, 'grace');
    if (rec.caller && !rec.call && !rec.timers.retry) placeCall(rec);
  }
  for (const rec of [...peers.values()]) if (rec.seen && !ids.has(rec.id)) removePeer(rec.id);
  if (isHost) routeHost();
  else routeGuest();
  renderVolumes();
}

function placeCall(rec) {
  if (!session || session.peer.destroyed || !isHost) return;
  const peerId = session.peerIdOf?.(rec.id);
  let call = null;
  try {
    // One channel per slot. Placeholders for now: once connected, routeHost puts each voice
    // on its channel (or nothing).
    const { context } = ensureOutput();
    const chans = Array.from({ length: VOICE_SLOTS }, () => context.createMediaStreamDestination().stream.getAudioTracks()[0]);
    if (peerId) call = session.peer.call(peerId, new MediaStream(chans), { metadata: { voice: 2, room: session.code }, sdpTransform: tuneOpus });
  } catch (err) {
    console.warn('[voice] call failed', err);
  }
  if (call) bindCall(rec, call);
  else scheduleRetry(rec);
}

function onIncomingCall(call) {
  if (call.metadata?.voice !== 2) return call.close(); // not ours (or an older version)
  // Only the room's host may call us: nobody else should even know our PeerJS id
  if (!session || isHost || call.metadata.room !== session.code || call.peer !== session.hostPeerId) return call.close();
  let rec = peers.get(hostId);
  if (!rec) {
    rec = newPeer(hostId);
    rec.timers.grace = setTimeout(() => { if (!rec.seen) removePeer(rec.id); }, UNKNOWN_GRACE_MS);
  }
  if (rec.call) dropCall(rec); // a fresh call from them replaces a stale one
  clearTimer(rec, 'retry');
  call.answer(outStream(), { sdpTransform: tuneOpus });
  bindCall(rec, call);
}

// Calls that reached our PeerJS object before we listened (e.g. while the welcome was in flight)
function answerWaitingCalls(peer) {
  for (const list of Object.values(peer.connections ?? {})) {
    for (const conn of list) {
      if (conn.type === 'media' && !conn.open && !conn.localStream && conn.metadata?.voice === 2) onIncomingCall(conn);
    }
  }
}

function bindCall(rec, call) {
  rec.call = call;
  rec.state = 'connecting';
  clearTimer(rec, 'connect');
  rec.timers.connect = setTimeout(() => { if (rec.call === call && rec.state !== 'connected') callDropped(rec, call); }, CALL_TIMEOUT_MS);

  call.on('stream', () => {
    if (rec.call !== call) return;
    rec.state = 'connected';
    prioritize(call.peerConnection);
    rec.retries = 0;
    clearTimer(rec, 'connect');
    if (isHost) {
      // The guest's voice arrives on channel 0
      const track = lines(call.peerConnection)[0]?.receiver.track ?? null;
      if (track && rec.inTrack !== track) {
        rec.inTrack = track;
        attachStream(rec, new MediaStream([track]));
      }
    } else routeGuest();
    syncSenders();
    // The host's channel placeholders are replaced by now
    if (isHost) for (const t of call.localStream?.getTracks() ?? []) if (t !== mic.track) t.stop();
    renderHud();
  });
  call.on('close', () => callDropped(rec, call));
  call.on('error', () => callDropped(rec, call));

  const pc = call.peerConnection;
  pc?.addEventListener('connectionstatechange', () => {
    if (rec.call !== call) return;
    const s = pc.connectionState;
    if (s === 'failed' || s === 'closed') callDropped(rec, call);
    else if (s === 'disconnected') {
      clearTimer(rec, 'disconnect');
      rec.timers.disconnect = setTimeout(() => {
        if (rec.call === call && pc.connectionState !== 'connected') callDropped(rec, call);
      }, DISCONNECT_GRACE_MS);
    } else if (s === 'connected') clearTimer(rec, 'disconnect');
  });
}

function callDropped(rec, call) {
  if (rec.call !== call) return;
  dropCall(rec);
  if (peers.get(rec.id) === rec && session && rec.caller) scheduleRetry(rec);
  if (isHost) routeHost(); // stop forwarding their voice
  else routeGuest(); // everyone's voice came through that call
  renderHud();
}

function dropCall(rec) {
  clearTimer(rec, 'connect');
  clearTimer(rec, 'disconnect');
  detachStream(rec);
  rec.inTrack = null;
  const call = rec.call;
  rec.call = null;
  rec.state = 'idle';
  try { call?.close(); } catch { /* already gone */ }
}

function scheduleRetry(rec) {
  clearTimer(rec, 'retry');
  const delay = RETRY_MS[Math.min(rec.retries, RETRY_MS.length - 1)];
  rec.retries++;
  rec.timers.retry = setTimeout(() => {
    delete rec.timers.retry;
    if (peers.get(rec.id) === rec && session && !rec.call) placeCall(rec);
  }, delay);
}

function removePeer(id) {
  const rec = peers.get(id);
  if (!rec) return;
  for (const name of Object.keys(rec.timers)) clearTimer(rec, name);
  dropCall(rec);
  peers.delete(id);
  remoteMic.delete(id);
  markSpeaking(id, false);
  renderHud();
  renderVolumes();
}

// ---------- Remote audio ----------
function attachStream(rec, stream) {
  detachStream(rec);
  rec.stream = stream;
  // Chrome quirk: a remote WebRTC stream fed to Web Audio stays silent unless a media
  // element is also playing it. The element is muted; the sound comes out of Web Audio.
  const el = new Audio();
  el.muted = true;
  el.srcObject = stream;
  el.play?.().catch(() => {});
  rec.audioEl = el;
  connectGraph(rec);
}

function detachStream(rec) {
  disconnectGraph(rec);
  if (rec.audioEl) {
    rec.audioEl.pause();
    rec.audioEl.srcObject = null;
  }
  rec.audioEl = rec.stream = null;
  rec.speaking = false;
  rec.level = 0;
  rec.detector.reset();
  markSpeaking(rec.id, false);
}

function connectGraph(rec) {
  if (!rec.stream || rec.source) return;
  const out = ensureOutput();
  const { context } = out;
  rec.source = context.createMediaStreamSource(rec.stream);
  rec.analyzer = context.createAnalyser(); // before the volume, so speaking shows even when deafened
  rec.analyzer.fftSize = 1024;
  rec.buf = new Float32Array(rec.analyzer.fftSize);
  rec.panner = proximity ? out.createPanner({ position: positionOf(rec.id) }) : out.createDirect();
  rec.source.connect(rec.analyzer);
  rec.strip = createVoiceStrip(context);
  rec.analyzer.connect(rec.strip.input);
  rec.strip.output.connect(rec.panner.input);
  applyVolume(rec);
}

function disconnectGraph(rec) {
  rec.source?.disconnect();
  rec.analyzer?.disconnect();
  rec.strip?.disconnect();
  rec.panner?.disconnect();
  rec.source = rec.analyzer = rec.buf = rec.strip = rec.panner = null;
}

function applyVolume(rec) {
  rec.strip?.setVolume(effectiveGain({ volume: volumeFor(settings, nameOf(rec.id)), deafened: settings.deafened }));
}

let proximity = false; // the current map's proximityVoice
function positionOf(id) {
  if (!proximity) return null; // room-wide voices have no place
  const o = others?.get(id);
  const p = o?.mesh?.position;
  return p ? { x: p.x, y: p.y + (o.eye ?? HEAD_OFFSET), z: p.z } : null; // o.eye is lower while crouching
}

// ---------- Speaking detection ----------
function measureLevels() {
  const now = performance.now();
  let changed = false;
  for (const rec of peers.values()) {
    if (!rec.analyzer) continue;
    rec.analyzer.getFloatTimeDomainData(rec.buf);
    rec.level = rmsLevel(rec.buf);
    const speaking = rec.detector.update(rec.level, now);
    if (speaking !== rec.speaking) {
      rec.speaking = speaking;
      markSpeaking(rec.id, speaking);
      changed = true;
    }
  }
  let selfSpeaking = false;
  mic.level = 0;
  if (mic.analyzer) {
    mic.analyzer.getFloatTimeDomainData(mic.buf);
    mic.level = rmsLevel(mic.buf);
  }
  if (mic.analyzer && status().transmitting) selfSpeaking = mic.detector.update(mic.level, now);
  else mic.detector.reset();
  if (selfSpeaking !== mic.speaking) {
    mic.speaking = selfSpeaking;
    markSpeaking(selfId, selfSpeaking);
    changed = true;
  }
  if (changed) renderHud();
}

// Lets any players list mark speakers: give an element data-player-id="<id>"
function markSpeaking(id, speaking) {
  if (id == null) return;
  emit('voice-speaking', { id, speaking }); // the 3D characters move their mouths
  document.querySelectorAll(`[data-player-id="${CSS.escape(String(id))}"]`).forEach((el) => el.classList.toggle('voice-speaking', speaking));
}

// ---------- UI ----------
const playerById = (id) => players.find((p) => p.id === id);
const nameOf = (id) => playerById(id)?.name ?? 'Player';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const hud = $('hud-voice');
hud.innerHTML = '<div class="vc-self"><span class="vc-icon"></span><span class="vc-label"></span></div><ul class="vc-roster"></ul><div class="vc-note"></div>';

function renderHud() {
  if (!hud) return;
  const st = status();
  const self = hud.querySelector('.vc-self');
  self.dataset.state = st.state;
  self.classList.toggle('speaking', mic.speaking);
  self.classList.toggle('deafened', settings.deafened);
  hud.querySelector('.vc-label').textContent = MIC_LABELS[st.state] + (settings.deafened ? ' · deafened' : '');

  // Players with their mic on, or audibly talking; speakers light up
  const rows = [];
  for (const p of players) {
    if (p.id === selfId) continue;
    const rec = peers.get(p.id);
    const micOn = remoteMic.get(p.id) === true;
    const speaking = Boolean(rec?.speaking);
    if (!micOn && !speaking) continue;
    const volume = volumeFor(settings, p.name);
    const silenced = settings.deafened || volume === 0;
    rows.push(`<li class="vc-p${speaking ? ' speaking' : ''}${silenced ? ' silenced' : ''}${rec?.state === 'connected' ? '' : ' offline'}" data-id="${escapeHtml(p.id)}">`
      + `<span class="vc-dot" style="--c:${escapeHtml(p.color)}"></span>${escapeHtml(p.name)}</li>`);
  }
  hud.querySelector('.vc-roster').innerHTML = rows.join('');
}

function showNote(text, ms = 3500) {
  const el = hud?.querySelector('.vc-note');
  if (!el) return;
  el.textContent = text;
  clearTimeout(noteTimer);
  if (ms) noteTimer = setTimeout(() => { el.textContent = ''; }, ms);
}

const panel = $('pause-voice');
panel.innerHTML = `
  <div class="vc-settings">
    <div class="vc-title">Voice chat</div>
    <div class="vc-buttons">
      <button type="button" id="vc-mic"></button>
      <button type="button" id="vc-mute" aria-pressed="false">Mute</button>
      <button type="button" id="vc-deafen" aria-pressed="false">Deafen</button>
    </div>
    <div class="vc-modes">
      <label class="check"><input type="radio" name="vc-mode" value="ptt" /> Push-to-talk (V)</label>
      <label class="check"><input type="radio" name="vc-mode" value="open" /> Open mic</label>
    </div>
    <p id="vc-msg" class="note"></p>
    <details id="vc-volumes-box"><summary>Player volume</summary><div id="vc-volumes"></div></details>
  </div>`;

function renderSettings() {
  if (!panel) return;
  const st = status();
  const micBtn = $('vc-mic');
  micBtn.textContent = st.state === 'pending' ? 'Starting mic…' : mic.track ? 'Turn mic off' : 'Turn mic on';
  micBtn.disabled = st.state === 'pending';
  micBtn.classList.toggle('on', Boolean(mic.track));
  $('vc-mute').setAttribute('aria-pressed', String(settings.muted));
  $('vc-mute').textContent = settings.muted ? 'Unmute' : 'Mute';
  $('vc-deafen').setAttribute('aria-pressed', String(settings.deafened));
  $('vc-deafen').textContent = settings.deafened ? 'Undeafen' : 'Deafen';
  for (const r of panel.querySelectorAll('input[name="vc-mode"]')) r.checked = r.value === settings.mode;
  const msg = $('vc-msg');
  msg.textContent = mic.error || (mic.track ? '' : 'You can hear everyone without a mic. Turn it on to talk.');
  msg.classList.toggle('error', Boolean(mic.error));
}

let volumesKey = '';
function renderVolumes(force = false) {
  const box = $('vc-volumes');
  if (!box) return;
  const list = players.filter((p) => p.id !== selfId);
  const key = JSON.stringify(list.map((p) => [p.id, p.name]));
  if (!force && key === volumesKey) return;
  volumesKey = key;
  box.innerHTML = list.length
    ? list.map((p) => {
      const v = volumeFor(settings, p.name);
      return `<label class="field vc-vol"><span><span class="vc-who">${escapeHtml(p.name)}</span> <b>${Math.round(v * 100)}%</b></span>`
        + `<input type="range" min="0" max="${MAX_VOLUME}" step="0.05" value="${v}" data-name="${escapeHtml(p.name)}" /></label>`;
    }).join('')
    : '<p class="note">Nobody else is here yet.</p>';
}

$('vc-mic').addEventListener('click', () => (mic.track ? disableMic() : enableMic()));
$('vc-mute').addEventListener('click', () => {
  settings.muted = !settings.muted;
  saveSettings(settings);
  applyTransmit();
});
$('vc-deafen').addEventListener('click', () => {
  settings.deafened = !settings.deafened;
  saveSettings(settings);
  ensureOutput().resume();
  for (const rec of peers.values()) applyVolume(rec);
  renderHud();
  renderSettings();
});
panel.addEventListener('change', (e) => {
  if (e.target.name !== 'vc-mode') return;
  settings.mode = e.target.value;
  saveSettings(settings);
  applyTransmit();
});
panel.addEventListener('input', (e) => {
  const name = e.target.dataset?.name;
  if (name === undefined) return;
  settings.volumes[name] = Number(e.target.value);
  saveSettings(settings);
  e.target.previousElementSibling.querySelector('b').textContent = `${Math.round(Number(e.target.value) * 100)}%`;
  for (const rec of peers.values()) if (nameOf(rec.id) === name) applyVolume(rec);
  renderHud();
});

// ---------- Push-to-talk ----------
function setPtt(held) {
  if (pttHeld === held) return;
  pttHeld = held;
  if (held && !mic.track && !mic.pending) showNote('Your mic is off · press Esc and turn it on under Voice chat');
  applyTransmit();
}
addEventListener('keydown', (e) => {
  if (e.code === PTT_CODE && !e.repeat && session && PTT_MODES.includes(gameMode)) setPtt(true);
});
addEventListener('keyup', (e) => { if (e.code === PTT_CODE) setPtt(false); });
addEventListener('blur', () => setPtt(false));

// ---------- Game events ----------
// Voice chat needs Web Audio. Without it, stay out of the way: no handlers, just a note.
const VOICE_SUPPORTED = Boolean(globalThis.AudioContext || globalThis.webkitAudioContext);
const onVoice = VOICE_SUPPORTED ? on : () => {};

onVoice('gesture', () => ensureOutput().resume());

onVoice('mode', ({ mode }) => {
  gameMode = mode;
  if (!PTT_MODES.includes(mode)) setPtt(false);
  if (mode === 'pause') {
    renderSettings();
    renderVolumes(true);
  }
});

// Play voices through the shared audio engine (one listener, the Voice volume slider),
// once a click or key press has let the browser start audio. Without Web Audio the
// default output stays in place.
onVoice('game-enter', () => {
  if (makeOutput !== defaultMakeOutput) return;
  if (audio.context && audio.buses?.voice) useAudioEngine(audio);
});

onVoice('game-enter', ({ session: s, state, camera, others: o, map }) => {
  proximity = map?.proximityVoice === true;
  if (session) leave();
  session = s;
  selfId = s.selfId;
  isHost = Boolean(s.isHost);
  hostId = s.hostId;
  others = o;
  players = state?.players ?? [];
  lastSentMicOn = false;
  ensureOutput().resume();
  s.peer.on('call', onIncomingCall);
  answerWaitingCalls(s.peer);
  reconcile();
  levelTimer = setInterval(measureLevels, LEVEL_INTERVAL_MS);
  if (camera) ensureOutput().updateListener(camera);
  applyTransmit();
  restoreMic();
});

onVoice('state', ({ state }) => {
  if (!session) return;
  players = state.players;
  reconcile();
  for (const rec of peers.values()) applyVolume(rec); // names may have arrived
  renderHud();
});

onVoice('player-joined', ({ player }) => {
  if (!session) return;
  // Newcomers don't know whose mic is on yet: tell them again
  if (lastSentMicOn) session.send({ t: 'voice', micOn: true });
  if (!players.some((p) => p.id === player.id)) players = [...players, player];
  reconcile();
});

onVoice('player-left', ({ id }) => removePeer(id));

onVoice('net:voice', (msg) => {
  if (msg.id === selfId) return;
  if (!applyVoiceMessage(remoteMic, msg)) return;
  if (isHost) routeHost(); // start or stop forwarding them
  renderHud();
});

onVoice('tick', ({ camera, others: o }) => {
  if (!session || !output) return;
  others = o ?? others;
  output.updateListener(camera);
  for (const rec of peers.values()) {
    if (!rec.panner) continue;
    const pos = positionOf(rec.id);
    if (pos) rec.panner.setPosition((rec.pos = pos));
  }
});

// The same room, a new game: calls and microphones carry on. Only a map with its own idea of
// where voices come from needs them wired up again.
onVoice('game-restart', ({ map }) => {
  const next = map?.proximityVoice === true;
  if (next === proximity) return;
  proximity = next;
  for (const rec of peers.values()) if (rec.source) { disconnectGraph(rec); connectGraph(rec); }
});

onVoice('game-leave', leave);

function leave() {
  if (!session) return;
  session.peer.off('call', onIncomingCall);
  for (const id of [...peers.keys()]) removePeer(id);
  disableMic({ keepWanted: true });
  clearInterval(levelTimer);
  levelTimer = null;
  remoteMic.clear();
  session = null;
  selfId = null;
  isHost = false;
  hostId = null;
  others = null;
  players = [];
  pttHeld = false;
  lastSentMicOn = false;
  volumesKey = '';
  showNote('', 0);
  renderHud();
}

renderHud();
renderSettings();

// ---------- Test hooks (only with ?debug=1) ----------
if (DEBUG) {
  window.__voice = {
    peers: () => [...peers.values()].map((r) => ({
      id: r.id, caller: r.caller, state: r.state, seen: r.seen, hasStream: Boolean(r.stream),
      pc: (r.call ?? (isHost ? null : peers.get(hostId)?.call))?.peerConnection?.connectionState ?? null, speaking: r.speaking, level: r.level, pos: r.pos ?? null,
    })),
    level: (id) => peers.get(id)?.level ?? 0,
    // Highest level heard from a player over the next `ms` milliseconds
    sample: (id, ms = 1500) => new Promise((resolve) => {
      let max = 0;
      const t = setInterval(() => { max = Math.max(max, peers.get(id)?.level ?? 0); }, 20);
      setTimeout(() => { clearInterval(t); resolve(max); }, ms);
    }),
    // Highest level of everything voice chat plays (after volume/deafen) over `ms` milliseconds
    sampleOutput: (ms = 1500) => new Promise((resolve) => {
      const out = ensureOutput();
      if (!out.bus) return resolve(null);
      const analyzer = out.context.createAnalyser();
      analyzer.fftSize = 1024;
      const buf = new Float32Array(analyzer.fftSize);
      out.bus.connect(analyzer);
      let max = 0;
      const t = setInterval(() => { analyzer.getFloatTimeDomainData(buf); max = Math.max(max, rmsLevel(buf)); }, 20);
      setTimeout(() => { clearInterval(t); out.bus.disconnect(analyzer); resolve(max); }, ms);
    }),
    self: () => ({ id: selfId, ...status(), micOn: Boolean(mic.track) && !mic.hardwareMuted, trackEnabled: mic.track?.enabled ?? null, hardwareMuted: mic.hardwareMuted, error: mic.error, speaking: mic.speaking, level: mic.level ?? 0 }),
    settings: () => JSON.parse(JSON.stringify(settings)),
    remoteMic: () => Object.fromEntries(remoteMic),
    output: () => ({ kind: output?.kind ?? null, state: output?.context.state ?? null }),
    useAudioEngine,
    // Simulate the network dropping a call (as if the connection failed)
    breakCall: (id) => {
      const rec = peers.get(id);
      if (!rec?.call) return false;
      rec.call.peerConnection?.close();
      callDropped(rec, rec.call);
      return true;
    },
    listener: () => {
      const l = output?.context.listener;
      return l?.positionX ? [l.positionX.value, l.positionY.value, l.positionZ.value] : null;
    },
    senders: () => [...peers.values()].filter((r) => r.call).map((r) => audioSenders(r.call.peerConnection).map((s) => s.track?.label ?? null)),
    // Host: who each guest's channels carry right now ({ guestId: [playerId|null, ...] })
    routes: () => Object.fromEntries([...peers.values()].filter((r) => r.call).map((r) => [r.id, audioSenders(r.call.peerConnection).map((s) => {
      if (!s.track) return null;
      if (s.track === mic.track) return selfId;
      return [...peers.values()].find((o) => o.inTrack === s.track)?.id ?? '?';
    })])),
    // Remote connections this browser has: PeerJS ids of everyone it talks to directly
    directPeers: () => [...new Set(Object.entries(session?.peer?.connections ?? {}).filter(([, l]) => l.some((c) => c.open)).map(([id]) => id))],
  };
}

// Without Web Audio, replace the (already drawn) voice settings with a short note.
// This runs last so nothing above writes into controls that are gone.
if (!VOICE_SUPPORTED && panel) {
  panel.innerHTML = '<p class="note">Voice chat isn\'t available in this browser.</p>';
}
