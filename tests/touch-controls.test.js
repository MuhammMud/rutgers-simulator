import test from 'node:test';
import assert from 'node:assert/strict';
import {joystickVector, touchMovement, touchLook, createTouchControls} from '../src/touch-controls.js';

test('thumb motion has a dead zone, gradual speed and a circular maximum', () => {
  assert.deepEqual(joystickVector(3, 3, 45), {x: 0, y: 0});
  const half = joystickVector(0, -24, 48);
  assert.ok(half.y > .4 && half.y < .5); assert.equal(half.x, 0);
  const diagonal = joystickVector(100, -100, 48);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-12);
  assert.ok(diagonal.x > 0 && diagonal.y > 0);
  assert.deepEqual(joystickVector(NaN, 0, 48), {x: 0, y: 0});
});

test('analog movement follows camera yaw and stays slow for a gentle thumb push', () => {
  const forward = touchMovement({x: 0, y: .4}, 0);
  assert.equal(forward.x, 0); assert.equal(forward.z, -.4);
  const turn = touchMovement({x: 0, y: .4}, -Math.PI / 2);
  assert.ok(Math.abs(turn.x - .4) < 1e-12); assert.ok(Math.abs(turn.z) < 1e-12);
  assert.ok(Math.abs(Math.hypot(...Object.values(touchMovement({x: 1, y: 1}, .6))) - 1) < 1e-12);
  assert.deepEqual(touchLook(20, -10, 400, 800), touchLook(20, -10, 800, 400));
});

class Surface extends EventTarget {
  constructor(rect = {left: 0, top: 0, width: 120, height: 120}) {
    super(); this.rect = rect; this.style = {}; this.classList = {add() {}, remove() {}}; this.captures = new Set();
  }
  getBoundingClientRect() { return this.rect; }
  setPointerCapture(id) { this.captures.add(id); }
  releasePointerCapture(id) { this.captures.delete(id); }
  pointer(type, pointerId, x = 0, y = 0, pointerType = 'touch') {
    const event = new Event(type, {cancelable: true});
    Object.assign(event, {pointerId, clientX: x, clientY: y, pointerType, button: 0}); this.dispatchEvent(event);
  }
}

test('two thumbs remain independent and interruption never leaves movement held', () => {
  const view = new Surface(), doc = new Surface(); doc.defaultView = view;
  const canvas = new Surface({left: 0, top: 0, width: 400, height: 800}); canvas.ownerDocument = doc;
  const joystick = new Surface(), thumb = new Surface({left: 0, top: 0, width: 40, height: 40});
  const looks = []; let active = true;
  const controls = createTouchControls({canvas, joystick, thumb, isActive: () => active, onLook: (...delta) => looks.push(delta)});
  joystick.pointer('pointerdown', 1, 60, 20);
  joystick.pointer('pointerdown', 9, 100, 60);
  assert.equal(controls.read().y, 1, 'a second pointer cannot steal the held joystick');
  canvas.pointer('pointerdown', 2, 300, 400); canvas.pointer('pointermove', 2, 320, 410);
  assert.equal(controls.read().y, 1); assert.equal(looks.length, 1); assert.ok(looks[0][0] > 0);
  view.pointer('pointerup', 2); assert.equal(controls.read().y, 1, 'lifting look thumb does not stop the other thumb');
  view.pointer('pointercancel', 1); assert.deepEqual(controls.read(), {x: 0, y: 0});
  joystick.pointer('pointerdown', 3, 60, 20); joystick.pointer('lostpointercapture', 3);
  assert.deepEqual(controls.read(), {x: 0, y: 0});
  joystick.pointer('pointerdown', 4, 60, 20); view.dispatchEvent(new Event('blur'));
  assert.deepEqual(controls.read(), {x: 0, y: 0}); assert.equal(joystick.captures.size, 0);
  joystick.pointer('pointerdown', 5, 60, 20, 'mouse'); assert.deepEqual(controls.read(), {x: 0, y: 0});
  active = false; joystick.pointer('pointerdown', 6, 60, 20); assert.equal(joystick.captures.size, 0);
  controls.dispose(); active = true; joystick.pointer('pointerdown', 7, 60, 20);
  assert.deepEqual(controls.read(), {x: 0, y: 0});
});

test('explicit mouse preview supports drags while retaining active-state gating', () => {
  const view = new Surface(), doc = new Surface(); doc.defaultView = view;
  const canvas = new Surface({left: 0, top: 0, width: 400, height: 800}); canvas.ownerDocument = doc;
  const joystick = new Surface(), thumb = new Surface({left: 0, top: 0, width: 40, height: 40});
  let active = true; const looks = [];
  const controls = createTouchControls({canvas, joystick, thumb, allowMouse: true,
    isActive: () => active, onLook: (...delta) => looks.push(delta)});
  joystick.pointer('pointerdown', 1, 100, 60, 'mouse');
  assert.equal(controls.read().x, 1); view.pointer('pointerup', 1, 100, 60, 'mouse');
  assert.deepEqual(controls.read(), {x: 0, y: 0});
  canvas.pointer('pointerdown', 1, 300, 400, 'mouse'); canvas.pointer('pointermove', 1, 320, 400, 'mouse');
  assert.equal(looks.length, 1);
  active = false; canvas.pointer('pointermove', 1, 340, 400, 'mouse');
  assert.equal(looks.length, 1); assert.equal(canvas.captures.size, 0);
  controls.dispose();
});
