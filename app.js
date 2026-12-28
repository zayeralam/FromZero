(function () {
  'use strict';

  const PRIMARY_SOURCE = 'https://raw.githubusercontent.com/codecrafters-io/build-your-own-x/master/README.md';
  const FALLBACK_SOURCE = 'https://raw.githubusercontent.com/codecrafters-io/build-your-own-x/main/README.md';
  const PAGE_SIZE = 48;
  const $ = function (id) { return document.getElementById(id); };

  const state = {
    items: [],
    categories: [],
    query: '',
    category: 'all',
    language: 'all',
    sort: 'az',
    limit: PAGE_SIZE,
    loading: false,
    hasLoaded: false
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#39;'
      }[character];
    });
  }

  function setStatus(message, isError) {
    const status = $('status');
    status.className = isError ? 'status error' : 'status';
    status.textContent = message;
  }

  function getLanguages() {
    return Array.from(new Set(state.items.map(function (item) {
      return item.language;
    }).filter(function (language) {
      return language !== 'Not specified';
    }))).sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function getFilteredItems() {
    const query = state.query.toLocaleLowerCase();
    const filtered = state.items.filter(function (item) {
      const categoryMatches = state.category === 'all' || item.category === state.category;
      const languageMatches = state.language === 'all' || item.language === state.language;
      const queryMatches = !query || [item.title, item.category, item.language]
        .some(function (value) { return value.toLocaleLowerCase().includes(query); });
      return categoryMatches && languageMatches && queryMatches;
    });

    filtered.sort(function (a, b) {
      const result = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      return state.sort === 'za' ? -result : result;
    });
    return filtered;
  }

  function renderCategories() {
    const allButton = document.querySelector('[data-category="all"]');
    if (allButton) {
      allButton.classList.toggle('active', state.category === 'all');
      allButton.setAttribute('aria-pressed', String(state.category === 'all'));
    }

    $('category-list').innerHTML = state.categories.map(function (category) {
      const active = state.category === category.name;
      return '<button type="button" class="category-button' +
        (active ? ' active' : '') + '" data-category="' +
        escapeHtml(category.name) + '" aria-pressed="' + String(active) + '">' +
        escapeHtml(category.name) + '<span>' + category.items.length + '</span></button>';
    }).join('');

    document.querySelectorAll('[data-category]').forEach(function (button) {
      button.onclick = function () {
        state.category = button.dataset.category;
        state.limit = PAGE_SIZE;
        render();
      };
    });
  }

  function renderLanguages(languages) {
    const buttons = ['all'].concat(languages).map(function (language) {
      const active = state.language === language;
      const label = language === 'all' ? 'All languages' : language;
      return '<button type="button" class="lang-chip' + (active ? ' active' : '') +
        '" data-lang="' + escapeHtml(language) + '" aria-pressed="' +
        String(active) + '">' + escapeHtml(label) + '</button>';
    });
    $('language-filters').innerHTML = buttons.join('');

    document.querySelectorAll('[data-lang]').forEach(function (button) {
      button.onclick = function () {
        state.language = button.dataset.lang;
        state.limit = PAGE_SIZE;
        render();
      };
    });
  }

  function render() {
    const languages = getLanguages();
    const filtered = getFilteredItems();
    const visible = filtered.slice(0, state.limit);

    renderCategories();
    renderLanguages(languages);

    $('all-count').textContent = state.items.length.toLocaleString();
    $('project-count').textContent = state.items.length.toLocaleString();
    $('category-count').textContent = state.categories.length.toLocaleString();
    $('language-count').textContent = languages.length.toLocaleString();
    $('heading').textContent = state.category === 'all' ? 'All projects' : state.category;

    $('cards').innerHTML = visible.map(function (item) {
      return '<article class="tutorial-card"><div class="card-title">' +
        escapeHtml(item.title) + '</div><div class="card-bottom"><span class="language">' +
        escapeHtml(item.language) + '</span><a class="open-link" href="' +
        escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' +
        'Tutorial ↗</a></div></article>';
    }).join('');

    if (filtered.length === 0) {
      setStatus(state.items.length ? 'No matches. Try another search or filter.' : 'No tutorials are available.');
    } else {
      setStatus('Showing ' + visible.length.toLocaleString() + ' of ' +
        filtered.length.toLocaleString() + ' matching tutorials.');
    }

    $('load-more').hidden = state.limit >= filtered.length;
  }

  async function fetchSource(url) {
    const controller = new AbortController();
    const timeout = window.setTimeout(function () { controller.abort(); }, 12000);

    try {
      const response = await fetch(url, {
        cache: 'no-cache',
        signal: controller.signal,
        headers: { Accept: 'text/plain' }
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await response.text();
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function load() {
    if (state.loading) return;

    state.loading = true;
    $('refresh').disabled = true;
    setStatus(state.hasLoaded ? 'Refreshing the source index…' : 'Fetching the source index…');

    let lastError = null;
    try {
      for (const source of [PRIMARY_SOURCE, FALLBACK_SOURCE]) {
        try {
          const markdown = await fetchSource(source);
          const categories = FromZeroParser.parse(markdown);
          const items = categories.flatMap(function (category) {
            return category.items.map(function (item) {
              return Object.assign({}, item, { category: category.name });
            });
          });

          if (items.length === 0) throw new Error('The source contained no recognised tutorials.');

          state.categories = categories;
          state.items = items;
          state.category = 'all';
          state.language = 'all';
          state.query = '';
          state.limit = PAGE_SIZE;
          $('search').value = '';
          state.hasLoaded = true;
          render();
          return;
        } catch (error) {
          lastError = error;
        }
      }

      if (state.hasLoaded) {
        setStatus('Refresh failed. Showing the previously loaded tutorials; check your connection and retry.', true);
      } else {
        setStatus('The source index could not be loaded. Check your connection and retry.', true);
      }
      if (lastError) console.error('FromZero source loading failed:', lastError);
    } finally {
      state.loading = false;
      $('refresh').disabled = false;
    }
  }

  $('search').addEventListener('input', function (event) {
    state.query = event.target.value.trim();
    state.limit = PAGE_SIZE;
    render();
  });

  $('sort').addEventListener('change', function (event) {
    state.sort = event.target.value;
    render();
  });

  $('load-more').addEventListener('click', function () {
    state.limit += PAGE_SIZE;
    render();
  });

  $('refresh').addEventListener('click', load);

  document.addEventListener('keydown', function (event) {
    const target = event.target;
    const isTyping = target && (
      target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
    );

    if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      $('search').focus();
    }

    if (event.key === 'Escape' && target === $('search')) {
      $('search').value = '';
      state.query = '';
      state.limit = PAGE_SIZE;
      render();
    }
  });

  load();
})();
