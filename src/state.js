/**
 * Simple Global State Management
 * Optimized for legacy browsers (ES5/ES6 support via Vite Legacy Plugin)
 */
import { getAllSpells, getSpellDetails } from './services/dndApi';

// Initial State
const state = {
  language: 'es', // Default to Spanish as per user context
  allSpells: [],
  filteredSpells: [],
  selectedSpells: [], // The Grimoire/Deck
  searchTerm: '',
  selectedClasses: [],
  isLoading: false,
  isAdding: false,
  isSidebarOpen: true // Default open
};

// Observers
const listeners = [];

export const subscribe = (listener) => {
  listeners.push(listener);
};

export const getState = () => state;

const notify = () => {
  listeners.forEach(listener => listener(state));
};

export const toggleSidebar = () => {
  state.isSidebarOpen = !state.isSidebarOpen;
  notify();
};

// Actions
export const initApp = async () => {
  // Load saved deck
  const saved = localStorage.getItem('grimoire_spells');
  if (saved) {
    try {
      state.selectedSpells = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load saved spells", e);
    }
  }

  await loadSpells(state.language);
};

export const loadSpells = async (lang) => {
  state.isLoading = true;
  notify();

  try {
    state.language = lang;
    const spells = await getAllSpells(lang);
    state.allSpells = spells;

    // Refresh Deck if needed (simple version: just keep as is, or refetch details)
    // For legacy performance, let's just keep them unless they are missing data
    // But if we switch language, we might want to update titles. 
    // Let's implement a basic refresh similar to the React app.
    if (state.selectedSpells.length > 0) {
      const refreshedDeck = await Promise.all(state.selectedSpells.map(async (oldSpell) => {
        const freshRef = spells.find(s => s.index === oldSpell.index);
        if (freshRef) {
          return await getSpellDetails(freshRef.url || freshRef.index, lang, freshRef.originalData);
        }
        return oldSpell;
      }));
      state.selectedSpells = refreshedDeck;
      localStorage.setItem('grimoire_spells', JSON.stringify(state.selectedSpells));
    }

    filterSpells(); // Re-apply filters
  } catch (error) {
    console.error("Error loading spells:", error);
  } finally {
    state.isLoading = false;
    notify();
  }
};

export const setSearchTerm = (term) => {
  state.searchTerm = term;
  filterSpells();
  notify();
};

export const toggleClass = (className) => {
  const idx = state.selectedClasses.indexOf(className);
  if (idx === -1) {
    state.selectedClasses.push(className);
  } else {
    state.selectedClasses.splice(idx, 1);
  }
  filterSpells();
  notify();
};

const filterSpells = () => {
  let result = state.allSpells;

  // Filter by Term
  if (state.searchTerm.trim()) {
    const lower = state.searchTerm.toLowerCase();
    result = result.filter(s => {
      if (s.searchTerms) {
        return s.searchTerms.some(t => t.includes(lower));
      }
      return s.name.toLowerCase().includes(lower);
    });
  }

  // Filter by Class
  if (state.selectedClasses.length > 0) {
    result = result.filter(s => {
      if (!s.classes) return false;
      const spellClasses = s.classes.map(c => (c.name || c).toLowerCase());
      return state.selectedClasses.some(sel => spellClasses.includes(sel.toLowerCase()));
    });
  }

  state.filteredSpells = result;
};

export const addSpell = async (simpleSpell) => {
  if (state.selectedSpells.find(s => s.name === simpleSpell.name)) {
    alert("Spell already in Grimoire"); // Simple alert for legacy
    return;
  }

  state.isAdding = true;
  notify();

  try {
    const details = await getSpellDetails(simpleSpell.url || simpleSpell.index, state.language, simpleSpell.originalData);
    if (details) {
      state.selectedSpells.push(details);
      localStorage.setItem('grimoire_spells', JSON.stringify(state.selectedSpells));
    }
  } catch (e) {
    console.error("Add spell failed", e);
  } finally {
    state.isAdding = false;
    notify();
  }
};

export const removeSpell = (indexOrName) => {
  state.selectedSpells = state.selectedSpells.filter(s => (s.index || s.name) !== indexOrName);
  localStorage.setItem('grimoire_spells', JSON.stringify(state.selectedSpells));
  notify();
};
