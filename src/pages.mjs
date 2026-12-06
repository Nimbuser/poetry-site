import {
  breadcrumb,
  canonical,
  escapeAttr,
  escapeHtml,
  jsonForScript,
  pageShell,
  poemRow,
  structuredDataPoem,
  structuredDataWebsite,
  tagList,
  truncate,
  withBase,
} from './html.mjs';

function skyStyles(site) {
  return `<link rel="stylesheet" href="${withBase(site, '/assets/sky.css')}">`;
}

function renderOverview(site, collections, isHome) {
  const content = `
<section class="sky-overview container" aria-labelledby="overview-title">
  <header class="sky-intro">
    <h1 id="overview-title">${escapeHtml(isHome ? site.title : '诗集总览')}</h1>
    <p>${escapeHtml(site.tagline)}</p>
  </header>
  <div class="sky-shelf">
    ${collections.map((collection) => `
      <a class="sky-volume" data-sky-link href="${withBase(site, `/collections/${collection.slug}/`)}" data-volume="${escapeAttr(collection.slug)}" style="--volume-color:${escapeAttr(collection.accent)}">
        <div class="sky-volume-art" aria-hidden="true"><span></span></div>
        <div class="sky-volume-copy">
          <p class="volume-number">${escapeHtml(collection.volume)}　·　${collection.count} 首</p>
          <h2>${escapeHtml(collection.title)}</h2>
          ${collection.subtitle ? `<p>${escapeHtml(collection.subtitle)}</p>` : ''}
        </div>
        <span class="sky-volume-action">进入星空</span>
      </a>`).join('')}
    ${collections.length ? '' : '<p>还没有诗集。</p>'}
  </div>
</section>`;

  return pageShell({
    site,
    title: isHome ? site.title : '诗集总览',
    description: site.description,
    path: isHome ? '/' : '/collections/',
    activeNav: 'collections',
    bodyClass: 'sky-page sky-overview-page',
    content,
    // Keep the canvas interactive as soon as it appears after the overview.
    extraHead: `${skyStyles(site)}<style>@view-transition { navigation: none; }</style>`,
    structuredData: isHome ? structuredDataWebsite(site) : {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${site.title} · 诗集总览`,
      url: canonical(site, '/collections/'),
      hasPart: collections.map((collection) => ({
        '@type': 'CollectionPage',
        name: collection.title,
        url: canonical(site, `/collections/${collection.slug}/`),
      })),
    },
  });
}

export function renderHome({ site, collections }) {
  return renderOverview(site, collections, true);
}

export function renderCollections({ site, collections }) {
  return renderOverview(site, collections, false);
}

export function renderCollection({ site, collection, collections }) {
  const lead = collection.hasLeadPoem === false ? null : collection.poems[0];
  const stars = collection.poems.map((poem) => ({
    id: poem.slug,
    title: poem.title,
    url: withBase(site, poem.canonicalPath),
    preview: String(poem.summary ?? '').trim()
      ? truncate(poem.summary, 120)
      : poem.previewLines.slice(0, 120),
    summary: Boolean(String(poem.summary ?? '').trim()),
    lead: poem === lead,
  }));
  const siblings = collections.filter((item) => item !== collection);
  const content = `
<section class="sky-collection container" aria-labelledby="collection-title">
  <header class="sky-collection-heading">
    <div>
      <a class="sky-back" data-sky-link href="${withBase(site, '/collections/')}">诗集总览</a>
      <h1 id="collection-title">${escapeHtml(collection.title)}</h1>
      <p>${escapeHtml(collection.subtitle)}</p>
    </div>
    <div class="sky-collection-meta">
      <span>${collection.count} 首</span>
      ${siblings.length ? `<nav aria-label="切换诗集">${siblings.map((item) => `<a data-sky-link href="${withBase(site, `/collections/${item.slug}/`)}">${escapeHtml(item.title)}</a>`).join('')}</nav>` : ''}
    </div>
  </header>
  ${stars.length ? `
  <div class="sky-view" data-sky data-collection-id="${escapeAttr(collection.slug)}" style="--volume-color:${escapeAttr(collection.accent)}" hidden>
    <div class="sky-scene">
      <canvas data-sky-canvas aria-hidden="true"></canvas>
      <button class="sky-pin" type="button" data-sky-pin hidden></button>
      <div class="sky-controls">
        <button type="button" data-sky-reset>重置视角</button>
      </div>
      <p class="sky-help">拖动旋转<span class="sky-desktop-only"> · 滚动缩放</span><span class="sky-touch-only"> · 捏合缩放</span> · 点星阅读</p>
    </div>
    <div class="sky-preview-wrap">
      <article class="sky-preview" data-sky-preview hidden aria-labelledby="sky-poem-title">
        <button class="sky-preview-close" type="button" data-sky-close aria-label="关闭诗词预览">×</button>
        <p class="sky-preview-label" data-sky-label></p>
        <h2 id="sky-poem-title" data-sky-title></h2>
        <p class="sky-excerpt" data-sky-excerpt></p>
        <a class="sky-read" data-sky-read>阅读全诗</a>
      </article>
      <p class="sr-only" role="status" data-sky-status></p>
    </div>
    <script type="application/json" data-sky-data>${jsonForScript(stars)}</script>
  </div>` : ''}
  <details class="sky-directory" open>
    <summary>作品目录</summary>
    ${collection.poems.length ? `<ol class="poem-list">
      ${collection.poems.map((poem) => poemRow(site, poem, { showCollection: false })).join('\n      ')}
    </ol>` : '<p>这本诗集还没有作品。</p>'}
  </details>
</section>`;

  return pageShell({
    site,
    title: collection.title,
    description: collection.description || collection.subtitle,
    path: `/collections/${collection.slug}/`,
    activeNav: 'collections',
    bodyClass: 'sky-page sky-field-page',
    content,
    extraHead: `${skyStyles(site)}<script src="${withBase(site, '/assets/sky.js')}" type="module"></script>`,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: collection.title,
      description: collection.description,
      url: canonical(site, `/collections/${collection.slug}/`),
      hasPart: collection.poems.map((poem) => ({
        '@type': 'CreativeWork',
        name: poem.title,
        url: canonical(site, poem.canonicalPath),
      })),
    },
  });
}

export function renderPoemsIndex({ site, poems, collections }) {
  const content = `
<header class="page-header container">
  <p class="eyebrow">INDEX</p>
  <h1>作品索引</h1>
  <p class="lead">按标题、诗句或标签搜索。默认按标题的拼音顺序排列，也可以切换成按时间或按诗集浏览。</p>
</header>

<section class="section section-flush">
  <div class="container">
    <div class="index-controls">
      <label class="search-field">
        <span class="sr-only">搜索作品</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"></circle><path d="m16 16 4 4"></path></svg>
        <input type="search" placeholder="搜索标题、诗句或标签…" data-search autocomplete="off">
      </label>
      <label class="select-field">
        <span>排序</span>
        <select data-sort>
          <option value="title">按标题</option>
          <option value="date">按时间</option>
          <option value="collection">按诗集</option>
        </select>
      </label>
    </div>

    <div class="filter-chips" role="group" aria-label="按诗集筛选">
      <button class="chip is-active" type="button" data-collection="all" aria-pressed="true">全部 <span>${poems.length}</span></button>
      ${collections
        .map(
          (collection) =>
            `<button class="chip" type="button" data-collection="${escapeAttr(collection.slug)}" aria-pressed="false">${escapeHtml(collection.title)} <span>${collection.count}</span></button>`,
        )
        .join('\n      ')}
    </div>

    <p class="result-count" aria-live="polite" data-count>共 ${poems.length} 首</p>

    <ol class="poem-list index-list" data-poem-list>
      ${poems.map((poem) => poemRow(site, poem, { indexLabel: 'dot' })).join('\n      ')}
    </ol>
    <p class="empty-state" data-empty hidden>没有找到匹配的作品。</p>
    <noscript><p class="notice">搜索和排序需要启用 JavaScript；上面已经列出全部作品。</p></noscript>
  </div>
</section>`;

  return pageShell({
    site,
    title: '作品索引',
    description: '按标题、诗句或标签查找作品。',
    path: '/poems/',
    activeNav: 'poems',
    content,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${site.title} · 作品索引`,
      url: canonical(site, '/poems/'),
      hasPart: poems.slice(0, 50).map((poem) => ({
        '@type': 'CreativeWork',
        name: poem.title,
        url: canonical(site, poem.canonicalPath),
      })),
    },
  });
}

