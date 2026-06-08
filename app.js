/*
 * Pokédex App
 * Puxa os dados direto da PokéAPI e monta tudo na tela.
 * Tem busca, filtro por geração, modal de detalhes... basicamente uma Pokédex de verdade.
 */

const API_BASE = 'https://pokeapi.co/api/v2';
const BATCH_SIZE = 40;

// Faixas de ID pra cada geração (onde começa e termina)
const GEN_RANGES = {
  all: { start: 1, end: 649 },
  1: { start: 1, end: 151 },
  2: { start: 152, end: 251 },
  3: { start: 252, end: 386 },
  4: { start: 387, end: 493 },
  5: { start: 494, end: 649 },
};

// Cada tipo tem sua cor e gradiente — fica bonito nos badges
const TYPE_COLORS = {
  normal: { bg: '#a8a878', gradient: 'linear-gradient(135deg, #a8a878, #8a8a5c)' },
  fire: { bg: '#f08030', gradient: 'linear-gradient(135deg, #f08030, #dd6610)' },
  water: { bg: '#6890f0', gradient: 'linear-gradient(135deg, #6890f0, #4a70d0)' },
  grass: { bg: '#78c850', gradient: 'linear-gradient(135deg, #78c850, #5ca836)' },
  electric: { bg: '#f8d030', gradient: 'linear-gradient(135deg, #f8d030, #d4b020)' },
  ice: { bg: '#98d8d8', gradient: 'linear-gradient(135deg, #98d8d8, #72baba)' },
  fighting: { bg: '#c03028', gradient: 'linear-gradient(135deg, #c03028, #9c2020)' },
  poison: { bg: '#a040a0', gradient: 'linear-gradient(135deg, #a040a0, #803080)' },
  ground: { bg: '#e0c068', gradient: 'linear-gradient(135deg, #e0c068, #c0a048)' },
  flying: { bg: '#a890f0', gradient: 'linear-gradient(135deg, #a890f0, #8870d0)' },
  psychic: { bg: '#f85888', gradient: 'linear-gradient(135deg, #f85888, #d84068)' },
  bug: { bg: '#a8b820', gradient: 'linear-gradient(135deg, #a8b820, #889810)' },
  rock: { bg: '#b8a038', gradient: 'linear-gradient(135deg, #b8a038, #988028)' },
  ghost: { bg: '#705898', gradient: 'linear-gradient(135deg, #705898, #554070)' },
  dragon: { bg: '#7038f8', gradient: 'linear-gradient(135deg, #7038f8, #5828c8)' },
  dark: { bg: '#705848', gradient: 'linear-gradient(135deg, #705848, #504030)' },
  steel: { bg: '#b8b8d0', gradient: 'linear-gradient(135deg, #b8b8d0, #9898b0)' },
  fairy: { bg: '#ee99ac', gradient: 'linear-gradient(135deg, #ee99ac, #d07090)' },
};

// Cores das barrinhas de cada stat
const STAT_COLORS = {
  hp: '#ef4444',
  attack: '#f97316',
  defense: '#3b82f6',
  'special-attack': '#a855f7',
  'special-defense': '#22c55e',
  speed: '#eab308',
};

const STAT_LABELS = {
  hp: 'HP',
  attack: 'ATK',
  defense: 'DEF',
  'special-attack': 'SpA',
  'special-defense': 'SpD',
  speed: 'SPD',
};

// Controle do estado geral do app
let allPokemonData = [];
let displayedPokemon = [];
let currentOffset = 0;
let currentGen = 'all';
let searchTerm = '';
let currentModalId = null;
let isLoading = false;

// Referências dos elementos da página (pra não ficar buscando toda hora)
const grid = document.getElementById('pokemon-grid');
const loadingContainer = document.getElementById('loading-container');
const loadMoreContainer = document.getElementById('load-more-container');
const loadMoreBtn = document.getElementById('load-more-btn');
const noResults = document.getElementById('no-results');
const searchInput = document.getElementById('search-input');
const genFilter = document.getElementById('gen-filter');
const modalOverlay = document.getElementById('modal-overlay');
const modalContent = document.getElementById('modal-content');
const modalClose = document.getElementById('modal-close');
const modalPrev = document.getElementById('modal-prev');
const modalNext = document.getElementById('modal-next');

// Cache pra não ficar batendo na API repetidamente pro mesmo Pokémon
const pokemonCache = new Map();

