import { describe, expect, it } from 'vitest';
import {
  addState,
  addSymbol,
  createAutomaton,
  setInitialState,
} from '../../../src/engine/automaton.js';
import { ROADMAP_STEPS, roadmapProgress } from '../../../src/interface/roadmap.js';
import { buildEndsWithOne } from '../support/fixtures.js';

const idle = { inputProvided: false, simulationStarted: false, simulationFinished: false };

describe('roadmapProgress', () => {
  it('follows the 15 steps of Figura 1', () => {
    expect(ROADMAP_STEPS).toHaveLength(15);
    expect(ROADMAP_STEPS.map((step) => step.number)).toEqual(
      [...Array(15).keys()].map((i) => i + 1),
    );
  });

  it('points a new automaton to step 3 (Q)', () => {
    const progress = roadmapProgress(createAutomaton(), idle);

    expect(progress.steps.filter((step) => step.done).map((step) => step.number)).toEqual([1, 2]);
    expect(progress.next.number).toBe(3);
  });

  it('asks for Σ and then q0 in order', () => {
    let model = addState(createAutomaton());
    expect(roadmapProgress(model, idle).next.number).toBe(4);

    model = addSymbol(model, '0');
    expect(roadmapProgress(model, idle).next.number).toBe(5);

    model = setInitialState(model, 's1');
    expect(roadmapProgress(model, idle).next.number).toBe(6);
  });

  it('moves to the simulation once the views are synchronised', () => {
    expect(roadmapProgress(buildEndsWithOne(), idle).next.number).toBe(11);
  });

  it('completes when a simulation reaches its verdict', () => {
    const progress = roadmapProgress(buildEndsWithOne(), {
      inputProvided: true,
      simulationStarted: true,
      simulationFinished: true,
    });

    expect(progress.next).toBeNull();
    expect(progress.completed).toBe(15);
  });
});
