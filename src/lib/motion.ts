import { animate } from "motion/mini";
import { spring, stagger } from "motion";

/** True when the visitor has asked their device for less motion. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Frames = Parameters<typeof animate>[1];
interface Feel {
  /** Seconds the spring seems to take, and how much it overshoots. Apple describes springs the same way. */
  duration?: number;
  bounce?: number;
  delay?: number;
  /** Seconds between one element and the next. */
  each?: number;
}

/** Moves things on a spring, or not at all if the visitor prefers less motion. */
export function move(what: Parameters<typeof animate>[0], frames: Frames, { duration = 0.5, bounce = 0, delay = 0, each = 0 }: Feel = {}) {
  if (calm()) return;
  animate(what, frames, { type: spring, visualDuration: duration, bounce, delay: each ? stagger(each, { startDelay: delay }) : delay });
}

/** Gives a row of radio buttons one white marker that glides to whichever is picked. */
export function glide(row: HTMLElement) {
  const marker = document.createElement("span");
  marker.className = "marker";
  marker.setAttribute("aria-hidden", "true");
  row.prepend(marker);
  const place = () => {
    const picked = row.querySelector<HTMLInputElement>("input:checked")?.parentElement;
    if (!picked) return;
    marker.style.translate = `${picked.offsetLeft}px ${picked.offsetTop}px`;
    marker.style.width = `${picked.offsetWidth}px`;
    marker.style.height = `${picked.offsetHeight}px`;
  };
  place();
  row.classList.add("glides");
  row.addEventListener("change", place);
  // Resizing moves the buttons, so the marker follows at once, without gliding.
  new ResizeObserver(() => {
    marker.style.transition = "none";
    place();
    requestAnimationFrame(() => (marker.style.transition = ""));
  }).observe(row);
}

/** Slides a sideways-scrolling row to a place on a spring. Returns a way to stop it early. */
export function slideTo(row: HTMLElement, left: number, done: () => void) {
  if (calm()) {
    row.scrollLeft = left;
    done();
    return () => {};
  }
  const path = spring({ keyframes: [row.scrollLeft, left], visualDuration: 0.7, bounce: 0 });
  // Snapping would fight the spring, so it is off until the row arrives.
  row.style.scrollSnapType = "none";
  const began = performance.now();
  let frame = requestAnimationFrame(step);
  function step(time: number) {
    const { value, done: there } = path.next(Math.max(0, time - began));
    row.scrollLeft = there ? left : value;
    if (there) stop();
    else frame = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(frame);
    row.style.scrollSnapType = "";
    done();
  }
  return stop;
}

/**
 * Runs something once, when an element is properly in view. Elements already on screen when the page
 * opens are left as they are, so nobody waits for a picture.
 */
export function whenSeen(selector: string, share: number, play: (element: HTMLElement) => void) {
  if (calm()) return;
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("wait");
      seen.unobserve(target);
      play(target as HTMLElement);
    }
  }, { threshold: share });
  for (const element of document.querySelectorAll(selector)) {
    if (element.getBoundingClientRect().top < innerHeight) continue;
    element.classList.add("wait");
    seen.observe(element);
  }
}