// Funções que buscam dados na PokéAPI
async function fetchPokemon(id) {
  if (pokemonCache.has(id)) return pokemonCache.get(id);

  try {
    const res = await fetch(`${API_BASE}/pokemon/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const pokemon = parsePokemonData(data);
    pokemonCache.set(id, pokemon);
    return pokemon;
  } catch (err) {
    console.error(`Failed to fetch Pokémon #${id}:`, err);
    return null;
  }
}

async function fetchPokemonSpecies(id) {
  try {
    const res = await fetch(`${API_BASE}/pokemon-species/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function parsePokemonData(data) {
  return {
    id: data.id,
    name: data.name,
    types: data.types.map(t => t.type.name),
    stats: data.stats.map(s => ({
      name: s.stat.name,
      base: s.base_stat,
    })),
    abilities: data.abilities.map(a => ({
      name: a.ability.name,
      hidden: a.is_hidden,
    })),
    height: data.height,
    weight: data.weight,
    sprite: data.sprites.other?.['official-artwork']?.front_default
      || data.sprites.front_default,
    spriteAnimated: data.sprites.other?.showdown?.front_default || null,
    baseExperience: data.base_experience,
  };
}

// Montagem dos cards e renderização na tela
function createPokemonCard(pokemon) {
  const card = document.createElement('div');
  card.className = 'pokemon-card';
  card.setAttribute('data-id', pokemon.id);
  card.style.animationDelay = `${(currentAnimIndex++) * 30}ms`;

  const mainType = pokemon.types[0];
  const color = TYPE_COLORS[mainType]?.bg || '#888';

  card.innerHTML = `
    <span class="card-number">#${String(pokemon.id).padStart(3, '0')}</span>
    <div class="card-image">
      <img
        src="${pokemon.sprite}"
        alt="${pokemon.name}"
        loading="lazy"
        onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 96 96%22><text y=%2250%%22 x=%2250%%22 dominant-baseline=%22central%22 text-anchor=%22middle%22 font-size=%2240%22>?</text></svg>'"
      />
    </div>
    <p class="card-name">${pokemon.name}</p>
    <div class="card-types">
      ${pokemon.types.map(type => `
        <span class="type-badge" style="background: ${TYPE_COLORS[type]?.gradient || '#888'}">${type}</span>
      `).join('')}
    </div>
  `;

  // Brilho sutil no card baseado no tipo do Pokémon
  card.addEventListener('mouseenter', () => {
    card.style.boxShadow = `0 8px 40px ${color}22, 0 0 0 1px ${color}33`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.boxShadow = '';
  });

  card.addEventListener('click', () => openModal(pokemon.id));

  return card;
}

let currentAnimIndex = 0;

function renderPokemonBatch(pokemonList) {
  currentAnimIndex = 0;
  const fragment = document.createDocumentFragment();
  pokemonList.forEach(p => {
    if (p) fragment.appendChild(createPokemonCard(p));
  });
  grid.appendChild(fragment);
}

function clearGrid() {
  grid.innerHTML = '';
}

// Carregamento em lotes — puxa X Pokémon por vez pra não travar
async function loadBatch() {
  if (isLoading) return;
  isLoading = true;

  const range = GEN_RANGES[currentGen];
  const start = range.start + currentOffset;
  const end = Math.min(start + BATCH_SIZE - 1, range.end);

  if (start > range.end) {
    isLoading = false;
    loadMoreContainer.style.display = 'none';
    return;
  }

  loadMoreBtn.classList.add('loading-btn');
  loadMoreBtn.querySelector('span').textContent = 'Carregando...';

  const ids = [];
  for (let i = start; i <= end; i++) ids.push(i);

  const results = await Promise.all(ids.map(id => fetchPokemon(id)));
  const valid = results.filter(Boolean);

  allPokemonData.push(...valid);
  currentOffset += BATCH_SIZE;

  applyFilters();

  isLoading = false;
  loadMoreBtn.classList.remove('loading-btn');
  loadMoreBtn.querySelector('span').textContent = 'Carregar mais Pokémon';

  // Mostra o botão se ainda tem Pokémon pra carregar
  if (range.start + currentOffset <= range.end) {
    loadMoreContainer.style.display = 'flex';
  } else {
    loadMoreContainer.style.display = 'none';
  }
}

async function initialLoad() {
  loadingContainer.style.display = 'flex';
  loadMoreContainer.style.display = 'none';
  noResults.style.display = 'none';

  await loadBatch();

  loadingContainer.style.display = 'none';
}

// Cache da lista completa de Pokémon (nome + id) pra busca global
let allPokemonNamesList = null;
let isSearching = false;

// Busca a lista completa de nomes de Pokémon na API (só uma vez, depois fica em cache)
async function fetchAllPokemonNames() {
  if (allPokemonNamesList) return allPokemonNamesList;

  try {
    const range = GEN_RANGES[currentGen];
    const limit = range.end - range.start + 1;
    const res = await fetch(`${API_BASE}/pokemon?limit=${limit}&offset=${range.start - 1}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allPokemonNamesList = data.results.map((p, i) => ({
      name: p.name,
      id: range.start + i,
      url: p.url,
    }));
    return allPokemonNamesList;
  } catch (err) {
    console.error('Failed to fetch Pokémon names list:', err);
    return [];
  }
}

// Filtragem — aplica a busca por nome/número, buscando na API se necessário
function applyFilters() {
  let filtered = [...allPokemonData];

  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(term) ||
      String(p.id).padStart(3, '0').includes(term) ||
      String(p.id) === term
    );
  }

  displayedPokemon = filtered;
  clearGrid();

  if (filtered.length === 0 && (searchTerm || allPokemonData.length > 0)) {
    noResults.style.display = 'flex';
  } else {
    noResults.style.display = 'none';
  }

  renderPokemonBatch(filtered);
}

