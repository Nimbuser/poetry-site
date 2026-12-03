(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // Header shadow
  const header = $('[data-header]');
  const updateHeader = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // Mobile navigation
  const navToggle = $('[data-nav-toggle]');
  const nav = $('[data-nav]');
  const closeNav = () => {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '打开导航');
  };

  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeNav();
    });

    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target) && !navToggle.contains(event.target)) closeNav();
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeNav();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 760) closeNav();
    });
  }

  // Copy current link
  const copyButton = $('[data-copy-link]');
  if (copyButton) {
    const original = copyButton.textContent;
    copyButton.addEventListener('click', async () => {
      const copied = await copyText(window.location.href);
      copyButton.textContent = copied ? '已复制' : '复制失败';
      window.setTimeout(() => {
        copyButton.textContent = original;
      }, 1600);
    });
  }

  // Print
  $$('[data-print]').forEach((button) => {
    button.addEventListener('click', () => window.print());
  });

  // Vertical reading mode
  const poemText = $('[data-poem-text]');
  const verticalToggle = $('[data-vertical-toggle]');
  if (poemText && verticalToggle) {
    const storageKey = 'poetry-layout';
    const applyLayout = (vertical) => {
      poemText.classList.toggle('is-vertical', vertical);
      verticalToggle.setAttribute('aria-pressed', String(vertical));
      verticalToggle.textContent = vertical ? '横排阅读' : '竖排阅读';
    };

    let saved = null;
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch {
      // localStorage may be unavailable in private mode
    }
    applyLayout(saved === 'vertical');

    verticalToggle.addEventListener('click', () => {
      const vertical = !poemText.classList.contains('is-vertical');
      applyLayout(vertical);
      try {
        window.localStorage.setItem(storageKey, vertical ? 'vertical' : 'horizontal');
      } catch {
        // Ignore storage failures
      }
    });
  }

  // Works index: search, filter and sort
  const list = $('[data-poem-list]');
  if (list) {
    const rows = $$('[data-poem]', list);
    const search = $('[data-search]');
    const sortSelect = $('[data-sort]');
    const chips = $$('[data-collection]');
    const count = $('[data-count]');
    const empty = $('[data-empty]');
    const collator = createCollator();
    const params = new URLSearchParams(window.location.search);

    let query = params.get('q') || '';
    let activeCollection = params.get('collection') || 'all';
    let sortBy = ['title', 'date', 'collection'].includes(params.get('sort'))
      ? params.get('sort')
      : 'title';

    if (
      activeCollection !== 'all' &&
      !chips.some((chip) => chip.dataset.collection === activeCollection)
    ) {
      activeCollection = 'all';
    }

    if (search) search.value = query;
    if (sortSelect) sortSelect.value = sortBy;

    const apply = () => {
      const normalizedQuery = query.trim().toLowerCase();
      let visible = 0;

      for (const row of rows) {
        const matchesQuery =
          !normalizedQuery || (row.dataset.search || '').includes(normalizedQuery);
        const matchesCollection =
          activeCollection === 'all' || row.dataset.collection === activeCollection;
        const matches = matchesQuery && matchesCollection;
        row.hidden = !matches;
        if (matches) visible += 1;
      }

      const sorted = [...rows].sort((a, b) => {
        if (sortBy === 'date') {
          return (
            b.dataset.date.localeCompare(a.dataset.date) ||
            collator.compare(a.dataset.title, b.dataset.title)
          );
        }
        if (sortBy === 'collection') {
          return (
            Number(a.dataset.collectionOrder) - Number(b.dataset.collectionOrder) ||
            collator.compare(a.dataset.title, b.dataset.title)
          );
        }
        return collator.compare(a.dataset.title, b.dataset.title);
      });

      for (const row of sorted) list.append(row);

      if (count) count.textContent = `共 ${visible} 首`;
      if (empty) empty.hidden = visible !== 0;

      for (const chip of chips) {
        const active = chip.dataset.collection === activeCollection;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      }

      const next = new URLSearchParams();
      if (query.trim()) next.set('q', query.trim());
      if (activeCollection !== 'all') next.set('collection', activeCollection);
      if (sortBy !== 'title') next.set('sort', sortBy);
      const nextQuery = next.toString();
      window.history.replaceState(null, '', nextQuery ? `?${nextQuery}` : window.location.pathname);
    };

    if (search) {
      search.addEventListener('input', () => {
        query = search.value;
        apply();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        sortBy = sortSelect.value;
        apply();
      });
    }

    for (const chip of chips) {
      chip.addEventListener('click', () => {
        activeCollection = chip.dataset.collection || 'all';
        apply();
      });
    }

    apply();
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to the legacy approach
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    textarea.remove();
    return copied;
  }

  function createCollator() {
    try {
      return new Intl.Collator('zh-Hans-u-co-pinyin', {
        sensitivity: 'base',
        numeric: true,
      });
    } catch {
      try {
        return new Intl.Collator('zh', { sensitivity: 'base' });
      } catch {
        return { compare: (a, b) => String(a).localeCompare(String(b)) };
      }
    }
  }
})();
