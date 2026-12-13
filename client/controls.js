// Free-mouse look: no pointer lock. While the mouse is over the game, moving it turns the
// camera; holding it near the left or right edge keeps turning. Moving it out of the tab
// simply frees it, and moving it back in carries on.
const EDGE = 0.07; // fraction of the window width that counts as the edge zone
const EDGE_TURN_SPEED = 2.4; // radians per second at the very edge
const MAX_DELTA = 120; // ignore jumps, e.g. the first event after re-entering the window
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
  constructor(camera, onInsideChange) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.yaw = 0;
    this.pitch = 0;
    this.enabled = false;
    this.inside = false;
    this.x = null;
    this.skipNext = true;
    this.onInsideChange = onInsideChange;

    addEventListener('mousemove', (e) => this.#onMove(e));
    // Leaving the window: relatedTarget is null when the mouse goes outside the page
    addEventListener('mouseout', (e) => { if (!e.relatedTarget) this.#setInside(false); });
    addEventListener('mouseover', () => this.#setInside(true));
    addEventListener('blur', () => this.#setInside(false));
  }

  #setInside(inside) {
    if (inside === this.inside) return;
    this.inside = inside;
    if (!inside) this.x = null;
    this.skipNext = true;
    this.onInsideChange?.(inside);
  }

  #onMove(e) {
    this.#setInside(true);
    this.x = e.clientX;
    if (!this.enabled) return;
    if (this.skipNext) { this.skipNext = false; return; }
    const dx = e.movementX, dy = e.movementY;
    if (Math.abs(dx) > MAX_DELTA || Math.abs(dy) > MAX_DELTA) return;
    const k = 0.0025 * settings.sensitivity;
    this.yaw -= dx * k;
    this.pitch -= dy * k * (settings.invertY ? -1 : 1);
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
  }

  // Returns -1..1 while the mouse sits in an edge zone (negative = left), else 0
  edgeTurn() {
    if (!this.enabled || !this.inside || this.x === null) return 0;
    const edge = innerWidth * EDGE;
    if (this.x < edge) return -(1 - this.x / edge);
    if (this.x > innerWidth - edge) return (this.x - (innerWidth - edge)) / edge;
    return 0;
  }

  update(dt) {
    this.yaw -= this.edgeTurn() * EDGE_TURN_SPEED * dt;
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  // Unit vectors on the ground plane for WASD movement
  forward() { return [-Math.sin(this.yaw), -Math.cos(this.yaw)]; }
  right() { return [Math.cos(this.yaw), -Math.sin(this.yaw)]; }
}
