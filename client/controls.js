// Classic FPS mouse look. The game captures the mouse (pointer lock) so you can keep
// swiping in one direction to keep turning. Browsers always release it on Esc, which
// the game treats as "open the pause menu".
const MAX_DELTA = 1000; // ignore occasional bogus spikes; fast flicks on high-DPI mice stay below this
const PITCH_LIMIT = Math.PI / 2 - 0.05;

export const settings = {
  sensitivity: Number(localStorage.getItem('look.sensitivity')) || 1,
  invertY: localStorage.getItem('look.invertY') === '1',
  save() {
    localStorage.setItem('look.sensitivity', String(this.sensitivity));
    localStorage.setItem('look.invertY', this.invertY ? '1' : '0');
  },
};

export class LookControls {
  constructor(camera, element, { onLock, onUnlock } = {}) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.element = element;
    this.yaw = 0;
    this.pitch = 0;
    this.enabled = false;
    this.locked = false;

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === element;
      // Some browsers report one bogus jump right after the mouse is captured; skip it
      this.skipNext = this.locked;
      (this.locked ? onLock : onUnlock)?.();
    });
    document.addEventListener('mousemove', (e) => this.#onMove(e));
  }

  // Must be called from a click or key press. Resolves true if the mouse was captured.
  async lock() {
    if (this.locked) return true;
    const attempt = async (options) => {
      // Older browsers return nothing instead of a promise and report failure by event
      const result = this.element.requestPointerLock(options);
      if (result?.then) return result;
      await new Promise((resolve, reject) => {
        const done = () => { cleanup(); resolve(); };
        const fail = () => { cleanup(); reject(new Error('pointer lock failed')); };
        const cleanup = () => {
          document.removeEventListener('pointerlockchange', done);
          document.removeEventListener('pointerlockerror', fail);
        };
        document.addEventListener('pointerlockchange', done);
        document.addEventListener('pointerlockerror', fail);
      });
    };
    try {
      // Raw mouse input (no OS acceleration) where the browser supports it
      await attempt({ unadjustedMovement: true });
    } catch (err) {
      if (err?.name !== 'NotSupportedError') return false;
      try { await attempt(); } catch { return false; }
    }
    return true;
  }

  unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  #onMove(e) {
    if (!this.enabled || !this.locked) return;
    if (this.skipNext) { this.skipNext = false; return; }
    const dx = e.movementX, dy = e.movementY;
    if (Math.abs(dx) > MAX_DELTA || Math.abs(dy) > MAX_DELTA) return;
    const k = 0.002 * settings.sensitivity;
    this.yaw -= dx * k;
    this.pitch -= dy * k * (settings.invertY ? -1 : 1);
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
  }

  update() {
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  // Unit vectors on the ground plane for WASD movement
  forward() { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }
  right() { return [Math.cos(this.yaw), -Math.sin(this.yaw)]; }
}
