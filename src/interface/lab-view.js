/**
 * The laboratory (Telas 2–4): one single-page workspace whose synchronised
 * panels all re-render from the engine's model after every change.
 */

import { createDiagramEditor } from '../editor/diagram.js';
import { centerInCanvas } from '../editor/layout.js';
import { findState, getTransition } from '../engine/automaton.js';
import { analyzeStructure } from '../math/formal.js';
import { serializeProject } from '../persistence/storage.js';
import { configurationAt, simulate, VERDICT_REASONS } from '../simulator/simulator.js';
import { BRAND_LOCKUP, BRAND_MARK } from './brand.js';
import { createCommands } from './commands.js';
import { openDialog } from './dialog.js';
import { attributeSelectorValue, html, render } from './html.js';
import { icon } from './icons.js';
import { createLinkHighlighter } from './link-highlight.js';
import { createAnalysisPanel } from './panels/analysis-panel.js';
import { createExecutionPanel } from './panels/execution-panel.js';
import { createFormalPanel } from './panels/formal-panel.js';
import { createPropertiesPanel } from './panels/properties-panel.js';
import { createSimulatorPanel } from './panels/simulator-panel.js';
import { createTablePanel } from './panels/table-panel.js';
import { roadmapProgress } from './roadmap.js';
import { bindThemeToggle, themeButton } from './theme.js';
import { SPEEDS } from './ui-state.js';

const MAX_RUNS = 8;
const TOOLS = [
  { id: 'select', label: 'Selecionar', hint: 'Selecionar e mover (V)', key: 'v', icon: 'select' },
  { id: 'state', label: 'Estado', hint: 'Adicionar estado (A)', key: 'a', icon: 'state' },
  {
    id: 'transition',
    label: 'Transição',
    hint: 'Criar transição (T)',
    key: 't',
    icon: 'transition',
  },
  { id: 'edit', label: 'Editar', hint: 'Renomear / editar (E)', key: 'e', icon: 'edit' },
  { id: 'remove', label: 'Remover', hint: 'Remover elemento (X)', key: 'x', icon: 'remove' },
];
const GUIDE_HINTS = {
  3: 'Dê duplo clique na área do diagrama ou use a ferramenta “Estado” (A).',
  4: 'Adicione os símbolos de Σ no painel “Alfabeto Σ”, à direita.',
  5: 'Selecione um estado e marque “Estado inicial (q₀)” no painel.',
  6: 'Marque ao menos um estado como final. Com F = ∅ nenhuma cadeia é aceita.',
  7: 'Use “Transição” (T): arraste de um estado até outro e escolha o símbolo.',
  11: 'Diagrama, tabela e formalização já estão sincronizados. Vá para “Simular” e digite uma cadeia w.',
  12: 'Clique em “Executar” ou em “Próximo passo” para começar a leitura.',
  13: 'Avance e volte passo a passo (← →) e observe o estado ativo no diagrama.',
  14: 'Leia o veredito: a cadeia é aceita se a leitura termina em um estado de F.',
  15: 'Compare a sequência de estados visitados com o caminho no diagrama.',
};