export function renderPoem({ site, poem }) {
  const stanzas = poem.stanzas
    .map((stanza) => `<p class="stanza">${escapeHtml(stanza)}</p>`)
    .join('\n      ');
  const notes = poem.sections
    .map(
      (section) => `<section class="poem-note">
        <h2>${escapeHtml(section.title)}</h2>
        ${section.paragraphs
          .map((paragraph) => `<p>${escapeHtml(paragraph).replaceAll('\n', '<br>')}</p>`)
          .join('\n        ')}
      </section>`,
    )
    .join('\n      ');

  const pagination = poem.prev || poem.next
    ? `<nav class="poem-pagination container" aria-label="同集作品">
  ${
    poem.prev
      ? `<a class="pagination-card" href="${withBase(site, poem.prev.canonicalPath)}">
    <span>上一首</span>
    <strong>${escapeHtml(poem.prev.title)}</strong>
  </a>`
      : ''
  }
  ${
    poem.next
      ? `<a class="pagination-card pagination-card-next" href="${withBase(site, poem.next.canonicalPath)}">
    <span>下一首</span>
    <strong>${escapeHtml(poem.next.title)}</strong>
  </a>`
      : ''
  }
</nav>`
    : '';

  const content = `
${breadcrumb([
  { label: '首页', href: withBase(site, '/') },
  { label: '诗集', href: withBase(site, '/collections/') },
  { label: poem.collection.title, href: withBase(site, `/collections/${poem.collection.slug}/`) },
  { label: poem.title },
])}

<article class="poem-page container">
  <header class="poem-header">
    <p class="eyebrow">${escapeHtml(poem.collection.volume)} · ${escapeHtml(poem.collection.title)}</p>
    <h1 class="poem-transition-title">${escapeHtml(poem.title)}</h1>
    ${poem.dedication ? `<p class="poem-dedication">${escapeHtml(poem.dedication)}</p>` : ''}
    <div class="poem-meta">
      ${poem.date
        ? `<time datetime="${escapeAttr(poem.date)}">${escapeHtml(poem.dateLabel)}</time>`
        : '<span>未系年</span>'}
      ${poem.location ? `<span>${escapeHtml(poem.location)}</span>` : ''}
      <span>${poem.charCount} 字</span>
    </div>
  </header>

  <div class="poem-toolbar">
    <button type="button" data-vertical-toggle aria-pressed="false">竖排阅读</button>
    <button type="button" data-copy-link>复制链接</button>
    <button type="button" data-print>打印</button>
  </div>

  <div class="poem-text${poem.align === 'left' ? ' align-left' : ''}" data-poem-text>
      ${stanzas}
  </div>

  ${tagList(site, poem.tags)}

  ${notes ? `<div class="poem-notes">
      ${notes}
  </div>` : ''}

  <div class="poem-end" aria-hidden="true">
    <span class="seal">${escapeHtml(site.seal || site.title.slice(0, 1))}</span>
  </div>
</article>

${pagination}

<p class="back-collection container">
  <a class="text-link" href="${withBase(site, `/collections/${poem.collection.slug}/`)}">返回《${escapeHtml(poem.collection.title)}》星空</a>
</p>`;

  return pageShell({
    site,
    title: poem.title,
    description: poem.excerpt,
    path: poem.canonicalPath,
    activeNav: 'collections',
    bodyClass: 'sky-reading-page',
    content,
    structuredData: structuredDataPoem(site, poem),
    ogType: 'article',
    extraHead: `${skyStyles(site)}<script src="${withBase(site, '/assets/sky.js')}" type="module"></script>${poem.date
      ? `<meta property="article:published_time" content="${escapeAttr(poem.date)}">`
      : ''}`,
  });
}