// Busca global — procura em TODOS os Pokémon, não só nos já carregados
async function searchAllPokemon(term) {
  if (!term || isSearching) return;

  isSearching = true;
  const range = GEN_RANGES[currentGen];
  const lowerTerm = term.toLowerCase();

  // Mostra loading se não tiver resultados locais
  if (displayedPokemon.length === 0) {
    loadingContainer.style.display = 'flex';
    noResults.style.display = 'none';
  }

  try {
    const namesList = await fetchAllPokemonNames();

    // Filtra os nomes que batem com a busca
    const matches = namesList.filter(p =>
      p.name.toLowerCase().includes(lowerTerm) ||
      String(p.id).padStart(3, '0').includes(lowerTerm) ||
      String(p.id) === lowerTerm
    );

    // Se o termo de busca mudou enquanto carregava, aborta
    if (searchTerm !== term) {
      isSearching = false;
      return;
    }

    if (matches.length === 0) {
      clearGrid();
      noResults.style.display = 'flex';
      loadingContainer.style.display = 'none';
      isSearching = false;
      return;
    }

    // Limita a 40 resultados pra não travar
    const toFetch = matches.slice(0, 40);

    // Busca os dados completos dos Pokémon encontrados
    const results = await Promise.all(toFetch.map(p => fetchPokemon(p.id)));
    const valid = results.filter(Boolean);

    // Se o termo de busca mudou enquanto carregava, aborta
    if (searchTerm !== term) {
      isSearching = false;
      return;
    }

    displayedPokemon = valid;
    clearGrid();
    loadingContainer.style.display = 'none';

    if (valid.length === 0) {
      noResults.style.display = 'flex';
    } else {
      noResults.style.display = 'none';
      renderPokemonBatch(valid);
    }
  } catch (err) {
    console.error('Search failed:', err);
    loadingContainer.style.display = 'none';
  }

  isSearching = false;
}

