/**
 * Application shell: hash routing between the three views, project sessions
 * and automatic saving to the browser library.
 */
import { AutomatonError, createAutomaton } from './engine/automaton.js';
import { createStore } from './engine/store.js';
import { EXAMPLES, findExample } from './examples.js';
import { openDialog } from './interface/dialog.js';
import { mountHome } from './interface/home-view.js';
import { html } from './interface/html.js';
import { mountLab } from './interface/lab-view.js';
import { mountLearn } from './interface/learn-view.js';
import { createToaster } from './interface/toast.js';
import { createUiState, initialUiState } from './interface/ui-state.js';
import { createProjectId, createProjectLibrary, parseProject } from './persistence/storage.js';

const SAVE_DELAY = 400;
const ROUTES = { home: '#/', lab: '#/laboratorio', learn: '#/aprendizado' };

export function createApp({ root, toastRegion, storage, storageIsVolatile = false }) {
  const toast = createToaster(toastRegion);
  const library = createProjectLibrary(storage, {
    onError: (error) => {
      console.error(error);
      toast.error(error.message);
    },
  });
  let session = null;
  let unmount = null;

  // ── sessions ───────────────────────────────────────────────────────────────

  function startSession(
    model,
    {
      id = createProjectId(),
      example = null,
      mode = 'build',
      input = '',
      center = false,
      saveNow = false,
    },
  ) {
    session?.dispose();
    const store = createStore(model);
    const ui = createUiState({
      ...initialUiState({ mode, input }),
      saveStatus: example && !saveNow ? 'unsaved' : 'saved',
    });

    let pendingSave = null;
    function save() {
      pendingSave = null;
      try {
        library.save(id, store.model);
        library.setLastOpened(id);
        ui.set({ saveStatus: 'saved' });
      } catch (error) {
        console.error(error);
        ui.set({ saveStatus: 'error' });
        toast.error(
          'Não foi possível salvar neste navegador. Use “Exportar” para guardar o arquivo .json.',
        );
      }
    }
    const unsubscribe = store.subscribe((_model, change) => {
      if (change.type === 'reset') return;
      ui.set({ saveStatus: 'saving' });
      clearTimeout(pendingSave);
      pendingSave = setTimeout(save, SAVE_DELAY);
    });

    session = {
      id,
      store,
      ui,
      example,
      centerOnMount: center,
      loadManualExample: () => openExample(EXAMPLES[0].id, 'build'),
      flush() {
        if (pendingSave === null) return;
        clearTimeout(pendingSave);
        save();
      },
      dispose() {
        this.flush();
        unsubscribe();
      },
    };
    if (saveNow) save();
    else if (!example) library.setLastOpened(id);
    go(ROUTES.lab);
  }

  function openExample(exampleId, mode) {
    const example = findExample(exampleId);
    if (!example) return;
    startSession(example.build(), {
      example,
      mode,
      input: mode === 'simulate' ? example.suggestions[0] : '',
      center: true,
    });
  }

  function openProject(id) {
    try {
      const model = library.load(id);
      if (!model) {
        toast.error('Projeto não encontrado neste navegador.');
        go(ROUTES.home);
        return;
      }
      startSession(model, { id });
    } catch (error) {
      if (!(error instanceof AutomatonError)) throw error;
      toast.error(error.message);
      go(ROUTES.home);
    }
  }

  async function createProject() {
    const suggestedName = `Automato_${library.list().length + 1}`;
    let model = null;
    const { value } = await openDialog({
      title: 'Criar autômato',
      content: html`<div class="form-grid">
        <div class="field">
          <label for="new-name">Nome do projeto</label>
          <input id="new-name" name="name" class="text-input" value="${suggestedName}" maxlength="60" autocomplete="off" autofocus>
        </div>
        <fieldset class="type-choice">
          <legend>Tipo do modelo</legend>
          <label class="choice"><input type="radio" name="type" value="AFD" checked>
            <span><b>AFD</b> · Autômato Finito Determinístico</span></label>
          <label class="choice is-disabled"><input type="radio" name="type" value="AFND" disabled>
            <span><b>AFND</b> · Não Determinístico <em>— Estágio 2, em breve</em></span></label>
        </fieldset>
        <div class="field">
          <label for="new-alphabet">Alfabeto <span class="math">Σ</span> <small class="muted">(símbolos separados por vírgula)</small></label>
          <input id="new-alphabet" name="alphabet" class="text-input" value="0, 1" autocomplete="off" spellcheck="false">
          <p class="muted small">Cada símbolo tem um único caractere. Você pode alterar Σ depois.</p>
        </div>
      </div>`,
      actions: [
        { value: 'cancel', label: 'Cancelar', variant: 'ghost' },
        { value: 'create', label: 'Criar e abrir', variant: 'primary' },
      ],
      validate(data) {
        try {
          model = createAutomaton({
            name: data.get('name'),
            alphabet: parseAlphabet(data.get('alphabet')),
          });
          return null;
        } catch (error) {
          if (!(error instanceof AutomatonError)) throw error;
          return error.message;
        }
      },
    });
    if (value === 'create' && model) startSession(model, { saveNow: true });
  }

  async function importFile(file) {
    try {
      const model = parseProject(await file.text());
      startSession(model, { center: true, saveNow: true });
      toast.success(`Projeto “${model.name}” carregado.`);
    } catch (error) {
      if (!(error instanceof AutomatonError)) throw error;
      toast.error(error.message);
    }
  }

  async function deleteProject(id) {
    const project = library.list().find((item) => item.id === id);
    if (!project) return false;
    const { value } = await openDialog({
      title: 'Excluir projeto?',
      content: html`<p>“${project.name}” será removido deste navegador. Esta ação não pode ser desfeita — exporte o .json antes se quiser guardar uma cópia.</p>`,
      actions: [
        { value: 'cancel', label: 'Cancelar', variant: 'ghost' },
        { value: 'delete', label: 'Excluir', variant: 'danger' },
      ],
    });
    if (value !== 'delete') return false;
    if (session?.id === id) {
      session.dispose();
      session = null;
    }
    library.remove(id);
    toast.info(`Projeto “${project.name}” excluído.`);
    return true;
  }

  // ── routing ────────────────────────────────────────────────────────────────

  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function route() {
    unmount?.();
    unmount = null;
    const hash = location.hash || ROUTES.home;

    if (hash.startsWith(ROUTES.lab)) {
      if (!session) {
        const last = library.lastOpened();
        if (last) openProject(last);
        else go(ROUTES.home);
        return;
      }
      unmount = mountLab(root, { session, toast });
    } else if (hash.startsWith(ROUTES.learn)) {
      document.title = 'Área de Aprendizado · DeltaLab';
      unmount = mountLearn(root, { openExample });
    } else {
      document.title = 'DeltaLab — Laboratório Interativo de Autômatos Finitos';
      unmount = mountHome(root, {
        listProjects: () => library.list(),
        lastProjectId: () => library.lastOpened(),
        createProject,
        openProject,
        openExample,
        importFile,
        deleteProject,
      });
    }
    window.scrollTo(0, 0);
    root.querySelector('#main')?.focus({ preventScroll: true });
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', () => session?.flush());
  route();

  if (storageIsVolatile) {
    toast.error(
      'O armazenamento do navegador está indisponível: use “Exportar” para não perder seu trabalho.',
    );
  }
}

function parseAlphabet(text) {
  return String(text ?? '')
    .split(/[,\s]+/)
    .map((symbol) => symbol.trim())
    .filter(Boolean);
}
