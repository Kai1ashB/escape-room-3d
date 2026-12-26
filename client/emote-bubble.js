// The bubble over a player's head while they emote: the emote's emoji in a little speech
// bubble, drawn to suit the map's look (soft and round for lo-fi, chunky square for pixel,
// a white-lined callout for blueprint, a cream card with a peach edge for paper, old parchment with an oxblood edge for rustic). It floats up a touch and fades out at the end.
import * as THREE from 'three';

const textures = new Map();
function bubbleTexture(icon, look) {
  const key = `${look}:${icon}`;
  if (textures.has(key)) return textures.get(key);
  const c = document.createElement('canvas');
  c.width = 128; c.height = 144;
  const g = c.getContext('2d');
  const [x, y, w, h] = [8, 8, 112, 104];
  g.beginPath();
  if (look === 'pixel') {
    g.rect(x, y, w, h);
  } else {
    const r = look === 'blueprint' ? 10 : look === 'paper' ? 6 : look === 'rustic' ? 4 : look === 'woodblock' ? 0 : look === 'clay' ? 30 : look === 'glass' ? 8 : look === 'noir' ? 0 : look === 'deco' ? 0 : look === 'ruins' ? 14 : look === 'abyss' ? 40 : look === 'clinic' ? 30 : look === 'comic' ? 40 : look === 'cabin' ? 12 : look === 'crew' ? 18 : look === 'market' ? 10 : look === 'startile' ? 12 : look === 'orbit' ? 22 : look === 'forest' ? 14 : look === 'sweater' ? 24 : look === 'fieldguide' ? 12 : look === 'gaslight' ? 6 : look === 'neon' ? 0 : look === 'rookie' ? 18 : look === 'postcard' ? 5 : look === 'worldfinal' ? 0 : look === 'homeroom' ? 10 : look === 'returns' ? 4 : look === 'survey' ? 4 : 36;
    g.roundRect(x, y, w, h, r);
  }
  g.moveTo(52, y + h); g.lineTo(64, y + h + 22); g.lineTo(76, y + h); // the tail
  g.fillStyle = look === 'blueprint' ? 'rgba(23,71,138,0.92)' : look === 'pixel' ? '#1b1e34' : look === 'paper' ? '#fff8ec' : look === 'rustic' ? '#e9dcbc' : look === 'woodblock' ? '#efe6d2' : look === 'clay' ? '#fff6ec' : look === 'glass' ? 'rgba(20,18,28,0.94)' : look === 'noir' ? '#e6e3dc' : look === 'deco' ? '#0d0d0f' : look === 'ruins' ? '#ead2a8' : look === 'abyss' ? 'rgba(2,14,28,0.94)' : look === 'clinic' ? '#fbfaf5' : look === 'comic' ? '#ffffff' : look === 'cabin' ? '#f4f0e6' : look === 'crew' ? '#ffffff' : look === 'market' ? '#fffdf6' : look === 'startile' ? '#f8f0dd' : look === 'orbit' ? '#ffffff' : look === 'forest' ? '#f6e9c6' : look === 'sweater' ? '#fff6e3' : look === 'fieldguide' ? '#fdf8ea' : look === 'gaslight' ? '#efe2c0' : look === 'neon' ? '#160c26' : look === 'rookie' ? '#fffdf6' : look === 'postcard' ? '#fbf3e0' : look === 'worldfinal' ? '#fffaf0' : look === 'homeroom' ? '#fffef8' : look === 'returns' ? '#f6ebd3' : look === 'survey' ? '#fbf6e6' : 'rgba(255,248,252,0.95)';
  g.fill();
  g.lineWidth = look === 'pixel' ? 8 : 5;
  g.strokeStyle = look === 'blueprint' ? '#eaf4ff' : look === 'pixel' ? '#ffd23f' : look === 'paper' ? '#e98b6d' : look === 'rustic' ? '#7a2e22' : look === 'woodblock' ? '#23201c' : look === 'clay' ? '#7f70ff' : look === 'glass' ? '#b8872c' : look === 'noir' ? '#111111' : look === 'deco' ? '#d4af37' : look === 'ruins' ? '#8a6a45' : look === 'abyss' ? '#3ff0d0' : look === 'clinic' ? '#22385a' : look === 'comic' ? '#111111' : look === 'cabin' ? '#ff7a2f' : look === 'crew' ? '#2d7fc9' : look === 'market' ? '#1f9d55' : look === 'startile' ? '#1d439c' : look === 'orbit' ? '#ff6a1f' : look === 'forest' ? '#54351f' : look === 'sweater' ? '#c8283c' : look === 'fieldguide' ? '#2f3c46' : look === 'gaslight' ? '#5b2338' : look === 'neon' ? '#f2ff2b' : look === 'rookie' ? '#f0671a' : look === 'postcard' ? '#22354a' : look === 'worldfinal' ? '#26201f' : look === 'homeroom' ? '#1f5c46' : look === 'returns' ? '#a8281e' : look === 'survey' ? '#1d2523' : '#ff8fb8';
  if (look === 'blueprint') g.setLineDash([]);
  g.stroke();
  g.font = '68px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(icon, 64, y + h / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (look === 'pixel') { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
  textures.set(key, tex);
  return tex;
}

// A sprite for `emote` ({ icon, seconds }); call tick(dt) every frame, which returns false once
// it's over (then remove it and call dispose()).
export function createEmoteBubble(emote, look = 'lofi') {
  const material = new THREE.SpriteMaterial({ map: bubbleTexture(emote.icon, look), transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.42, 0.47, 1);
  sprite.position.y = 2.2;
  sprite.renderOrder = 10;
  sprite.raycast = () => {}; // never in the way of the crosshair
  let k = 0;
  return {
    sprite,
    tick(dt) {
      k += dt;
      const pop = Math.min(1, k * 6);
      sprite.scale.set(0.42 * pop, 0.47 * pop, 1);
      sprite.position.y = 2.2 + Math.min(k, emote.seconds) * 0.05;
      material.opacity = Math.min(1, (emote.seconds - k) / 0.4);
      return k < emote.seconds;
    },
    dispose() { material.dispose(); },
  };
}
