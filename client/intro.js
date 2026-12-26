// The intro before a map: the waiting room where everyone gets ready, and the clip (a flight through
// the map itself, with captions) that then plays on every screen at once. Which maps have one: those
// with info.intro in their rules and `intro` in their client (its shape is in intro-clip.js, plus
// waiting: { from, to } for the picture behind the waiting room, first(you), story: [...], music: a
// score for intro-music.js, exposure: how much brighter to draw a dark map (1: as it is), and the
// optional start(), update(t), cue(name) and stop() for its lights and anything else that has to happen,
// and see(camera) for maps that don't draw the rooms you're not in: which ones does the shot need?).
//
// It only decides where the picture is taken from and draws over it. main.js says when it runs.
import * as THREE from 'three';
import { shotAt, darkAt, lineAt, titleOn, clipLength } from './intro-clip.js';
import { introMusic } from './intro-music.js';
import { audio } from './audio.js';
import { synth } from './audio-synth.js';
import './intro.css';

const $ = (id) => document.getElementById(id);
const FAR = 420; // some shots are from far outside the map
const MUSIC = 0.5; // how loud the music under a clip is
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createIntro(camera, renderer) {
  let clip = null, clock = null, you = null, done = null; // the clip that's running
  let line = -1, titled = null;
  let still = null, stillSince = 0; // the clip whose picture is behind the waiting room
  const eye = new THREE.Vector3(), quat = new THREE.Quaternion(), pose = new THREE.Vector3(), aim = new THREE.Quaternion();
  const looker = new THREE.PerspectiveCamera();
  let fov = 70, far = 200, exposure = 1, swapped = false;
  let music = null; // what's playing under the clip
  const tunes = new Map(); // score -> the name it's registered under

  function tuneOf({ music: score }) {
    if (!score) return null;
    if (!tunes.has(score)) { tunes.set(score, `intro-${tunes.size + 1}`); audio.register(tunes.get(score), synth(introMusic(score))); }
    return tunes.get(score);
  }

  function showLine(i, t) {
    if (i === line) return;
    line = i;
    const l = clip.lines[i], el = $('intro-line');
    el.hidden = !l;
    if (!l) return;
    $('intro-who').textContent = l.who ?? '';
    $('intro-who').hidden = !l.who;
    $('intro-text').textContent = typeof l.text === 'function' ? l.text(you) : l.text;
    $('intro-chips').replaceChildren(...(l.chips ?? []).map(({ text, color }, n) => {
      const chip = Object.assign(document.createElement('span'), { textContent: text });
      chip.style.cssText = `--c:${color};animation-delay:${0.5 + n * 0.55}s`;
      return chip;
    }));
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; // fades in again
    if (l.cue && t - l.at < 1) clip.cue?.(l.cue); // (not when you come in halfway through it)
  }

  const api = {
    get playing() { return Boolean(clip); },
    get showing() { return swapped; }, // between begin() and end(): the camera is the clip's
    // seconds(): how far in the clip is, by whatever clock everyone shares. onEnd: it has run out.
    play(next, { seconds, player, onEnd }) {
      api.stop();
      clip = next; clock = seconds; you = player; done = onEnd;
      line = -1; titled = null;
      $('intro-title').textContent = clip.title.text;
      $('intro-sub').textContent = clip.title.sub ?? '';
      $('intro-line').hidden = true;
      $('intro').hidden = false;
      document.body.classList.add('in-clip');
      music = null;
      clip.start?.();
    },
    stop() {
      if (!clip) return;
      const old = clip;
      clip = clock = done = null;
      music?.stop();
      music = null;
      $('intro').hidden = true;
      document.body.classList.remove('in-clip');
      old.stop?.();
    },
    // The view behind the waiting room before this clip (null: none). Its music is made ready there too.
    wait(next) {
      if ((next?.waiting ? next : null) === still) return;
      still = next?.waiting ? next : null; stillSince = performance.now();
      if (next?.music) audio.load(tuneOf(next));
    },
    skipText(text) { if ($('intro-skip').textContent !== text) $('intro-skip').textContent = text; },

    // Around each frame's drawing: move the camera to the shot, then put it back at your eyes
    begin() {
      let shot = null;
      if (clip) {
        const t = Math.max(0, clock());
        if (t >= clipLength(clip)) { const end = done; api.stop(); end?.(); return; }
        shot = shotAt(clip, t, calm(), you);
        $('intro-dark').style.opacity = darkAt(clip, t).toFixed(3);
        const title = titleOn(clip, t);
        if (title !== titled) $('intro-card').classList.toggle('on', titled = title);
        showLine(lineAt(clip, t), t);
        if (clip.music) {
          music ??= audio.emitter(tuneOf(clip), { bus: 'music', volume: 0 });
          music.setVolume(MUSIC * Math.min(1, t / 1.5, Math.max(0, (clipLength(clip) - t) / 2.5)));
        }
        clip.update?.(t);
      } else if (still) {
        const k = calm() ? 0.5 : 0.5 - 0.5 * Math.cos((performance.now() - stillSince) / 9000);
        const { from, to } = still.waiting;
        shot = { at: from.at.map((v, i) => v + (to.at[i] - v) * k), look: from.look.map((v, i) => v + (to.look[i] - v) * k), fov: from.fov ?? 70, you: 0 };
      }
      if (!shot) return;
      eye.copy(camera.position); quat.copy(camera.quaternion); ({ fov, far } = camera);
      exposure = renderer.toneMappingExposure;
      const bright = (clip ?? still).exposure ?? 1; // the dark maps, before anyone has a light on
      renderer.toneMappingExposure = exposure * (bright + (1 - bright) * shot.you);
      looker.position.set(...shot.at);
      looker.lookAt(...shot.look);
      pose.copy(looker.position).lerp(eye, shot.you);
      aim.copy(looker.quaternion).slerp(quat, shot.you);
      camera.position.copy(pose); camera.quaternion.copy(aim);
      camera.fov = shot.fov + (fov - shot.fov) * shot.you;
      camera.far = Math.max(far, FAR);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      (clip ?? still).see?.(camera);
      swapped = true;
    },
    end() {
      if (!swapped) return;
      swapped = false;
      camera.position.copy(eye); camera.quaternion.copy(quat);
      Object.assign(camera, { fov, far });
      renderer.toneMappingExposure = exposure;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
  };
  return api;
}
