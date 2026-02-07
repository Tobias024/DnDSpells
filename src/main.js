/**
 * Main Entry Point for Legacy App
 */
import './index.css';
import { initApp, subscribe, getState, toggleClass } from './state.js';
import { setupEventListeners, renderApp } from './ui.js';

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();

  // Subscribe UI to state changes
  subscribe((state) => {
    renderApp(state);
  });

  // Initial Render
  renderApp(getState());

  // Load Data
  await initApp();
});
