// Run `fn` once the text inside `root` has finished animating in, so a lens never shows finished
// QA copy over text that is still moving. The page intro timeline only holds the callbacks that
// start the reveal tweens (it completes the instant it plays), so this polls the tweens themselves:
// polled rather than awaited, because a font load or resize can re-split text mid-intro (killing
// its tween and starting a new one) and a killed tween's promise never settles.
// Returns a cancel function for page cleanup.
import { gsap } from 'gsap';

const settling = (t: gsap.core.Animation) => !t.paused() && t.repeat() >= 0 && t.totalProgress() < 1;

export function whenSettled(root: HTMLElement, intro: gsap.core.Timeline, fn: () => void) {
  let alive = true;
  let poll: gsap.core.Tween | undefined;
  const check = () => {
    if (!alive) return;
    if (gsap.getTweensOf([root, ...root.querySelectorAll('*')]).some(settling)) { poll = gsap.delayedCall(0.1, check); return; }
    fn();
  };
  intro.then(() => { if (alive) poll = gsap.delayedCall(0.05, check); });
  return () => { alive = false; poll?.kill(); };
}
