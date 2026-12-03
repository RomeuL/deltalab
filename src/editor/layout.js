/** Placement helpers for states created without a pointer and for "Organizar". */
const MARGIN = 80;
const SPACING = 110;
const GRID = 20;
const GUIDE_BAND = 70;
const MIN_COLUMN_GAP = 150;
const MAX_COLUMN_GAP = 230;
const ROW_GAP = 130;

/**
 * The first state goes to the centre-left of the canvas and the next ones flow
 * to the right of the last state, skipping occupied spots and the band at the
 * top where the step guide sits.
 */
export function findFreeSpot(states, { width, height }) {
  const last = states.at(-1);
  const preferred = last ? { x: last.x + 170, y: last.y } : { x: width * 0.3, y: height * 0.5 };
  const candidates = [];
  for (let y = GUIDE_BAND + MARGIN / 2; y <= Math.max(GUIDE_BAND, height - MARGIN); y += GRID) {
    for (let x = MARGIN; x <= Math.max(MARGIN, width - MARGIN); x += GRID) {
      const clear = states.every((state) => Math.hypot(state.x - x, state.y - y) >= SPACING);
      if (clear) candidates.push({ x, y });
    }
  }
  if (candidates.length === 0) {
    const offset = (states.length % 8) * 24;
    return { x: width / 2 + offset, y: height / 2 + offset };
  }
  const distance = (point) => Math.hypot(point.x - preferred.x, point.y - preferred.y);
  return candidates.reduce((best, point) => (distance(point) < distance(best) ? point : best));
}

/**
 * Columns by breadth-first distance from q0 (left to right, as in the manual's
 * figures); states that q0 cannot reach go to an extra column on the right.
 */
export function layeredLayout(model, { width, height }) {
  const depth = new Map();
  const start = model.initial ?? model.states[0]?.id;
  if (start) {
    depth.set(start, 0);
    const queue = [start];
    while (queue.length > 0) {
      const from = queue.shift();
      for (const symbol of model.alphabet) {
        const to = model.transitions[from]?.[symbol];
        if (to === undefined || depth.has(to)) continue;
        depth.set(to, depth.get(from) + 1);
        queue.push(to);
      }
    }
  }
  const deepest = Math.max(0, ...depth.values());
  for (const state of model.states) {
    if (!depth.has(state.id)) depth.set(state.id, deepest + 1);
  }

  const columns = new Map();
  for (const state of model.states) {
    const column = depth.get(state.id);
    if (!columns.has(column)) columns.set(column, []);
    columns.get(column).push(state.id);
  }

  const columnCount = Math.max(...columns.keys(), 0) + 1;
  const usableWidth = width - 2 * MARGIN - 40;
  const gap = Math.min(
    MAX_COLUMN_GAP,
    Math.max(MIN_COLUMN_GAP, usableWidth / Math.max(1, columnCount - 1)),
  );
  const left = Math.max(MARGIN + 40, (width - gap * (columnCount - 1)) / 2);
  const positions = new Map();
  for (const [column, ids] of columns) {
    ids.forEach((id, row) => {
      positions.set(id, {
        x: left + column * gap,
        y: height / 2 + (row - (ids.length - 1) / 2) * ROW_GAP,
      });
    });
  }
  return positions;
}

/** Moves the whole drawing so its centre matches the centre of the canvas. */
export function centerInCanvas(model, { width, height }) {
  if (model.states.length === 0) return model;
  const xs = model.states.map((state) => state.x);
  const ys = model.states.map((state) => state.y);
  const dx = width / 2 - (Math.min(...xs) + Math.max(...xs)) / 2;
  const dy = height / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
  return {
    ...model,
    states: model.states.map((state) => ({ ...state, x: state.x + dx, y: state.y + dy })),
  };
}
