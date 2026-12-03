import { describe, expect, it } from 'vitest';
import {
  chooseLoopAngle,
  edgeGeometry,
  initialArrowGeometry,
  STATE_RADIUS,
} from '../../../src/editor/geometry.js';
import { centerInCanvas, findFreeSpot, layeredLayout } from '../../../src/editor/layout.js';
import { addState, createAutomaton } from '../../../src/engine/automaton.js';
import { buildEndsWithOne } from '../support/fixtures.js';

const a = { id: 'a', x: 100, y: 200 };
const b = { id: 'b', x: 300, y: 200 };

function distance(p, q) {
  return Math.hypot(p.x - q.x, p.y - q.y);
}

describe('edgeGeometry', () => {
  it('draws a straight edge between the borders of both circles', () => {
    const edge = edgeGeometry(a, b);

    expect(edge.path.startsWith(`M${a.x + STATE_RADIUS} ${a.y}`)).toBe(true);
    expect(distance(edge.tip, b)).toBeCloseTo(STATE_RADIUS);
    expect(edge.label.y).toBeLessThan(a.y);
  });

  it('bends opposite edges to different sides so both stay readable', () => {
    const forward = edgeGeometry(a, b, { curved: true });
    const backward = edgeGeometry(b, a, { curved: true });

    expect(forward.label.y).toBeLessThan(a.y);
    expect(backward.label.y).toBeGreaterThan(a.y);
  });

  it('draws a self-loop with the standard geometry above the state', () => {
    const loop = edgeGeometry(a, a, { loopAngle: -Math.PI / 2 });

    expect(loop.path).toContain('C');
    expect(loop.label.y).toBeLessThan(a.y - STATE_RADIUS * 2);
    expect(Math.abs(loop.label.x - a.x)).toBeLessThan(1);
  });

  it('builds an arrowhead whose tip touches the target circle', () => {
    const { arrow, tip } = edgeGeometry(a, b);

    expect(arrow.startsWith(`${tip.x.toFixed(1)},${tip.y.toFixed(1)}`)).toBe(true);
  });
});

describe('initialArrowGeometry', () => {
  it('enters the initial state from the left', () => {
    const arrow = initialArrowGeometry(a);

    expect(arrow.start.x).toBeLessThan(a.x - STATE_RADIUS);
    expect(distance(arrow.tip, a)).toBeCloseTo(STATE_RADIUS);
  });
});

describe('chooseLoopAngle', () => {
  it('prefers the top of the state', () => {
    expect(chooseLoopAngle(a, [b])).toBeCloseTo(-Math.PI / 2);
  });

  it('moves the loop away from an edge that leaves upwards', () => {
    const above = { id: 'c', x: 100, y: 0 };

    expect(chooseLoopAngle(a, [above])).toBeCloseTo(Math.PI / 2);
  });
});

describe('layout helpers', () => {
  it('places the first state at the centre-left of the canvas', () => {
    const spot = findFreeSpot([], { width: 1000, height: 400 });

    expect(spot.x).toBe(300);
    expect(Math.abs(spot.y - 200)).toBeLessThanOrEqual(10);
  });

  it('places the next state to the right of the last one, never on top of a state', () => {
    const states = [{ x: 300, y: 200 }];
    const spot = findFreeSpot(states, { width: 1000, height: 400 });

    expect(spot.x).toBeGreaterThan(states[0].x);
    expect(distance(spot, states[0])).toBeGreaterThanOrEqual(110);
  });

  it('keeps clear of the guide band at the top', () => {
    const spot = findFreeSpot([{ x: 300, y: 200 }], { width: 360, height: 400 });

    expect(spot.y).toBeGreaterThanOrEqual(70);
  });

  it('lays states out in columns by distance from q0', () => {
    let model = buildEndsWithOne();
    model = addState(model, { x: 0, y: 0 });
    const positions = layeredLayout(model, { width: 900, height: 400 });

    expect(positions.get('s1').x).toBeLessThan(positions.get('s2').x);
    expect(positions.get('s2').x).toBeLessThan(positions.get('s3').x);
  });

  it('lays out an automaton without q0', () => {
    let model = createAutomaton();
    model = addState(addState(model));

    expect(layeredLayout(model, { width: 600, height: 400 }).size).toBe(2);
  });
});

describe('centerInCanvas', () => {
  it('centres the drawing without changing its shape', () => {
    const model = centerInCanvas(buildEndsWithOne(), { width: 1000, height: 600 });

    expect(model.states.map((state) => [state.x, state.y])).toEqual([
      [390, 300],
      [610, 300],
    ]);
  });
});
