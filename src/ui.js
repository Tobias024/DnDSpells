/**
 * UI Rendering Logic for Legacy DnD Spell Cards
 */
import { addSpell, removeSpell, toggleClass, setSearchTerm, toggleSidebar } from './state.js';

// DOM Elements
const appTitle = document.getElementById('app-title');
const appSubtitle = document.getElementById('app-subtitle');
const searchInput = document.getElementById('search-input');
const classFilterContainer = document.getElementById('class-filter-container');
const spellListContainer = document.getElementById('spell-list-container');
const deckContainer = document.getElementById('deck-container');
const leftPanel = document.querySelector('.left-panel');

// Event Listeners Setup
export const setupEventListeners = () => {
  searchInput.addEventListener('input', (e) => {
    setSearchTerm(e.target.value);
  });

  // Inject Toggle Button
  let toggleBtn = document.getElementById('sidebar-toggle');
  if (!toggleBtn) {
    toggleBtn = document.createElement('button');
    toggleBtn.id = 'sidebar-toggle';
    toggleBtn.className = 'sidebar-toggle-btn';
    const contentGrid = document.querySelector('.content-grid');
    contentGrid.parentNode.insertBefore(toggleBtn, contentGrid);
    toggleBtn.addEventListener('click', toggleSidebar);
  }
};

// Render Functions
export const renderApp = (state) => {
  const contentGrid = document.querySelector('.content-grid');
  const toggleBtn = document.getElementById('sidebar-toggle');

  if (state.isSidebarOpen) {
    contentGrid.classList.remove('sidebar-closed');
    toggleBtn.textContent = '◀ Hide Spells';
    leftPanel.style.display = 'block';
  } else {
    contentGrid.classList.add('sidebar-closed');
    toggleBtn.textContent = '☰ Show Spells';
    leftPanel.style.display = 'none';
  }

  renderFilters(state);
  renderSpellList(state);
  renderDeck(state);
};

const renderFilters = (state) => {
  if (!state.isSidebarOpen) return;

  // Classes list
  const classes = [
    "Bard", "Cleric", "Druid", "Paladin", "Ranger",
    "Sorcerer", "Warlock", "Wizard"
  ];

  // Clear container is expensive, maybe simple diffing?
  // For legacy, innerHTML is often faster than granular DOM updates if list is small
  const html = classes.map(cls => {
    const isActive = state.selectedClasses.includes(cls);
    return `<button class="class-btn ${isActive ? 'active' : ''}" data-class="${cls}">${cls}</button>`;
  }).join('');

  if (classFilterContainer.innerHTML !== html) {
    classFilterContainer.innerHTML = html;
    // Re-attach listeners because we nuked DOM
    classFilterContainer.querySelectorAll('.class-btn').forEach(btn => {
      btn.addEventListener('click', () => toggleClass(btn.dataset.class));
    });
  }
};

const renderSpellList = (state) => {
  if (!state.isSidebarOpen) return;

  if (state.isLoading) {
    spellListContainer.innerHTML = '<div class="loading">Loading...</div>';
    return;
  }

  const spells = state.filteredSpells.slice(0, 50); // Limit 50

  if (spells.length === 0) {
    spellListContainer.innerHTML = '<div class="list-message">No results found</div>';
    return;
  }

  const html = `
        <h2>Results (${state.filteredSpells.length})</h2>
        <div class="spell-list">
            ${spells.map(spell => `
                <div class="spell-list-item">
                    <span class="spell-name">${spell.name}</span>
                    <button class="add-btn" data-index="${spell.index}" ${state.isAdding ? 'disabled' : ''}>
                        ${state.isAdding ? '...' : 'Add'}
                    </button>
                </div>
            `).join('')}
            ${state.filteredSpells.length > 50 ? '<div class="list-message">... more results</div>' : ''}
        </div>
    `;

  spellListContainer.innerHTML = html;

  // Attach listeners
  spellListContainer.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      // Find spell object
      const spellIndex = btn.dataset.index;
      const spell = state.filteredSpells.find(s => s.index === spellIndex);
      if (spell) addSpell(spell);
    });
  });
};

const renderDeck = (state) => {
  const cards = state.selectedSpells;

  if (cards.length === 0) {
    deckContainer.innerHTML = `
            <div class="deck-header">
                <h2>Grimoire (0)</h2>
            </div>
            <div class="empty-deck"><p>Your grimoire is empty</p></div>
        `;
    return;
  }

  const html = `
        <div class="deck-header">
            <h2>Grimoire (${cards.length})</h2>
        </div>
        <div class="cards-grid">
            ${cards.map((spell, idx) => `
                <div class="card-wrapper">
                    <div class="card">
                         <div class="card-header">
                            <h3 class="card-title">${spell.name}</h3>
                            <span class="card-level">${spell.level === 0 ? 'Cantrip' : 'Level ' + spell.level} - ${spell.school.name}</span>
                         </div>
                         <div class="card-meta">
                            <span><strong>Time:</strong> ${spell.casting_time}</span>
                            <span><strong>Range:</strong> ${spell.range}</span>
                            <span><strong>Comp:</strong> ${spell.components}</span>
                            <span><strong>Dur:</strong> ${spell.duration}</span>
                         </div>
                         <div class="card-body">
                            ${spell.desc.map(p => `<p>${p}</p>`).join('')}
                            ${spell.higher_level ? spell.higher_level.map(h => `<p><strong>At Higher Levels:</strong> ${h}</p>`).join('') : ''}
                         </div>
                         <button class="remove-btn" data-id="${spell.index || spell.name}">×</button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;

  deckContainer.innerHTML = html;

  // Attach listeners
  deckContainer.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => removeSpell(btn.dataset.id));
  });
};
