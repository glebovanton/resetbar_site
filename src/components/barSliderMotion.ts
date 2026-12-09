// Native horizontal scrolling: no Swiper or CSS snap competing with the animation.
const DELAY = 3000;
const DURATION = 1200;
const MANUAL_DELAY = 3500;
const DRAG_THRESHOLD = 7;

type Drag = {
  id: number;
  x: number;
  y: number;
  lastX: number;
  startIndex: number;
  moved: boolean;
};

export function createBarSliderMotion(track: HTMLDivElement, count: number, onIndex: (index: number) => void) {
  const canLoop = count > 2;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let offsets: number[] = [];
  let current = 0;
  let paused = false;
  let keyboardFocused = false;
  let keyboardInput = false;
  let nextAt = performance.now() + DELAY;
  let frame = 0;
  let settleTimer = 0;
  let animating = false;
  let wheelScrolling = false;
  let drag: Drag | null = null;
  let suppressClickUntil = 0;

  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const cycle = () => canLoop ? offsets[count] ?? 0 : 0;
  const readOffsets = () => {
    const first = track.firstElementChild?.getBoundingClientRect().left ?? 0;
    return Array.from(track.children, child => {
      const left = child.getBoundingClientRect().left - first;
      return canLoop ? left : Math.min(maxScroll(), left);
    });
  };
  const nearest = () => offsets.reduce((best, left, i) =>
    Math.abs(left - track.scrollLeft) < Math.abs(offsets[best] - track.scrollLeft) ? i : best, 0);
  const report = () => {
    if (!offsets.length || !count) return;
    const index = nearest() % count;
    if (index !== current) { current = index; onIndex(index); }
  };
  const normalize = () => {
    const width = cycle();
    if (width > 0 && track.scrollLeft >= width - 0.5) {
      track.scrollLeft = Math.max(0, track.scrollLeft - width);
    }
    report();
  };
  const postpone = (delay = MANUAL_DELAY) => { nextAt = performance.now() + delay; };
  const stop = () => {
    cancelAnimationFrame(frame);
    animating = false;
  };
  const clearWheel = () => {
    window.clearTimeout(settleTimer);
    wheelScrolling = false;
  };
  const animateTo = (physicalIndex: number, duration = DURATION) => {
    stop();
    clearWheel();
    const offset = offsets[physicalIndex];
    if (offset === undefined) return;
    const target = Math.min(maxScroll(), offset);
    const from = track.scrollLeft;
    const distance = target - from;
    if (Math.abs(distance) < 1 || duration === 0) {
      track.scrollLeft = target;
      normalize();
      postpone(DELAY);
      return;
    }
    animating = true;
    const started = performance.now();
    const animate = (now: number) => {
      if (!animating) return;
      const progress = Math.min(1, Math.max(0, (now - started) / duration));
      const eased = progress * progress * (3 - 2 * progress);
      track.scrollLeft = from + distance * eased;
      report();
      if (progress < 1) frame = requestAnimationFrame(animate);
      else {
        track.scrollLeft = target;
        animating = false;
        normalize();
        postpone(DELAY);
      }
    };
    frame = requestAnimationFrame(animate);
  };
  const manualDuration = () => reducedMotion.matches ? 0 : 500;
  const wrapPosition = (left: number) => {
    const width = cycle();
    if (width > 0) return ((left % width) + width) % width;
    return Math.max(0, Math.min(maxScroll(), left));
  };
  const goTo = (index: number) => {
    if (index < 0 || index >= count) return;
    normalize();
    // Use the nearest equivalent slide, including the cloned first slides.
    let target = index;
    if (canLoop && offsets[index + count] !== undefined && offsets[index + count] <= maxScroll() + 1 &&
      Math.abs(offsets[index + count] - track.scrollLeft) < Math.abs(offsets[index] - track.scrollLeft)) {
      target = index + count;
    } else if (cycle() > 0 && offsets[index] > track.scrollLeft &&
      cycle() + track.scrollLeft - offsets[index] < offsets[index] - track.scrollLeft &&
      cycle() + track.scrollLeft <= maxScroll()) {
      track.scrollLeft += cycle();
    }
    animateTo(target, reducedMotion.matches ? 0 : DURATION);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    stop();
    clearWheel();
    keyboardFocused = false;
    suppressClickUntil = 0;
    postpone();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, startIndex: nearest() % count, moved: false };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      // A vertical finger gesture still scrolls the page normally.
      if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return;
      drag.moved = true;
      keyboardFocused = false;
      track.dataset.dragging = "true";
      track.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    track.scrollLeft = wrapPosition(track.scrollLeft - (event.clientX - drag.lastX));
    drag.lastX = event.clientX;
    report();
  };
  const finishDrag = (event: PointerEvent, cancelled = false) => {
    if (!drag || drag.id !== event.pointerId) return;
    const previous = drag;
    drag = null;
    delete track.dataset.dragging;
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    postpone();
    if (!previous.moved) return;
    suppressClickUntil = performance.now() + 400;
    let target = nearest();
    const delta = event.clientX - previous.x;
    // Short, deliberate swipes advance one card even below half a card's width.
    if (!cancelled && Math.abs(delta) >= 45 && target % count === previous.startIndex) {
      if (delta > 0 && target === 0 && cycle() > 0) {
        track.scrollLeft += cycle();
        target = count;
      }
      target += delta < 0 ? 1 : -1;
    }
    animateTo(Math.max(0, Math.min(offsets.length - 1, target)), manualDuration());
  };
  const onPointerUp = (event: PointerEvent) => finishDrag(event);
  const onPointerCancel = (event: PointerEvent) => finishDrag(event, true);
  const onClickCapture = (event: MouseEvent) => {
    if (event.detail !== 0 && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  const onDragStart = (event: DragEvent) => event.preventDefault();
  const settleWheel = () => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      wheelScrolling = false;
      if (!drag && !animating) animateTo(nearest(), manualDuration());
    }, 200);
  };
  const onWheel = (event: WheelEvent) => {
    if (Math.abs(event.deltaX) < 1 && !event.shiftKey) return;
    stop();
    postpone();
    wheelScrolling = true;
    settleWheel();
  };
  const onScroll = () => {
    report();
    if (wheelScrolling && !drag && !animating) settleWheel();
  };
  const onKeyboardInput = () => { keyboardInput = true; };
  const onPointerInput = () => { keyboardInput = false; keyboardFocused = false; };
  const onFocusIn = (event: FocusEvent) => {
    keyboardFocused = keyboardInput && event.target instanceof HTMLElement && event.target.matches(":focus-visible");
    if (keyboardFocused) { stop(); postpone(); }
  };
  const onFocusOut = (event: FocusEvent) => {
    if (!(event.relatedTarget instanceof Node) || !track.contains(event.relatedTarget)) {
      keyboardFocused = false;
      postpone(DELAY);
    }
  };
  const cancelDrag = () => {
    if (drag && track.hasPointerCapture(drag.id)) track.releasePointerCapture(drag.id);
    drag = null;
    delete track.dataset.dragging;
  };
  const onWindowBlur = () => { cancelDrag(); clearWheel(); postpone(DELAY); };
  const onVisibilityChange = () => {
    if (document.hidden) { stop(); cancelDrag(); clearWheel(); }
    postpone(DELAY);
  };
  const resizeObserver = new ResizeObserver(() => {
    const next = readOffsets();
    if (next.length === offsets.length && next.every((left, i) => Math.abs(left - offsets[i]) < 0.5)) return;
    stop();
    offsets = next;
    track.scrollLeft = offsets[current] ?? 0;
    report();
    postpone(DELAY);
  });
  offsets = readOffsets();
  resizeObserver.observe(track);
  if (track.firstElementChild) resizeObserver.observe(track.firstElementChild);
  track.addEventListener("scroll", onScroll, { passive: true });
  track.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("keydown", onKeyboardInput, true);
  window.addEventListener("pointerdown", onPointerInput, true);
  window.addEventListener("blur", onWindowBlur);
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  track.addEventListener("click", onClickCapture, true);
  track.addEventListener("dragstart", onDragStart);
  track.addEventListener("wheel", onWheel, { passive: true });
  track.addEventListener("focusin", onFocusIn);
  track.addEventListener("focusout", onFocusOut);
  document.addEventListener("visibilitychange", onVisibilityChange);
  const timer = window.setInterval(() => {
    if (paused || !canLoop || maxScroll() < 1) return;
    if (document.hidden) return;
    if (drag || wheelScrolling || keyboardFocused || animating) return;
    // Check the actual viewport rather than relying on a stale observer callback.
    const rect = track.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.width <= 0 || rect.height <= 0) {
      postpone(DELAY);
      return;
    }
    if (performance.now() < nextAt) return;
    normalize();
    animateTo(Math.min(nearest() + 1, count));
  }, 80);

  return {
    goTo,
    setPaused(value: boolean) {
      if (value === paused) return;
      paused = value;
      if (paused) stop();
      postpone(DELAY);
    },
    destroy() {
      stop();
      clearWheel();
      cancelDrag();
      window.clearInterval(timer);
      resizeObserver.disconnect();
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyboardInput, true);
      window.removeEventListener("pointerdown", onPointerInput, true);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      track.removeEventListener("click", onClickCapture, true);
      track.removeEventListener("dragstart", onDragStart);
      track.removeEventListener("wheel", onWheel);
      track.removeEventListener("focusin", onFocusIn);
      track.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
