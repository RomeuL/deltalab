import { createApp } from './app.js';
import { createMemoryStorage } from './persistence/storage.js';

function browserStorage() {
  try {
    const probe = 'deltalab:probe';
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return { storage: window.localStorage, storageIsVolatile: false };
  } catch (error) {
    console.warn('localStorage indisponível; os projetos ficarão só nesta aba.', error);
    return { storage: createMemoryStorage(), storageIsVolatile: true };
  }
}

createApp({
  root: document.getElementById('app'),
  toastRegion: document.getElementById('toasts'),
  ...browserStorage(),
});