export function renderAbout({ site }) {
  const bio = site.bio.length
    ? site.bio.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n      ')
    : `<p>${escapeHtml(site.description)}</p>`;

  const links = site.links.length
    ? `<div class="about-links">
      ${site.links
        .map(
          (link) =>
            `<a class="button button-ghost" href="${escapeAttr(link.url)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)}</a>`,
        )
        .join('\n      ')}
      ${site.email ? `<a class="button button-ghost" href="mailto:${escapeAttr(site.email)}">写信</a>` : ''}
    </div>`
    : site.email
      ? `<div class="about-links"><a class="button button-ghost" href="mailto:${escapeAttr(site.email)}">写信</a></div>`
      : '';

  const content = `
<header class="page-header container">
  <p class="eyebrow">ABOUT</p>
  <h1>关于</h1>
</header>

<section class="about container">
  <div class="about-art" aria-hidden="true">
    <div class="about-seal">${escapeHtml(site.seal || site.title.slice(0, 1))}</div>
    <p>${escapeHtml(site.tagline)}</p>
  </div>
  <div class="about-bio">
    ${bio}
    ${links}
  </div>
</section>`;

  return pageShell({
    site,
    title: '关于',
    description: site.bio[0] || site.description,
    path: '/about/',
    activeNav: 'about',
    content,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: site.author,
      description: site.bio.join(' '),
      url: canonical(site, '/about/'),
    },
  });
}

export function render404({ site }) {
  const content = `
<section class="not-found container">
  <p class="eyebrow">404</p>
  <h1>这一页，尚未落笔。</h1>
  <p class="lead">你访问的页面不存在，或者已经被移到别处。</p>
  <div class="hero-actions">
    <a class="button button-primary" href="${withBase(site, '/')}">回到首页</a>
    <a class="button button-ghost" href="${withBase(site, '/poems/')}">作品索引</a>
  </div>
</section>`;

  return pageShell({
    site,
    title: '页面未找到',
    description: '页面不存在。',
    path: '/404.html',
    activeNav: '',
    content,
    extraHead: '<meta name="robots" content="noindex">',
  });
}
