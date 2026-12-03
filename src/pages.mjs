import {
  breadcrumb,
  canonical,
  collectionCard,
  escapeAttr,
  escapeHtml,
  pageShell,
  poemRow,
  sectionHead,
  structuredDataPoem,
  structuredDataWebsite,
  tagList,
  withBase,
} from './html.mjs';

export function renderHome({ site, collections, featuredPoem, latestPoems }) {
  const featuredLines = featuredPoem
    ? featuredPoem.stanzas.flatMap((stanza) => stanza.split('\n')).slice(0, 6).join('\n')
    : '';
  const heroVerse = featuredPoem
    ? escapeHtml(featuredPoem.stanzas[0].split('\n').slice(0, 4).join('\n')).replaceAll('\n', '<br>')
    : escapeHtml(site.tagline);

  const content = `
<section class="hero container">
  <div class="hero-copy">
    <p class="eyebrow">POETRY COLLECTION</p>
    <h1 class="hero-title">${escapeHtml(site.title)}</h1>
    <p class="hero-tagline">${escapeHtml(site.tagline)}</p>
    <p class="hero-lead">${escapeHtml(site.description)}</p>
    <div class="hero-actions">
      <a class="button button-primary" href="${withBase(site, '/collections/')}">翻阅诗集</a>
      <a class="button button-ghost" href="${withBase(site, '/poems/')}">作品索引</a>
    </div>
  </div>
  <div class="hero-art" aria-hidden="true">
    <div class="hero-art-frame">
      <p class="hero-art-kicker">卷首</p>
      <div class="hero-art-poem">${heroVerse}</div>
      <p class="hero-art-title">${featuredPoem ? `《${escapeHtml(featuredPoem.title)}》` : escapeHtml(site.author)}</p>
    </div>
    <span class="hero-seal">${escapeHtml(site.seal || site.title.slice(0, 1))}</span>
  </div>
</section>

${featuredPoem ? `<section class="section">
  <div class="container">
    <div class="featured-poem">
      <div class="featured-body">
        <p class="eyebrow">FEATURED · ${escapeHtml(featuredPoem.collection.volume)}</p>
        <h2 class="featured-title"><a href="${withBase(site, featuredPoem.canonicalPath)}">${escapeHtml(featuredPoem.title)}</a></h2>
        <div class="featured-lines">${escapeHtml(featuredLines)}</div>
        <a class="text-link" href="${withBase(site, featuredPoem.canonicalPath)}">阅读全诗 →</a>
      </div>
      <div class="featured-meta">
        <span>${escapeHtml(featuredPoem.collection.title)}</span>
        ${featuredPoem.date
          ? `<time datetime="${escapeAttr(featuredPoem.date)}">${escapeHtml(featuredPoem.dateShort)}</time>`
          : '<span>未系年</span>'}
        <span>${featuredPoem.charCount} 字</span>
      </div>
    </div>
  </div>
</section>` : ''}

<section class="section">
  <div class="container">
    ${sectionHead({
      eyebrow: 'COLLECTIONS',
      title: '诗集',
      href: '/collections/',
      linkLabel: '全部诗集',
      site,
    })}
    ${
      collections.length
        ? `<div class="collection-grid">
      ${collections.map((collection) => collectionCard(site, collection)).join('\n      ')}
    </div>`
        : '<p class="empty-state">还没有建立诗集。在 content/collections/ 里添加一个 JSON 文件即可。</p>'
    }
  </div>
</section>

<section class="section latest-section">
  <div class="container">
    ${sectionHead({
      eyebrow: 'RECENT',
      title: '新作',
      href: '/poems/',
      linkLabel: '作品索引',
      site,
    })}
    ${
      latestPoems.length
        ? `<ol class="poem-list">
      ${latestPoems.map((poem, index) => poemRow(site, poem, { indexLabel: String(index + 1).padStart(2, '0') })).join('\n      ')}
    </ol>`
        : '<p class="empty-state">还没有作品。把 Markdown 文件放进 content/poems/ 即可。</p>'
    }
  </div>
</section>`;

  return pageShell({
    site,
    title: site.title,
    description: site.description,
    path: '/',
    activeNav: '',
    content,
    structuredData: structuredDataWebsite(site),
  });
}

export function renderCollections({ site, collections }) {
  const content = `
<header class="page-header container">
  <p class="eyebrow">COLLECTIONS</p>
  <h1>诗集</h1>
  <p class="lead">作品先按诗集归档，再按写作时间排列。你可以从一本诗集开始，也可以直接去作品索引里找某一首。</p>
</header>

<section class="section section-flush">
  <div class="container">
    ${
      collections.length
        ? `<div class="collection-grid collection-grid-all">
      ${collections.map((collection) => collectionCard(site, collection, true)).join('\n      ')}
    </div>`
        : '<p class="empty-state">还没有建立诗集。</p>'
    }
  </div>
</section>`;

  return pageShell({
    site,
    title: '诗集',
    description: '按诗集浏览全部作品。',
    path: '/collections/',
    activeNav: 'collections',
    content,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${site.title} · 诗集`,
      url: canonical(site, '/collections/'),
      hasPart: collections.map((collection) => ({
        '@type': 'CollectionPage',
        name: collection.title,
        url: canonical(site, `/collections/${collection.slug}/`),
      })),
    },
  });
}

export function renderCollection({ site, collection }) {
  const content = `
${breadcrumb([
  { label: '首页', href: withBase(site, '/') },
  { label: '诗集', href: withBase(site, '/collections/') },
  { label: collection.title },
])}

<header class="collection-hero container" style="--accent: ${escapeAttr(collection.accent)}">
  <div class="collection-hero-copy">
    <p class="eyebrow">${escapeHtml(collection.volume)} · ${collection.count} 首</p>
    <h1>${escapeHtml(collection.title)}</h1>
    <p class="collection-subtitle">${escapeHtml(collection.subtitle)}</p>
    <p class="collection-description">${escapeHtml(collection.description)}</p>
  </div>
  <span class="collection-emblem collection-emblem-large" aria-hidden="true">${escapeHtml(collection.emblem)}</span>
</header>

<section class="section section-flush">
  <div class="container">
    ${
      collection.poems.length
        ? `<ol class="poem-list">
      ${collection.poems
        .map((poem, index) =>
          poemRow(site, poem, {
            indexLabel: String(index + 1).padStart(2, '0'),
            showCollection: false,
          }),
        )
        .join('\n      ')}
    </ol>`
        : '<p class="empty-state">这本诗集还没有作品。</p>'
    }
  </div>
</section>`;

  return pageShell({
    site,
    title: collection.title,
    description: collection.description || collection.subtitle,
    path: `/collections/${collection.slug}/`,
    activeNav: 'collections',
    content,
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
    <h1>${escapeHtml(poem.title)}</h1>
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
  <a class="text-link" href="${withBase(site, `/collections/${poem.collection.slug}/`)}">返回《${escapeHtml(poem.collection.title)}》</a>
</p>`;

  return pageShell({
    site,
    title: poem.title,
    description: poem.excerpt,
    path: poem.canonicalPath,
    activeNav: 'collections',
    content,
    structuredData: structuredDataPoem(site, poem),
    ogType: 'article',
    extraHead: poem.date
      ? `<meta property="article:published_time" content="${escapeAttr(poem.date)}">`
      : '',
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
