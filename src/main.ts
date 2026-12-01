import './styles.css';
import { createStudioAgent } from './agent/commands';
import { createGeneratorRegistry } from './generators/registry';
import { TABLE_GENERATOR_ID } from './model/families/furniture/table';
import {
  loadSavedPresetsFromStorage,
  persistSavedPresetsToStorage,
} from './ui/studio/saved-preset-storage';
import { mountStudioShell } from './ui/studio/studio-shell';

declare global {
  interface Window {
    __PROPCRAFT_AGENT__?: ReturnType<typeof createStudioAgent>['registry'];
  }
}

const appRoot = document.getElementById('app');
if (!appRoot) {
  throw new Error('Root mount element #app not found.');
}

const generatorRegistry = createGeneratorRegistry();
const initialSavedPresets = loadSavedPresetsFromStorage();
const studioAgent = createStudioAgent(generatorRegistry, TABLE_GENERATOR_ID, initialSavedPresets);

let lastSavedSignature = JSON.stringify(initialSavedPresets);
const unsubscribeStorage = studioAgent.subscribe((snapshot) => {
  const nextSignature = JSON.stringify(snapshot.savedPresets);
  if (nextSignature !== lastSavedSignature) {
    lastSavedSignature = nextSignature;
    persistSavedPresetsToStorage(snapshot.savedPresets);
  }
});

// Expose the typed headless CommandRegistry for browser automation and agent inspection.
window.__PROPCRAFT_AGENT__ = studioAgent.registry;

const shell = mountStudioShell(appRoot, studioAgent);

window.addEventListener('beforeunload', () => {
  unsubscribeStorage();
  shell.dispose();
});