export function mountLab(root, { session, toast }) {
  const { store, ui } = session;
  root.innerHTML = String(layout());

  const main = root.querySelector('.lab');
  const wrap = root.querySelector('.canvas-wrap');
  const guide = root.querySelector('.guide');
  const emptyState = root.querySelector('.canvas-empty');
  const projectName = root.querySelector('[data-project-name]');
  const saveStatus = root.querySelector('[data-save-status]');
  const highlighter = createLinkHighlighter(main);

  let editor;
  const commands = createCommands({
    store,
    ui,
    toast,
    canvasSize: () => editor.canvasSize(),
    refresh: () => scheduleRender(),
  });
  editor = createDiagramEditor({ wrap, store, ui, commands });

  // ── simulation (Módulo Simulador driven by the interface) ──────────────────

  let memo = { model: null, input: null, trace: null };
  function currentTrace() {
    const model = store.model;
    const { input } = ui.get().simulation;
    if (memo.model !== model || memo.input !== input)
      memo = { model, input, trace: simulate(model, input) };
    return memo.trace;
  }

  function setSimulation(patch) {
    ui.set((state) => ({ ...state, simulation: { ...state.simulation, ...patch } }));
  }

  function recordRun(trace) {
    const decided = [
      VERDICT_REASONS.ACCEPTED,
      VERDICT_REASONS.NOT_FINAL,
      VERDICT_REASONS.UNDEFINED_TRANSITION,
    ];
    if (!decided.includes(trace.reason)) return;
    ui.set((state) => ({
      ...state,
      runs: [
        { input: trace.input, accepted: trace.accepted },
        ...state.runs.filter((run) => run.input !== trace.input),
      ].slice(0, MAX_RUNS),
    }));
  }

  function goToStep(step, { playing = false } = {}) {
    const trace = currentTrace();
    if (!store.model.initial || trace.invalid.length > 0) return;
    const config = configurationAt(trace, step);
    setSimulation({ step: config.step, started: true, playing: playing && !config.finished });
    if (config.finished) recordRun(trace);
  }

  const simulation = {
    setInput: (input) => setSimulation({ input, step: 0, playing: false, started: false }),
    setSpeed: (speed) => setSimulation({ speed }),
    next: () => goToStep(ui.get().simulation.step + 1),
    previous: () => goToStep(ui.get().simulation.step - 1),
    goToEnd: () => goToStep(Number.POSITIVE_INFINITY),
    reset: () => setSimulation({ step: 0, playing: false, started: false }),
    run() {
      const { step, started } = ui.get().simulation;
      const config = configurationAt(currentTrace(), step);
      const from = config.finished && started ? 0 : step;
      if (config.total === 0) goToStep(0);
      else goToStep(from + 1, { playing: true });
    },
    togglePlay() {
      if (ui.get().simulation.playing) setSimulation({ playing: false });
      else simulation.run();
    },
    backToBuild: () => setMode('build'),
  };

  let playbackTimer = null;
  function schedulePlayback() {
    clearTimeout(playbackTimer);
    const { playing, step, speed } = ui.get().simulation;
    if (!playing) return;
    playbackTimer = setTimeout(() => goToStep(step + 1, { playing: true }), SPEEDS[speed].delay);
  }

  function setMode(mode) {
    if (ui.get().mode === mode) return;
    editor.escape();
    ui.set((state) => ({
      ...state,
      mode,
      selection: mode === 'simulate' ? null : state.selection,
      simulation: { ...state.simulation, step: 0, playing: false, started: false },
    }));
    if (mode === 'simulate') queueMicrotask(() => simulatorPanel.focusInput());
  }

  // ── panels ─────────────────────────────────────────────────────────────────

  const card = (name) => root.querySelector(`[data-card="${name}"]`);
  const simulatorPanel = createSimulatorPanel(card('simulator'), { simulation, ui });
  const panels = [
    createTablePanel(card('table'), { commands }),
    createFormalPanel(card('formal'), { ui }),
    createPropertiesPanel(card('properties'), { commands }),
    createAnalysisPanel(card('analysis'), {
      commands,
      onLoadRun: (input) => {
        simulation.setInput(input);
        simulation.goToEnd();
      },
      onFocusCell: (stateId, symbol) => {
        if (ui.get().mode !== 'build') return;
        const key = `cell:${stateId}:${symbol}`;
        root.querySelector(`[data-focus-key="${attributeSelectorValue(key)}"]`)?.focus();
      },
    }),
    simulatorPanel,
    createExecutionPanel(card('execution')),
  ];

  // ── rendering ──────────────────────────────────────────────────────────────

  function buildContext() {
    const model = store.model;
    const state = ui.get();
    const trace = currentTrace();
    const config = configurationAt(trace, state.simulation.step);
    const simulating = state.mode === 'simulate';
    const progress = roadmapProgress(model, {
      inputProvided: state.simulation.input.length > 0,
      simulationStarted: state.simulation.started || state.runs.length > 0,
      simulationFinished: state.runs.length > 0,
    });
    const suggestions = session.example?.suggestions.filter((word) =>
      [...word].every((symbol) => model.alphabet.includes(symbol)),
    );
    return {
      model,
      ui: state,
      analysis: analyzeStructure(model),
      trace,
      config,
      simulating,
      progress,
      suggestions: suggestions?.length ? suggestions : null,
      run: runHighlight(model, trace, config),
    };
  }

  let renderQueued = false;
  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    queueMicrotask(() => {
      renderQueued = false;
      renderAll();
    });
  }

  function renderAll() {
    const context = buildContext();
    main.dataset.mode = context.ui.mode;
    document.title = `${context.model.name} · DeltaLab`;
    renderTopbar(context);
    renderToolrail(context);
    editor.render(context);
    emptyState.hidden = context.simulating || context.model.states.length > 0;
    render(guide, guideView(context));
    for (const panel of panels) panel.render(context);
    highlighter.refresh();
  }

  function renderTopbar({ model, ui: state }) {
    if (document.activeElement !== projectName) projectName.value = model.name;
    for (const button of root.querySelectorAll('[data-mode-button]')) {
      button.setAttribute('aria-checked', String(button.dataset.modeButton === state.mode));
    }
    root.querySelector('[data-command="undo"]').disabled = state.mode !== 'build' || !store.canUndo;
    root.querySelector('[data-command="redo"]').disabled = state.mode !== 'build' || !store.canRedo;
    const status = {
      saved: ['ok', 'Salvo neste navegador'],
      saving: ['busy', 'Salvando…'],
      unsaved: ['idle', 'Exemplo: suas edições serão salvas'],
      error: ['error', 'Não foi possível salvar'],
    }[state.saveStatus];
    saveStatus.dataset.status = status[0];
    saveStatus.querySelector('span').textContent = status[1];
  }

  function renderToolrail({ ui: state, simulating }) {
    for (const button of root.querySelectorAll('[data-tool]')) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === state.tool));
      button.disabled = simulating;
    }
    for (const button of root.querySelectorAll('.toolrail [data-command]'))
      button.disabled = simulating;
  }

  function guideView({ progress, ui: state }) {
    const next = progress.next;
    return html`<div class="guide-card">
        <span class="guide-step">${next ? `Etapa ${next.number}/15` : '15/15'}</span>
        <p>${
          next
            ? html`<b>${next.title}.</b> ${GUIDE_HINTS[next.number] ?? ''}`
            : html`<b>Roteiro concluído.</b> Explore a bateria de testes |Σ|ᵏ no simulador.`
        }</p>
        <button type="button" class="icon-button small" data-guide-toggle aria-expanded="${state.guideOpen}"
          aria-controls="guide-list" title="Roteiro das 15 etapas">${icon('roadmap')}</button>
      </div>
      <ol id="guide-list" class="guide-list" ${state.guideOpen ? '' : 'hidden'}>
        ${progress.steps.map(
          (
            step,
          ) => html`<li class="${step.done ? 'is-done' : ''} ${step === next ? 'is-next' : ''}">
            <span class="guide-check" aria-hidden="true">${step.done ? icon('check') : step.number}</span>
            <span>${step.title}</span><span class="sr-only">${step.done ? '(concluída)' : '(pendente)'}</span>
          </li>`,
        )}
      </ol>`;
  }

  // ── events ─────────────────────────────────────────────────────────────────

  function onClick(event) {
    const target = event.target.closest(
      '[data-tool], [data-command], [data-mode-button], [data-guide-toggle], [data-empty]',
    );
    if (!target) return;
    if (target.dataset.tool) commands.setTool(target.dataset.tool);
    if (target.dataset.modeButton) setMode(target.dataset.modeButton);
    if (target.hasAttribute('data-guide-toggle')) ui.set({ guideOpen: !ui.get().guideOpen });
    if (target.dataset.empty === 'add') commands.addState();
    if (target.dataset.empty === 'example') session.loadManualExample();
    switch (target.dataset.command) {
      case 'undo':
        commands.undo();
        break;
      case 'redo':
        commands.redo();
        break;
      case 'clear':
        commands.clearCanvas();
        break;
      case 'organize':
        commands.organize();
        break;
      case 'export':
        exportProject();
        break;
      case 'shortcuts':
        showShortcuts();
        break;
      default:
    }
  }
  root.addEventListener('click', onClick);

  projectName.addEventListener('change', () => {
    if (!commands.renameProject(projectName.value)) projectName.value = store.model.name;
  });
  projectName.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') projectName.blur();
  });

  function exportProject() {
    const blob = new Blob([serializeProject(store.model)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileSlug(store.model.name)}.deltalab.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Arquivo .json baixado. Para reabri-lo, use “Abrir projeto” na página inicial.');
  }

  function onKeyDown(event) {
    if (document.querySelector('dialog[open]')) return;
    const typing = event.target.closest?.('input, select, textarea, [contenteditable="true"]');
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    const building = ui.get().mode === 'build';

    if (modifier && key === 's') {
      event.preventDefault();
      toast.info(
        'Seu projeto é salvo automaticamente neste navegador. Use “Exportar” para baixar o arquivo .json.',
      );
      return;
    }
    if (typing) return;
    if (modifier && key === 'z' && building) {
      event.preventDefault();
      if (event.shiftKey) commands.redo();
      else commands.undo();
      return;
    }
    if (modifier && key === 'y' && building) {
      event.preventDefault();
      commands.redo();
      return;
    }
    if (modifier || event.altKey) return;

    if (event.key === 'Escape') {
      if (!editor.escape()) commands.select(null);
      return;
    }
    if (event.key === '?') {
      showShortcuts();
      return;
    }
    if (key === 'c') return setMode('build');
    if (key === 's') return setMode('simulate');

    if (building) {
      const tool = TOOLS.find((item) => item.key === key);
      if (tool) commands.setTool(tool.id);
      if ((event.key === 'Delete' || event.key === 'Backspace') && ui.get().selection) {
        event.preventDefault();
        const { selection } = ui.get();
        if (selection.kind === 'state') commands.removeState(selection.id);
        else commands.removeEdge(selection.from, selection.to);
      }
      return;
    }

    const onButton = event.target.closest?.('button');
    const simulationKeys = {
      ArrowRight: simulation.next,
      ArrowLeft: simulation.previous,
      Home: simulation.reset,
      End: simulation.goToEnd,
      ' ': onButton ? null : simulation.togglePlay,
    };
    const handler = simulationKeys[event.key];
    if (handler) {
      event.preventDefault();
      handler();
    }
  }
  document.addEventListener('keydown', onKeyDown);

  // ── lifecycle ──────────────────────────────────────────────────────────────

  const unsubscribeStore = store.subscribe(() => {
    dropStaleSelection();
    scheduleRender();
  });
  const unsubscribeUi = ui.subscribe(() => {
    schedulePlayback();
    scheduleRender();
  });

  function dropStaleSelection() {
    const { selection } = ui.get();
    if (!selection) return;
    const model = store.model;
    const exists =
      selection.kind === 'state'
        ? findState(model, selection.id) !== null
        : model.alphabet.some(
            (symbol) => getTransition(model, selection.from, symbol) === selection.to,
          );
    if (!exists) ui.set({ selection: null });
  }

  const resizeObserver =
    typeof ResizeObserver === 'function' ? new ResizeObserver(() => scheduleRender()) : null;
  resizeObserver?.observe(wrap);
  const unbindTheme = bindThemeToggle(root);

  if (session.centerOnMount) {
    session.centerOnMount = false;
    store.reset(centerInCanvas(store.model, editor.canvasSize()));
  }
  renderAll();
  if (ui.get().mode === 'simulate') simulatorPanel.focusInput();

  return () => {
    unbindTheme();
    root.removeEventListener('click', onClick);
    clearTimeout(playbackTimer);
    document.removeEventListener('keydown', onKeyDown);
    unsubscribeStore();
    unsubscribeUi();
    resizeObserver?.disconnect();
    highlighter.destroy();
    editor.destroy();
  };
}

