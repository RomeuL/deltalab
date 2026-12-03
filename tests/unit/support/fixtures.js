import {
  addState,
  createAutomaton,
  setFinal,
  setInitialState,
  setTransition,
} from '../../../src/engine/automaton.js';

/** The worked example of the manual (cap. 7): binary strings that end in "1". */
export function buildEndsWithOne() {
  let model = createAutomaton({ name: 'Reconhecedor_1', alphabet: ['0', '1'] });
  model = addState(model, { x: 200, y: 200 });
  model = addState(model, { x: 420, y: 200 });
  model = setInitialState(model, 's1');
  model = setFinal(model, 's2', true);
  model = setTransition(model, 's1', '0', 's1');
  model = setTransition(model, 's1', '1', 's2');
  model = setTransition(model, 's2', '0', 's1');
  return setTransition(model, 's2', '1', 's2');
}

/** A partial DFA over {a, b}: strings that start with "a"; δ(q0, b) is undefined. */
export function buildStartsWithA() {
  let model = createAutomaton({ name: 'Começa com a', alphabet: ['a', 'b'] });
  model = addState(model);
  model = addState(model);
  model = setInitialState(model, 's1');
  model = setFinal(model, 's2', true);
  model = setTransition(model, 's1', 'a', 's2');
  model = setTransition(model, 's2', 'a', 's2');
  return setTransition(model, 's2', 'b', 's2');
}
