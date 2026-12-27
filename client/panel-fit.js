// A close-up panel or the end card that's a bit too tall for the window gets a bit smaller, so the end of a picture
// or the last buttons don't hide below a scroll. Long reading keeps its size, and scrolls.
const SMALLEST = { work: 0.7, card: 0.72, press: 0.8, read: 0.85 }; // with a picture or something to fill in, the end card, with buttons, and with only text
const PICTURE = 120; // pixels tall: anything lower is an icon
const EDGE = 24; // what stays free of the window (style.css: .panel)

// need, room: how tall the panel would like to be, and how tall it can be; kind: what's in it ('work', 'card', 'press', 'read')
export function fitScale(need, room, kind) {
  const k = Math.floor((room / need) * 1000) / 1000;
  return k >= 1 || k < SMALLEST[kind] ? 1 : k;
}

export function fitPanel(panel, body) {
  const fit = () => {
    if (!body.offsetParent) return; // it's shut
    const now = Number(panel.style.getPropertyValue('--fit')) || 1;
    const need = panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
    const tall = (e) => e.getBoundingClientRect().height / now > PICTURE;
    const kind = panel.classList.contains('end-panel') ? 'card' : panel.querySelector('input, select') || [...panel.querySelectorAll('canvas, svg, img')].some(tall) ? 'work' : panel.querySelector('button') ? 'press' : 'read';
    const k = fitScale(need, innerHeight - EDGE, kind);
    if (k === now) return;
    if (k === 1) panel.style.removeProperty('--fit'); else panel.style.setProperty('--fit', String(k));
  };
  new ResizeObserver(fit).observe(body);
  addEventListener('resize', fit);
}
