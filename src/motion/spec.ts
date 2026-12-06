// Project media answer hover/focus by snapping a redline spec frame around themselves,
// labeled with the image's real rendered size.
import { onPage } from '../engine';

export const spec = () => onPage(() => {
  const off: (() => void)[] = [];
  document.querySelectorAll<HTMLElement>('[data-spec-host]').forEach((host) => {
    const media = host.querySelector<HTMLElement>('.spec');
    const dim = host.querySelector<HTMLElement>('.spec__dim');
    if (!media) return;
    const on = () => {
      const r = media.getBoundingClientRect();
      if (dim) dim.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
      host.classList.add('is-spec');
    };
    const offFn = () => host.classList.remove('is-spec');
    host.addEventListener('pointerenter', on); host.addEventListener('pointerleave', offFn);
    host.addEventListener('focusin', on); host.addEventListener('focusout', offFn);
    off.push(() => {
      host.removeEventListener('pointerenter', on); host.removeEventListener('pointerleave', offFn);
      host.removeEventListener('focusin', on); host.removeEventListener('focusout', offFn);
    });
  });
  return () => off.forEach((f) => f());
});
