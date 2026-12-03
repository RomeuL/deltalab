/**
 * The 15-step operational flow of the manual (cap. 5, Figura 1). Progress is
 * derived from the model and the simulation, never stored, so it can't drift.
 */
export const ROADMAP_STEPS = Object.freeze([
  { number: 1, title: 'Criar novo autômato' },
  { number: 2, title: 'Definir tipo (AFD/AFND)' },
  { number: 3, title: 'Definir estados (Q)' },
  { number: 4, title: 'Definir alfabeto (Σ)' },
  { number: 5, title: 'Estado inicial (q₀)' },
  { number: 6, title: 'Estados finais (F)' },
  { number: 7, title: 'Criar transições (δ)' },
  { number: 8, title: 'Visualizar diagrama' },
  { number: 9, title: 'Formalização (M)' },
  { number: 10, title: 'Tabela de transições' },
  { number: 11, title: 'Inserir cadeia (w)' },
  { number: 12, title: 'Executar simulação' },
  { number: 13, title: 'Acompanhar passos' },
  { number: 14, title: 'Resultado (aceita/rejeita)' },
  { number: 15, title: 'Analisar estados' },
]);

export function roadmapProgress(model, { inputProvided, simulationStarted, simulationFinished }) {
  const hasStates = model.states.length > 0;
  const hasTransitions = Object.keys(model.transitions).length > 0;
  const viewsSynchronised = hasStates && hasTransitions;
  const done = {
    1: true,
    2: true,
    3: hasStates,
    4: model.alphabet.length > 0,
    5: model.initial !== null,
    6: model.states.some((state) => state.final),
    7: hasTransitions,
    8: viewsSynchronised,
    9: viewsSynchronised,
    10: viewsSynchronised,
    11: inputProvided || simulationStarted,
    12: simulationStarted,
    13: simulationStarted,
    14: simulationFinished,
    15: simulationFinished,
  };
  const steps = ROADMAP_STEPS.map((step) => ({ ...step, done: done[step.number] }));
  return {
    steps,
    next: steps.find((step) => !step.done) ?? null,
    completed: steps.filter((step) => step.done).length,
  };
}
