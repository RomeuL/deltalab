/**
 * Pure geometry of the state diagram (Editor Visual, cap. 12 camada 2): every
 * edge, loop and arrow is computed here so the renderer only prints SVG.
 */
export const STATE_RADIUS = 28;

const ARROW_LENGTH = 11;
const ARROW_HALF_WIDTH = 5.5;
const MAX_BEND = 64;
const LABEL_OFFSET = 13;
const LOOP_SPREAD = 0.45;
const LOOP_CONTROL_SPREAD = 0.62;
const LOOP_HEIGHT = 54;
const INITIAL_ARROW_LENGTH = 44;
const MIN_LOOP_CLEARANCE = 0.9;
const LOOP_CANDIDATES = [-0.5, 0.5, 0, -0.25, -0.75, 0.25, 0.75, 1].map((turn) => turn * Math.PI);

export function edgeGeometry(from, to, { curved = false, loopAngle = -Math.PI / 2 } = {}) {
  if (from.id === to.id) return loopGeometry(from, loopAngle);

  const direction = unit(to.x - from.x, to.y - from.y);
  const normal = { x: direction.y, y: -direction.x };
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const bend = curved ? Math.min(MAX_BEND, length * 0.35) : 0;
  const control = {
    x: (from.x + to.x) / 2 + normal.x * bend,
    y: (from.y + to.y) / 2 + normal.y * bend,
  };
  const start = pointOnCircle(from, control);
  const tip = pointOnCircle(to, control);
  const end = shortenTowards(tip, control);
  const middle = quadraticPoint(start, control, end, 0.5);
  const labelSide = curved ? normal : upwardNormal(normal);

  return {
    path: `M${fmt(start.x)} ${fmt(start.y)} Q${fmt(control.x)} ${fmt(control.y)} ${fmt(end.x)} ${fmt(end.y)}`,
    tip,
    arrow: arrowHead(tip, unit(tip.x - control.x, tip.y - control.y)),
    label: {
      x: middle.x + labelSide.x * LABEL_OFFSET,
      y: middle.y + labelSide.y * LABEL_OFFSET,
    },
  };
}

function loopGeometry(state, angle) {
  const start = polar(state, STATE_RADIUS, angle - LOOP_SPREAD);
  const tip = polar(state, STATE_RADIUS, angle + LOOP_SPREAD);
  const firstControl = polar(state, STATE_RADIUS + LOOP_HEIGHT, angle - LOOP_CONTROL_SPREAD);
  const secondControl = polar(state, STATE_RADIUS + LOOP_HEIGHT, angle + LOOP_CONTROL_SPREAD);
  const end = shortenTowards(tip, secondControl);
  const apex = cubicPoint(start, firstControl, secondControl, end, 0.5);

  return {
    path: `M${fmt(start.x)} ${fmt(start.y)} C${fmt(firstControl.x)} ${fmt(firstControl.y)} ${fmt(secondControl.x)} ${fmt(secondControl.y)} ${fmt(end.x)} ${fmt(end.y)}`,
    tip,
    arrow: arrowHead(tip, unit(tip.x - secondControl.x, tip.y - secondControl.y)),
    label: polar(apex, LABEL_OFFSET, angle),
  };
}

export function initialArrowGeometry(state, angle = Math.PI) {
  const start = polar(state, STATE_RADIUS + INITIAL_ARROW_LENGTH, angle);
  const tip = polar(state, STATE_RADIUS, angle);
  const end = shortenTowards(tip, start);
  return {
    start,
    tip,
    path: `M${fmt(start.x)} ${fmt(start.y)} L${fmt(end.x)} ${fmt(end.y)}`,
    arrow: arrowHead(tip, unit(tip.x - start.x, tip.y - start.y)),
  };
}

/**
 * Self-loops go on top by default; when an edge or the initial arrow already
 * occupies that side the loop moves to the freest standard direction.
 */
export function chooseLoopAngle(state, neighbours, { initialAngle = null } = {}) {
  const occupied = neighbours
    .filter((other) => other.x !== state.x || other.y !== state.y)
    .map((other) => Math.atan2(other.y - state.y, other.x - state.x));
  if (initialAngle !== null) occupied.push(initialAngle);
  if (occupied.length === 0) return LOOP_CANDIDATES[0];

  const clearance = (angle) => Math.min(...occupied.map((used) => angularDistance(angle, used)));
  const free = LOOP_CANDIDATES.find((angle) => clearance(angle) >= MIN_LOOP_CLEARANCE);
  if (free !== undefined) return free;
  return LOOP_CANDIDATES.reduce((best, angle) =>
    clearance(angle) > clearance(best) ? angle : best,
  );
}

// ── vector helpers ───────────────────────────────────────────────────────────

function unit(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}

function upwardNormal(normal) {
  return normal.y > 0 ? { x: -normal.x, y: -normal.y } : normal;
}

function polar(center, radius, angle) {
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
}

function pointOnCircle(center, towards) {
  const direction = unit(towards.x - center.x, towards.y - center.y);
  return { x: center.x + direction.x * STATE_RADIUS, y: center.y + direction.y * STATE_RADIUS };
}

/** Ends the stroke inside the arrowhead so the line never pokes through its tip. */
function shortenTowards(tip, from) {
  const direction = unit(tip.x - from.x, tip.y - from.y);
  const cut = ARROW_LENGTH * 0.75;
  return { x: tip.x - direction.x * cut, y: tip.y - direction.y * cut };
}

function arrowHead(tip, direction) {
  const base = { x: tip.x - direction.x * ARROW_LENGTH, y: tip.y - direction.y * ARROW_LENGTH };
  const side = { x: -direction.y * ARROW_HALF_WIDTH, y: direction.x * ARROW_HALF_WIDTH };
  return [
    tip,
    { x: base.x + side.x, y: base.y + side.y },
    { x: base.x - side.x, y: base.y - side.y },
  ]
    .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(' ');
}

function quadraticPoint(p0, p1, p2, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  };
}

function angularDistance(first, second) {
  const difference = Math.abs(first - second) % (2 * Math.PI);
  return difference > Math.PI ? 2 * Math.PI - difference : difference;
}

function fmt(value) {
  return Number(value.toFixed(1));
}
