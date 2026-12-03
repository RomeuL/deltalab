import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/examples.js';
import { simulate } from '../../src/simulator/simulator.js';

const expectedVerdicts = {
  'termina-em-1': { 101: true, 10: false, 1: true, '': false },
  'numero-par-de-zeros': { 1001: true, 0: false, '': true, '000': false },
  'contem-01': { 1101: true, 110: false, '01': true },
  'divisivel-por-3': { 110: true, 111: false, 1001: true, 0: true },
  'comeca-com-a': { ab: true, ba: false, a: true, '': false },
};

describe('EXAMPLES', () => {
  it.each(EXAMPLES.map((example) => [example.id, example]))(
    '%s recognises the language it describes',
    (id, example) => {
      const model = example.build();
      for (const [input, accepted] of Object.entries(expectedVerdicts[id])) {
        expect(simulate(model, input).accepted, `${id} on "${input}"`).toBe(accepted);
      }
    },
  );

  it('only suggests strings over the alphabet of each example', () => {
    for (const example of EXAMPLES) {
      const model = example.build();
      for (const suggestion of example.suggestions) {
        expect([...suggestion].every((symbol) => model.alphabet.includes(symbol))).toBe(true);
      }
    }
  });
});