function runHighlight(model, trace, config) {
  if (!model.initial || trace.invalid.length > 0) {
    return {
      current: null,
      visited: new Set(),
      takenEdge: null,
      visitedEdges: new Set(),
      verdict: null,
    };
  }
  const steps = trace.steps.slice(0, config.step).filter((step) => step.to !== null);
  const last = config.lastStep;
  let verdict = null;
  if (config.halted) verdict = 'halted';
  else if (config.finished) verdict = trace.accepted ? 'accepted' : 'rejected';
  return {
    current: config.current,
    visited: new Set(trace.visited.slice(0, config.step + 1)),
    takenEdge: last?.to ? `${last.from}→${last.to}` : null,
    visitedEdges: new Set(steps.map((step) => `${step.from}→${step.to}`)),
    verdict,
  };
}

function fileSlug(name) {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return slug || 'automato';
}

function showShortcuts() {
  const rows = [
    ['C / S', 'Alternar entre Construir e Simular'],
    ['V · A · T · E · X', 'Ferramentas: selecionar, estado, transição, editar, remover'],
    ['Duplo clique', 'Criar estado na área vazia · renomear estado · editar transição'],
    ['Enter / F2', 'Renomear o estado focado'],
    ['I · F', 'Tornar o estado focado inicial · alternar final'],
    ['Setas (+ Shift)', 'Mover o estado focado'],
    ['Delete', 'Remover o item selecionado'],
    ['Ctrl + Z / Ctrl + Shift + Z', 'Desfazer / refazer'],
    ['→ / ←', 'Simulação: próximo passo / passo anterior'],
    ['Espaço', 'Simulação: executar ou pausar'],
    ['Home / End', 'Simulação: reiniciar / ir ao resultado'],
    ['Esc', 'Cancelar a ação atual ou limpar a seleção'],
  ];
  openDialog({
    title: 'Atalhos de teclado',
    className: 'dialog-wide',
    content: html`<table class="shortcut-table">
      <tbody>${rows.map(([keys, action]) => html`<tr><th scope="row"><kbd>${keys}</kbd></th><td>${action}</td></tr>`)}</tbody>
    </table>`,
    actions: [{ value: 'close', label: 'Entendi', variant: 'primary' }],
  });
}

