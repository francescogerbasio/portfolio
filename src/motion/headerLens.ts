// The header sits above the page, so a lens passing under it would leave ink nav text on the dark
// QA layer. This light copy of the header is clipped to the same circle, so the nav reads as part
// of the inspected layer. Coordinates are viewport pixels.
export function headerLens() {
  const frame = document.querySelector<HTMLElement>('.frame');
  if (!frame) return { set: (_x: number, _y: number, _r: number) => {}, destroy: () => {} };
  const twin = document.createElement('div'); // a div, so the page keeps one banner landmark
  for (const a of frame.attributes) twin.setAttribute(a.name, a.value);
  twin.append(...(frame.cloneNode(true) as HTMLElement).childNodes);
  twin.classList.add('frame--lens');
  twin.setAttribute('aria-hidden', 'true');
  twin.inert = true;
  twin.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  frame.after(twin);
  const head = frame.offsetHeight;
  let last = -1;
  return {
    set(x: number, y: number, r: number) {
      // Skip style writes while the circle is nowhere near the header.
      const live = y - r < head ? r : 0;
      if (live === 0 && last === 0) return;
      last = live;
      twin.style.setProperty('--lx', `${x}px`);
      twin.style.setProperty('--ly', `${y}px`);
      twin.style.setProperty('--lr', `${live}px`);
    },
    destroy: () => twin.remove(),
  };
}
