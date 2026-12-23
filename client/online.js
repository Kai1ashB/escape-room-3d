// Best times and optional accounts, kept in a free Firebase project and reached with plain
// requests (no library to download). Nothing here runs while you play: it only asks for a best
// time when a map is picked, and saves when a game ends. If the network is down, the game doesn't
// notice; what couldn't be saved waits in this browser for the next visit.
//
// Firebase isn't trusted with anything that would hurt to lose. It holds the public best times and,
// for each account, a random id, scrambles of the username and password, and which maps are
// finished. No email addresses, no names, no code: what it answers is data, shown as plain text.
import { accountKeys } from './secrets.js';
import { MIN_PASSWORD, USERNAME, decodeDone, decodeTime, donePath, encodeTime, timeQuery } from './online-data.js';

const TIMEOUT_MS = 10000;
const FRESH_MS = 60000; // how long a best time is shown without asking again

// Why something failed: { reason, retry } (retry: worth trying again later, as when offline)
class OnlineError extends Error {
  constructor(reason, retry = false) { super(reason); this.reason = reason; this.retry = retry; }
}

// config: { projectId, apiKey, authUrl?, tokenUrl?, dbUrl? } (the addresses only change for a local test project)
export function createOnline({ config, fetch = globalThis.fetch.bind(globalThis), storage = globalThis.localStorage, now = Date.now, random = () => crypto.randomUUID() }) {
  const enabled = Boolean(config?.projectId && config?.apiKey);
  const AUTH = config?.authUrl ?? 'https://identitytoolkit.googleapis.com/v1';
  const TOKEN = config?.tokenUrl ?? 'https://securetoken.googleapis.com/v1/token';
  const ROOT = `projects/${config?.projectId}/databases/(default)/documents`;
  const DB = `${config?.dbUrl ?? 'https://firestore.googleapis.com/v1'}/${ROOT}`;
  const KEY = `key=${encodeURIComponent(config?.apiKey ?? '')}`;

  const load = (key, fallback) => { try { return JSON.parse(storage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { if (value == null) storage.removeItem(key); else storage.setItem(key, JSON.stringify(value)); } catch {} };
  const listeners = new Set();
  const changed = () => { for (const fn of listeners) fn(); };

  // body: sent as JSON, or as a form if it's already a URLSearchParams
  async function call(url, { method = 'POST', body, token } = {}) {
    const json = body && !(body instanceof URLSearchParams);
    let res, data;
    try {
      res = await fetch(url, {
        method,
        headers: { ...(json ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: json ? JSON.stringify(body) : body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      data = await res.json().catch(() => null);
    } catch { throw new OnlineError('offline', true); }
    if (res.ok) return data;
    const error = (Array.isArray(data) ? data[0] : data)?.error ?? {};
    // "WEAK_PASSWORD : ..." and the like: only the code matters
    const reason = String((url.startsWith(DB) ? error.status : error.message) ?? `http-${res.status}`).split(' ')[0];
    throw new OnlineError(reason, res.status === 429 || res.status >= 500);
  }

  // ---------- Best times ----------
  const bests = new Map(); // map id -> { at, best }
  // The fastest time for a map ({ ms, names } or null), leaving out any under `floor`
  async function best(mapId, floor, { fresh = false } = {}) {
    const had = bests.get(mapId);
    if (had && !fresh && now() - had.at < FRESH_MS) return had.best;
    const rows = await call(`${DB}/maps/${mapId}:runQuery?${KEY}`, { body: timeQuery(floor) });
    const found = decodeTime(rows?.find((r) => r.document)?.document);
    bests.set(mapId, { at: now(), best: found });
    return found;
  }
  const knownBest = (mapId) => bests.get(mapId)?.best;

  // A finished game: { map, ms, names, hard, floor }. Resolves to true if it's the new best time.
  async function submit(time) {
    const mine = { ...time, id: random() };
    save('times.waiting', [...load('times.waiting', []), mine].slice(-20));
    return (await sendTimes()).includes(mine.id);
  }
  let sending = Promise.resolve();
  function sendTimes() { return (sending = sending.then(sendWaiting, sendWaiting)); }
  async function sendWaiting() {
    const records = [];
    for (const time of load('times.waiting', [])) {
      try {
        const top = await best(time.map, time.floor, { fresh: true });
        if (!top || time.ms < top.ms) {
          await addTime(time);
          bests.set(time.map, { at: now(), best: { ms: time.ms, names: time.names } });
          records.push(time.id);
        }
      } catch (err) {
        if (err.retry) continue; // it waits for the next visit
      }
      save('times.waiting', load('times.waiting', []).filter((t) => t.id !== time.id));
    }
    return records;
  }
  async function addTime({ map, id, ms, names, hard }) {
    try {
      await call(`${DB}:commit?${KEY}`, {
        body: { writes: [{
          update: { name: `${ROOT}/maps/${map}/times/${id}`, fields: encodeTime({ ms, names, hard }) },
          updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
          currentDocument: { exists: false },
        }] },
      });
    } catch (err) {
      if (err.reason !== 'ALREADY_EXISTS') throw err; // it did arrive the first time
    }
  }

  // ---------- Accounts ----------
  let account = enabled ? load('account', null) : null; // { uid, name, refreshToken }
  let idToken = null, idTokenUntil = 0;
  let done = new Set(account ? load('account.done', []) : []);
  let renewing = null;

  const keep = (next) => { account = next; save('account', next); };
  function forget() {
    keep(null);
    idToken = null; idTokenUntil = 0;
    done = new Set();
    save('account.done', null);
    save('account.waiting', null);
    changed();
  }
  const useToken = (token, seconds) => { idToken = token; idTokenUntil = now() + (Number(seconds) - 60) * 1000; };

  async function token() {
    if (!account) throw new OnlineError('signed-out');
    if (idToken && now() < idTokenUntil) return idToken;
    renewing ??= (async () => {
      const who = account.uid;
      try {
        const res = await call(`${TOKEN}?${KEY}`, { body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: account.refreshToken }) });
        if (account?.uid !== who) throw new OnlineError('signed-out');
        useToken(res.id_token, res.expires_in);
        keep({ ...account, refreshToken: res.refresh_token });
        return idToken;
      } catch (err) {
        if (!err.retry && account?.uid === who) forget(); // the account is gone, or was signed out everywhere
        throw err;
      } finally { renewing = null; }
    })();
    return renewing;
  }

  async function enter(action, name, password) {
    if (!USERNAME.test(name)) throw new OnlineError('bad-username');
    if (password.length < MIN_PASSWORD) throw new OnlineError(action === 'signUp' ? 'short-password' : 'INVALID_LOGIN_CREDENTIALS');
    const res = await call(`${AUTH}/accounts:${action}?${KEY}`, { body: { ...(await accountKeys(name, password)), returnSecureToken: true } });
    useToken(res.idToken, res.expiresIn);
    done = new Set();
    save('account.waiting', null);
    keep({ uid: res.localId, name, refreshToken: res.refreshToken });
    changed();
    if (action !== 'signUp') await refresh().catch(() => {});
  }

  const playerDoc = () => `${DB}/players/${account.uid}`;
  // Brings the finished maps up to date with the account (it may have been used on another computer)
  async function refresh() {
    if (!account) return;
    const who = account.uid;
    await sendDone().catch(() => {});
    if (account?.uid !== who) return;
    const auth = await token();
    const doc = await call(`${playerDoc()}?${KEY}`, { method: 'GET', token: auth }).catch((err) => { if (err.reason === 'NOT_FOUND') return null; throw err; });
    if (account?.uid !== who) return;
    done = new Set(decodeDone(doc));
    for (const [id, on] of Object.entries(load('account.waiting', {}))) done[on ? 'add' : 'delete'](id); // not sent yet: ours is newer
    save('account.done', [...done]);
    changed();
  }

  // Moves a map to finished (or back to the ones still to do). Shows at once; saved right after.
  function setDone(mapId, on) {
    if (!account || done.has(mapId) === on) return Promise.resolve();
    done[on ? 'add' : 'delete'](mapId);
    save('account.done', [...done]);
    save('account.waiting', { ...load('account.waiting', {}), [mapId]: on });
    changed();
    return sendDone().catch(() => {});
  }
  let saving = Promise.resolve();
  function sendDone() { return (saving = saving.catch(() => {}).then(sendWaitingDone)); }
  async function sendWaitingDone() {
    const waiting = load('account.waiting', {}), ids = Object.keys(waiting);
    if (!account || !ids.length) return;
    const auth = await token();
    const fields = Object.fromEntries(ids.filter((id) => waiting[id]).map((id) => [id, { booleanValue: true }]));
    const mask = ids.map((id) => `updateMask.fieldPaths=${encodeURIComponent(donePath(id))}`).join('&');
    try {
      await call(`${playerDoc()}?${mask}&${KEY}`, { method: 'PATCH', token: auth, body: { fields: { done: { mapValue: { fields } } } } });
    } catch (err) { if (err.retry) throw err; }
    // whatever was changed again meanwhile still has to go
    const left = Object.fromEntries(Object.entries(load('account.waiting', {})).filter(([id, on]) => waiting[id] !== on));
    save('account.waiting', Object.keys(left).length ? left : null);
  }

  async function deleteAccount() {
    const auth = await token(), doc = playerDoc();
    await call(`${AUTH}/accounts:delete?${KEY}`, { body: { idToken: auth } }); // (refused if they signed in long ago)
    await call(`${doc}?${KEY}`, { method: 'DELETE', token: auth }).catch(() => {}); // the token still opens its own list
    forget();
  }

  return {
    enabled,
    best, knownBest, submit,
    forgetBest: (mapId) => bests.delete(mapId),
    get account() { return account && { name: account.name }; },
    isDone: (mapId) => done.has(mapId),
    signUp: (name, password) => enter('signUp', name, password),
    signIn: (name, password) => enter('signInWithPassword', name, password),
    signOut: forget,
    deleteAccount, refresh, setDone,
    onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    // At the start of a visit: whatever couldn't be saved last time, and the account's latest
    async start() {
      if (!enabled) return;
      if (load('times.waiting', []).length) await sendTimes();
      await refresh().catch(() => {});
    },
  };
}