// Modal de detalhes — mostra tudo sobre o Pokémon clicado
async function openModal(id) {
  currentModalId = id;
  modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Mostra a pokébola girando enquanto carrega os dados
  modalContent.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;padding:80px 0;">
      <div class="pokeball-spinner">
        <div class="spinner-top"></div>
        <div class="spinner-center"></div>
        <div class="spinner-bottom"></div>
      </div>
    </div>
  `;

  const pokemon = await fetchPokemon(id);
  if (!pokemon) {
    closeModal();
    return;
  }

  // Tenta pegar a descrição do Pokémon (aquele textinho da Pokédex)
  const species = await fetchPokemonSpecies(id);
  let description = '';
  if (species) {
    const entry = species.flavor_text_entries?.find(e => e.language.name === 'en');
    if (entry) {
      description = entry.flavor_text.replace(/[\f\n\r]/g, ' ');
    }
  }

  const mainType = pokemon.types[0];
  const typeColor = TYPE_COLORS[mainType]?.bg || '#888';
  const totalStats = pokemon.stats.reduce((sum, s) => sum + s.base, 0);

  modalContent.innerHTML = `
    <div class="modal-header" style="background: linear-gradient(180deg, ${typeColor}33 0%, transparent 100%);">
      <p class="modal-pokemon-id">#${String(pokemon.id).padStart(3, '0')}</p>
      <h2 class="modal-pokemon-name">${pokemon.name}</h2>
      <div class="modal-types">
        ${pokemon.types.map(t => `
          <span class="type-badge" style="background: ${TYPE_COLORS[t]?.gradient || '#888'}">${t}</span>
        `).join('')}
      </div>
      <img
        class="modal-pokemon-image"
        src="${pokemon.sprite}"
        alt="${pokemon.name}"
      />
    </div>

    <div class="modal-body">
      ${description ? `
        <div class="modal-section">
          <p style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.6; font-style: italic;">"${description}"</p>
        </div>
      ` : ''}

      <div class="modal-section">
        <h3 class="modal-section-title">Informações</h3>
        <div class="info-grid">
          <div class="info-item">
            <p class="info-label">Altura</p>
            <p class="info-value">${(pokemon.height / 10).toFixed(1)} m</p>
          </div>
          <div class="info-item">
            <p class="info-label">Peso</p>
            <p class="info-value">${(pokemon.weight / 10).toFixed(1)} kg</p>
          </div>
          <div class="info-item">
            <p class="info-label">Exp. Base</p>
            <p class="info-value">${pokemon.baseExperience || '—'}</p>
          </div>
          <div class="info-item">
            <p class="info-label">Total Stats</p>
            <p class="info-value">${totalStats}</p>
          </div>
        </div>
      </div>

      <div class="modal-section">
        <h3 class="modal-section-title">Estatísticas Base</h3>
        <div class="stats-container" id="stats-container">
          ${pokemon.stats.map(stat => {
    const pct = Math.min((stat.base / 255) * 100, 100);
    const color = STAT_COLORS[stat.name] || '#888';
    return `
              <div class="stat-row">
                <span class="stat-name">${STAT_LABELS[stat.name] || stat.name}</span>
                <div class="stat-bar-bg">
                  <div class="stat-bar" data-width="${pct}" style="background: ${color};"></div>
                </div>
                <span class="stat-value">${stat.base}</span>
              </div>
            `;
  }).join('')}
        </div>
      </div>

      <div class="modal-section">
        <h3 class="modal-section-title">Habilidades</h3>
        <div class="abilities-list">
          ${pokemon.abilities.map(a => `
            <span class="ability-tag ${a.hidden ? 'hidden-ability' : ''}" title="${a.hidden ? 'Habilidade oculta' : ''}">
              ${a.name.replace('-', ' ')}${a.hidden ? ' ✦' : ''}
            </span>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  // Anima as barrinhas de stat depois que o modal renderiza
  requestAnimationFrame(() => {
    setTimeout(() => {
      document.querySelectorAll('.stat-bar').forEach(bar => {
        bar.style.width = bar.dataset.width + '%';
      });
    }, 50);
  });

  // Atualiza as setas de navegação
  updateNavButtons();
}

function closeModal() {
  modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
  currentModalId = null;
}

function updateNavButtons() {
  const range = GEN_RANGES[currentGen];
  modalPrev.style.display = currentModalId > range.start ? '' : 'none';
  modalNext.style.display = currentModalId < range.end ? '' : 'none';
}

function navigateModal(direction) {
  if (currentModalId === null) return;
  const range = GEN_RANGES[currentGen];
  const newId = currentModalId + direction;
  if (newId >= range.start && newId <= range.end) {
    openModal(newId);
  }
}

// Eventos — busca, filtros, modal, teclado e clique no logo

// Busca com debounce de 400ms (espera o cara parar de digitar)
let searchTimeout;
searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(async () => {
    searchTerm = e.target.value.trim();

    if (!searchTerm) {
      // Quando limpa a busca, volta a mostrar os Pokémon carregados normalmente
      applyFilters();
      const range = GEN_RANGES[currentGen];
      if (range.start + currentOffset <= range.end) {
        loadMoreContainer.style.display = 'flex';
      }
      return;
    }

    // Esconde o botão de carregar mais durante a busca
    loadMoreContainer.style.display = 'none';

    // Primeiro filtra localmente (resultado instantâneo)
    applyFilters();

    // Depois busca globalmente na API (pega os que não foram carregados)
    await searchAllPokemon(searchTerm);
  }, 400);
});

// Troca de geração — reseta tudo e carrega os Pokémon daquela gen
genFilter.addEventListener('click', async (e) => {
  const btn = e.target.closest('.gen-btn');
  if (!btn || btn.classList.contains('active')) return;

  genFilter.querySelectorAll('.gen-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  currentGen = btn.dataset.gen;
  currentOffset = 0;
  allPokemonData = [];
  allPokemonNamesList = null; // Reseta cache de nomes ao trocar de geração
  searchTerm = '';
  searchInput.value = '';
  clearGrid();

  await initialLoad();
});

// Botão de carregar mais
loadMoreBtn.addEventListener('click', loadBatch);

// Fechar modal clicando no X ou fora dele
modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

modalPrev.addEventListener('click', () => navigateModal(-1));
modalNext.addEventListener('click', () => navigateModal(1));

// Atalhos de teclado: Esc fecha, setas navegam entre Pokémon
document.addEventListener('keydown', (e) => {
  if (!modalOverlay.classList.contains('active')) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowLeft') navigateModal(-1);
  if (e.key === 'ArrowRight') navigateModal(1);
});

// função de clicar no logo e subir pro topo
document.getElementById('logo').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

//Carrega os primeiros Pokémon quando a página abre
initialLoad();
