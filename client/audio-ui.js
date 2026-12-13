// Volume sliders for the pause menu (Master, Effects, Music, Voice chat).
import './audio.css';
import { on } from './events.js';
import { formatPercent } from './audio-settings.js';

const SLIDERS = [
  ['master', 'Master volume'],
  ['sfx', 'Effects'],
  ['music', 'Music'],
  ['voice', 'Voice chat'],
];

export function mountAudioSettings(container, audio) {
  if (!container) return null;
  container.classList.add('audio-settings');
  container.innerHTML = SLIDERS.map(
    ([bus, label]) => `
    <label class="field">
      <span>${label} <b data-volume-label="${bus}"></b></span>
      <input id="volume-${bus}" data-bus="${bus}" type="range" min="0" max="100" step="1" />
    </label>`,
  ).join('');

  const show = (bus, value) => {
    container.querySelector(`[data-volume-label="${bus}"]`).textContent = formatPercent(value);
  };
  const refresh = () => {
    for (const [bus] of SLIDERS) {
      const value = audio.getVolume(bus);
      container.querySelector(`#volume-${bus}`).value = String(Math.round(value * 100));
      show(bus, value);
    }
  };

  container.addEventListener('input', (e) => {
    const bus = e.target.dataset?.bus;
    if (!bus) return;
    audio.setVolume(bus, Number(e.target.value) / 100);
    show(bus, audio.getVolume(bus));
  });
  // Let go of an effects slider: a click at the new level, so you hear what you picked
  container.addEventListener('change', (e) => {
    const bus = e.target.dataset?.bus;
    if (bus === 'master' || bus === 'sfx') audio.play('ui-click', { volume: 0.7 });
  });

  refresh();
  on('mode', ({ mode }) => { if (mode === 'pause') refresh(); });
  return { refresh };
}