function layout() {
  return html`<header class="topbar">
      <a class="brand" href="#/" aria-label="DeltaLab — página inicial">${BRAND_MARK}${BRAND_LOCKUP}</a>
      <div class="project-meta">
        <label class="sr-only" for="project-name">Nome do projeto</label>
        <input id="project-name" class="project-name" data-project-name autocomplete="off" spellcheck="false" maxlength="60">
        <span class="type-badge" title="Autômato Finito Determinístico — o AFND chega no Estágio 2">Modo: AFD</span>
      </div>
      <div class="mode-switch" role="radiogroup" aria-label="Modo de trabalho">
        <button type="button" role="radio" data-mode-button="build" aria-checked="true" title="Construir (C)">${icon('build')}<span>Construir</span></button>
        <button type="button" role="radio" data-mode-button="simulate" aria-checked="false" title="Simular (S)">${icon('simulate')}<span>Simular</span></button>
      </div>
      <div class="topbar-actions">
        <button type="button" class="icon-button" data-command="undo" aria-label="Desfazer" title="Desfazer (Ctrl+Z)">${icon('undo')}</button>
        <button type="button" class="icon-button" data-command="redo" aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)">${icon('redo')}</button>
        <p class="save-status" data-save-status aria-live="polite"><i aria-hidden="true"></i><span></span></p>
        <button type="button" class="button small" data-command="export" title="Baixar o projeto em JSON">${icon('download')}<span>Exportar</span></button>
        <a class="icon-button" href="#/aprendizado" aria-label="Área de Aprendizado" title="Área de Aprendizado">${icon('book')}</a>
        <button type="button" class="icon-button" data-command="shortcuts" aria-label="Atalhos de teclado" title="Atalhos (?)">${icon('keyboard')}</button>
        ${themeButton()}
      </div>
    </header>
    <main id="main" class="lab" data-mode="build" tabindex="-1">
      <nav class="toolrail" aria-label="Ferramentas do construtor">
        ${TOOLS.map(
          (
            tool,
          ) => html`<button type="button" class="tool" data-tool="${tool.id}" aria-pressed="false" title="${tool.hint}">
            ${icon(tool.icon)}<span>${tool.label}</span></button>`,
        )}
        <hr>
        <button type="button" class="tool" data-command="organize" title="Organizar o diagrama automaticamente">${icon('organize')}<span>Organizar</span></button>
        <button type="button" class="tool" data-command="clear" title="Limpar tela (pode ser desfeito)">${icon('clear')}<span>Limpar</span></button>
      </nav>

      <section class="stage" aria-label="Área de trabalho">
        <div class="canvas-wrap" data-tool="select">
          <svg class="diagram" role="group" aria-label="Diagrama de estados (grafo orientado)" aria-describedby="diagram-help">
            <g class="diagram-content"></g>
            <g class="diagram-overlay" aria-hidden="true"></g>
          </svg>
          <p id="diagram-help" class="sr-only">Use Tab para percorrer estados e transições. Em um estado: Enter renomeia, I torna inicial, F alterna final, setas movem e Delete remove. Tudo também pode ser editado pela tabela de transições.</p>
          <div class="guide" aria-live="polite"></div>
          <div class="canvas-empty" hidden>
            <div class="canvas-empty-card">
              ${icon('state')}
              <h2>Comece pelos estados</h2>
              <p>Dê duplo clique em qualquer ponto da área ou use os botões abaixo.</p>
              <div class="button-row">
                <button type="button" class="button primary" data-empty="add">${icon('plus')} Adicionar estado</button>
                <button type="button" class="button" data-empty="example">Carregar exemplo do manual</button>
              </div>
            </div>
          </div>
          <div class="canvas-legend only-build" aria-hidden="true">
            <span><i class="legend-initial"></i>inicial</span>
            <span><i class="legend-final"></i>final</span>
            <span><i class="legend-unreachable"></i>inacessível</span>
          </div>
          <div class="canvas-legend only-simulate" aria-hidden="true">
            <span><i class="legend-current"></i>estado atual</span>
            <span><i class="legend-taken"></i>transição executada</span>
            <span class="legend-lock">${icon('info')} edição bloqueada na simulação</span>
          </div>
          <div class="popover" hidden></div>
          <input class="inline-rename" hidden aria-label="Novo nome do estado" autocomplete="off" spellcheck="false" maxlength="12">
        </div>

        <div class="dock">
          <section class="card only-simulate" data-card="simulator" aria-labelledby="simulator-title">
            <header class="card-head">
              <h2 id="simulator-title">${icon('simulate')} Simulador de cadeias</h2>
              <label class="speed">Velocidade
                <select data-sim-speed>${Object.entries(SPEEDS).map(([value, speed]) => html`<option value="${value}">${speed.label}</option>`)}</select>
              </label>
            </header>
            <div class="sim-input-row">
              <label for="sim-input">Cadeia de entrada <span class="math">w</span></label>
              <input id="sim-input" class="sim-input" data-sim-input autocomplete="off" spellcheck="false" placeholder="ex.: 101" inputmode="text">
            </div>
            <div class="card-body" data-panel-body></div>
          </section>
          <section class="card" data-card="table" aria-labelledby="table-title">
            <header class="card-head">
              <h2 id="table-title">${icon('table')} Tabela de transições <span class="math">δ</span></h2>
              <span class="sync-badge">${icon('check')} Sincronizada</span>
            </header>
            <div class="card-body" data-panel-body></div>
          </section>
          <section class="card only-build" data-card="formal" aria-labelledby="formal-title">
            <header class="card-head">
              <h2 id="formal-title">${icon('sigma')} Formalização matemática <span class="math">M</span></h2>
              <label class="switch"><input type="checkbox" data-captions-toggle checked><span>Legendas</span></label>
            </header>
            <div class="card-body" data-panel-body></div>
          </section>
        </div>
      </section>

      <aside class="sidebar" aria-label="Painéis do autômato">
        <section class="card only-build" data-card="properties" aria-labelledby="properties-title">
          <header class="card-head"><h2 id="properties-title">Propriedades</h2></header>
          <div class="card-body" data-panel-body></div>
        </section>
        <section class="card only-simulate" data-card="execution" aria-labelledby="execution-title">
          <header class="card-head"><h2 id="execution-title">Estado da execução</h2></header>
          <div class="card-body" data-panel-body></div>
        </section>
        <section class="card" data-card="analysis" aria-labelledby="analysis-title">
          <header class="card-head"><h2 id="analysis-title">Área de análise</h2></header>
          <div class="card-body" data-panel-body></div>
        </section>
      </aside>
    </main>`;
}
