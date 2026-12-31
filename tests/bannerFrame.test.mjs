import assert from 'node:assert/strict';
import test from 'node:test';
import { CENTRED, MAX_ZOOM, moveFrame, placePhoto } from '../src/bannerFrame.ts';

const box = { width: 400, height: 200 };
const tall = { width: 600, height: 1200 };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const fills = (p, b = box) => assert.ok(p.left <= 1e-6 && p.top <= 1e-6 && p.left + p.width >= b.width - 1e-6 && p.top + p.height >= b.height - 1e-6, JSON.stringify(p));

test('a new photo is centred and fills the banner', () => {
  assert.deepEqual(placePhoto(tall, box), { width: 400, height: 800, left: 0, top: -300 });
});

test('dragging follows the finger and stops at the edges', () => {
  const down = moveFrame(tall, box, CENTRED, 0, 120);
  close(placePhoto(tall, box, down).top, -180);
  const far = moveFrame(tall, box, CENTRED, 500, 5000);
  close(placePhoto(tall, box, far).top, 0);
  // Coming back from the edge starts moving straight away.
  close(placePhoto(tall, box, moveFrame(tall, box, far, 0, -10)).top, -10);
});

test('zooming keeps the middle in place, within limits', () => {
  const frame = moveFrame(tall, box, CENTRED, 0, 0, 2);
  close(frame.x, 0.5);
  close(frame.y, 0.5);
  assert.equal(moveFrame(tall, box, CENTRED, 0, 0, 99).zoom, MAX_ZOOM);
  assert.equal(moveFrame(tall, box, CENTRED, 0, 0, 0.2).zoom, 1);
});

test('the photo fills screens of any shape', () => {
  const frame = moveFrame(tall, box, CENTRED, -30, 250, 1.4);
  for (const b of [box, { width: 1400, height: 190 }, { width: 320, height: 250 }]) for (const p of [tall, { width: 1600, height: 500 }]) fills(placePhoto(p, b, frame), b);
});
