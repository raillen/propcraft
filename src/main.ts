import './styles.css';
import { createStudioAgent } from './agent/commands';
import { createGeneratorRegistry } from './generators/registry';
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
const studioAgent = createStudioAgent(generatorRegistry);

// Expose the typed headless CommandRegistry for browser automation and agent inspection.
window.__PROPCRAFT_AGENT__ = studioAgent.registry;

const shell = mountStudioShell(appRoot, studioAgent);

window.addEventListener('beforeunload', () => {
  shell.dispose();
});
