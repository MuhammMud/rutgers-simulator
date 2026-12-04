/** A radial dead zone preserves gentle movement without drifting at rest. */
export function joystickVector(dx, dy, radius, deadZone = .13) {
  if (![dx, dy, radius, deadZone].every(Number.isFinite) || radius <= 0 || deadZone < 0 || deadZone >= 1) return {x: 0, y: 0};
  const distance = Math.hypot(dx, dy), amount = Math.min(1, distance / radius);
  if (amount <= deadZone) return {x: 0, y: 0};
  const speed = (amount - deadZone) / (1 - deadZone);
  return {x: dx / distance * speed, y: -dy / distance * speed};
}

/** Match keyboard navigation's camera-relative axes without losing analog speed. */
export function touchMovement({x, y}, yaw) {
  if (![x, y, yaw].every(Number.isFinite)) return {x: 0, z: 0};
  const length = Math.max(1, Math.hypot(x, y));
  return {x: (Math.cos(yaw) * x - Math.sin(yaw) * y) / length,
    z: (-Math.sin(yaw) * x - Math.cos(yaw) * y) / length};
}

/** Scale by CSS viewport size, not device pixels, so portrait/landscape feel alike. */
export function touchLook(dx, dy, width, height) {
  const span = Math.min(width, height);
  if (![dx, dy, span].every(Number.isFinite) || span <= 0) return {x: 0, y: 0};
  const clamp = value => Math.max(-.5, Math.min(.5, value));
  return {x: clamp(dx / span * 2.4), y: clamp(dy / span * 2.4)};
}

/** Independent captured pointers let the left thumb move while the right looks. */
export function createTouchControls({canvas, joystick, thumb, isActive, onLook, onEngage = () => {}, allowMouse = false}) {
  if (!canvas || !joystick || !thumb || typeof isActive !== 'function' || typeof onLook !== 'function') {
    throw new TypeError('Touch controls require canvas, joystick, thumb and callbacks');
  }
  const doc = canvas.ownerDocument, view = doc?.defaultView || globalThis;
  const listeners = [], originalTouchAction = [canvas.style.touchAction, joystick.style.touchAction];
  let movePointer = null, lookPointer = null, previous = null, movement = {x: 0, y: 0};
  // Mouse support is opt-in for the explicit touch-layout preview, never inferred.
  const touch = event => event.pointerType === 'touch' || event.pointerType === 'pen' ||
    (allowMouse && event.pointerType === 'mouse' && event.button === 0);
  const listen = (target, type, handler) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, {passive: false});
    listeners.push(() => target.removeEventListener(type, handler));
  };
  const prevent = event => { if (event.cancelable) event.preventDefault(); };
  const capture = (target, id) => { try { target.setPointerCapture(id); } catch { /* Cancellation can race pointer capture. */ } };
  const release = (target, id) => { if (id !== null) try { target.releasePointerCapture(id); } catch { /* Already released by the browser. */ } };
  function paint(dx = 0, dy = 0) {
    thumb.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }
  function moveThumb(event) {
    const rect = joystick.getBoundingClientRect(), knob = thumb.getBoundingClientRect();
    const radius = Math.max(1, (Math.min(rect.width, rect.height) - Math.max(knob.width, knob.height)) / 2);
    const dx = event.clientX - rect.left - rect.width / 2, dy = event.clientY - rect.top - rect.height / 2;
    const scale = Math.min(1, radius / (Math.hypot(dx, dy) || 1));
    movement = joystickVector(dx, dy, radius);
    paint(dx * scale, dy * scale);
  }
  function resetMove() {
    const id = movePointer; movePointer = null;
    movement = {x: 0, y: 0}; paint(); joystick.classList.remove('engaged');
    release(joystick, id);
  }
  function resetLook() {
    const id = lookPointer; lookPointer = null; previous = null;
    release(canvas, id);
  }
  function reset() { resetMove(); resetLook(); }
  canvas.style.touchAction = joystick.style.touchAction = 'none';
  paint();
  listen(joystick, 'pointerdown', event => {
    if (!touch(event) || movePointer !== null || !isActive()) return;
    prevent(event); onEngage(); movePointer = event.pointerId;
    capture(joystick, movePointer); joystick.classList.add('engaged'); moveThumb(event);
  });
  listen(joystick, 'pointermove', event => {
    if (event.pointerId !== movePointer) return;
    if (!isActive()) { reset(); return; }
    prevent(event); moveThumb(event);
  });
  listen(canvas, 'pointerdown', event => {
    if (!touch(event) || lookPointer !== null || !isActive()) return;
    prevent(event); onEngage(); lookPointer = event.pointerId;
    previous = {x: event.clientX, y: event.clientY}; capture(canvas, lookPointer);
  });
  listen(canvas, 'pointermove', event => {
    if (event.pointerId !== lookPointer || !previous) return;
    if (!isActive()) { reset(); return; }
    prevent(event);
    const rect = canvas.getBoundingClientRect();
    const delta = touchLook(event.clientX - previous.x, event.clientY - previous.y, rect.width, rect.height);
    previous = {x: event.clientX, y: event.clientY}; onLook(delta.x, delta.y);
  });
  const end = event => {
    if (event.pointerId === movePointer) resetMove();
    if (event.pointerId === lookPointer) resetLook();
  };
  // Window handlers also recover safely when capture isn't supported or is lost.
  for (const type of ['pointerup', 'pointercancel']) listen(view, type, end);
  listen(joystick, 'lostpointercapture', end); listen(canvas, 'lostpointercapture', end);
  listen(view, 'blur', reset); listen(view, 'resize', reset);
  listen(doc, 'visibilitychange', () => { if (doc.hidden) reset(); });
  return {
    read: () => isActive() ? {...movement} : {x: 0, y: 0},
    reset,
    dispose() {
      reset(); listeners.splice(0).forEach(remove => remove());
      [canvas.style.touchAction, joystick.style.touchAction] = originalTouchAction;
    },
  };
}
