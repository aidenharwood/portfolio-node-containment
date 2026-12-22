import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { frameSubject, type FreeArea } from '../src/render/stage/framing.ts';

const HEIGHT = 1.8;
const desktop = { width: 1440, height: 900 };
const between: FreeArea = { left: 390, top: 100, right: 1080, bottom: 640 };

function pixelOf(view: typeof desktop, free: FreeArea, height: number): { x: number; y: number } {
  const frame = frameSubject(view, free, HEIGHT, 4.4, 'figure');
  const camera = new PerspectiveCamera(frame.fov, view.width / view.height, 0.1, 100);
  camera.position.set(0, frame.aim, frame.distance);
  camera.setViewOffset(view.width, view.height, frame.shiftX, frame.shiftY, view.width, view.height);
  camera.updateMatrixWorld();
  const point = new Vector3(0, height, 0).project(camera);
  return { x: ((point.x + 1) / 2) * view.width, y: ((1 - point.y) / 2) * view.height };
}

describe('framing the operative between the panels', () => {
  test('head and feet both land inside the free area, centred across it', () => {
    for (const [view, free] of [[desktop, between], [{ width: 390, height: 844 }, { left: 12, top: 60, right: 378, bottom: 330 }]] as const) {
      const [feet, head] = [pixelOf(view, free, 0), pixelOf(view, free, HEIGHT)];
      assert.ok(head.y >= free.top && feet.y <= free.bottom, `${head.y} to ${feet.y}`);
      assert.ok(Math.abs(head.x - (free.left + free.right) / 2) < 1);
      assert.ok(feet.y - head.y > (free.bottom - free.top) * 0.7);
    }
  });

  test('a head shot steps closer and aims at the face', () => {
    const figure = frameSubject(desktop, between, HEIGHT, 4.4, 'figure');
    const head = frameSubject(desktop, between, HEIGHT, 4.4, 'head');
    assert.ok(head.distance < figure.distance);
    assert.ok(head.aim > HEIGHT * 0.8);
  });

  test('a tight corner never pushes the camera further back than the room allows', () => {
    assert.equal(frameSubject(desktop, between, HEIGHT, 1.2, 'head').distance, 1.2);
  });

  test('a squeezed layout still gives a usable lens', () => {
    const { fov } = frameSubject(desktop, { left: 500, top: 400, right: 500, bottom: 400 }, HEIGHT, 4.4, 'figure');
    assert.ok(Number.isFinite(MathUtils.degToRad(fov)) && fov > 0 && fov < 90);
  });
});
