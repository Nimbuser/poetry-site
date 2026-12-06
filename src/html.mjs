export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeAttr(value) {
  return escapeHtml(value);
}

export function escapeXml(value) {
  return escapeHtml(value);
}

export function jsonForScript(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

export function truncate(text, max = 160) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function withBase(site, input = '/') {
  const base = site.basePath || '';
  if (input === '/') return base ? `${base}/` : '/';
  const path = input.startsWith('/') ? input : `/${input}`;
  return `${base}${path}`;
}

export function canonical(site, path) {
  const value = withBase(site, path);
  if (!site.baseUrl) return value;
  return value === '/' ? `${site.baseUrl}/` : `${site.baseUrl}${value}`;
}

export function pageShell({
  site,
  title,
  description,
  path,
  activeNav = '',
  bodyClass = '',
  content,
  structuredData = null,
  extraHead = '',
  ogType = 'website',
}) {
  const fullTitle = title === site.title ? `${site.title} · ${site.tagline}` : `${title} · ${site.title}`;
  const metaDescription = truncate(description || site.description, 160);
  const canonicalUrl = canonical(site, path);

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeAttr(metaDescription)}">
  <meta name="author" content="${escapeAttr(site.author)}">
  <link rel="canonical" href="${escapeAttr(canonicalUrl)}">
  <meta name="theme-color" content="${bodyClass.includes('sky-') ? '#070e1e' : '#f7f2e8'}">
  <link rel="icon" href="${withBase(site, '/favicon.svg')}" type="image/svg+xml">
  <link rel="stylesheet" href="${withBase(site, '/assets/base.css')}">
  <link rel="stylesheet" href="${withBase(site, '/assets/pages.css')}">
  <link rel="alternate" type="application/rss+xml" title="${escapeAttr(site.title)}" href="${withBase(site, '/rss.xml')}">
  <meta property="og:type" content="${escapeAttr(ogType)}">
  <meta property="og:title" content="${escapeAttr(fullTitle)}">
  <meta property="og:description" content="${escapeAttr(metaDescription)}">
  <meta property="og:url" content="${escapeAttr(canonicalUrl)}">
  <meta property="og:site_name" content="${escapeAttr(site.title)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeAttr(fullTitle)}">
  <meta name="twitter:description" content="${escapeAttr(metaDescription)}">
  ${structuredData ? `<script type="application/ld+json">${jsonForScript(structuredData)}</script>` : ''}
  ${extraHead}
</head>
<body id="top" class="${escapeAttr(bodyClass)}">
  <a class="skip-link" href="#main">跳到正文</a>
  ${siteHeader(site, activeNav)}
  <main id="main">
    ${content}
  </main>
  ${siteFooter(site)}
  <script src="${withBase(site, '/assets/main.js')}" defer></script>
</body>
</html>`;
}

export function siteHeader(site, activeNav = '') {
  const seal = site.seal || site.title.slice(0, 1);
  const navItems = [
    { key: 'collections', href: '/collections/', label: '诗集' },
    { key: 'poems', href: '/poems/', label: '作品索引' },
    { key: 'about', href: '/about/', label: '关于' },
  ];

  return `<header class="site-header" data-header>
  <div class="header-inner container">
    <a class="brand" href="${withBase(site, '/')}" aria-label="${escapeAttr(site.title)} 首页">
      <span class="brand-seal" aria-hidden="true">${escapeHtml(seal)}</span>
      <span class="brand-text">${escapeHtml(site.title)}${site.author !== site.title ? `<small>${escapeHtml(site.author)}</small>` : ''}</span>
    </a>
    <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav" aria-label="打开导航">
      <span></span><span></span><span></span>
    </button>
    <nav class="site-nav" id="site-nav" data-nav aria-label="主导航">
      ${navItems
        .map(
          (item) => `<a href="${withBase(site, item.href)}"${item.key === activeNav ? ' aria-current="page"' : ''}>${item.label}</a>`,
        )
        .join('\n      ')}
    </nav>
  </div>
</header>`;
}

export function siteFooter(site) {
  return `<footer class="site-footer">
  <div class="footer-inner container">
    <div class="footer-brand">
      <span class="footer-seal" aria-hidden="true">${escapeHtml(site.seal || site.title.slice(0, 1))}</span>
      <div>
        <p class="footer-title">${escapeHtml(site.title)}</p>
        <p class="footer-note">${escapeHtml(site.footer || site.tagline)}</p>
      </div>
    </div>
    <p class="footer-copy">© ${escapeHtml(site.copyrightYears)} ${escapeHtml(site.author)} · 保留所有权利</p>
    <div class="footer-links">
      <a href="${withBase(site, '/rss.xml')}">RSS</a>
      <a href="#top">回到顶部 ↑</a>
    </div>
  </div>
</footer>`;
}

export function sectionHead({ eyebrow, title, href, linkLabel, site }) {
  return `<div class="section-head">
  <div>
    <p class="eyebrow">${escapeHtml(eyebrow)}</p>
    <h2>${escapeHtml(title)}</h2>
  </div>
  ${href ? `<a class="text-link" href="${withBase(site, href)}">${escapeHtml(linkLabel || '查看全部')} →</a>` : ''}
</div>`;
}

export function collectionCard(site, collection, large = false) {
  return `<a class="collection-card${large ? ' collection-card-large' : ''}" href="${withBase(site, `/collections/${collection.slug}/`)}" style="--accent: ${escapeAttr(collection.accent)}">
  <span class="collection-emblem" aria-hidden="true">${escapeHtml(collection.emblem)}</span>
  <div class="collection-card-body">
    <p class="collection-volume">${escapeHtml(collection.volume)}</p>
    <h3>${escapeHtml(collection.title)}</h3>
    <p class="collection-subtitle">${escapeHtml(collection.subtitle)}</p>
  </div>
  <div class="collection-card-foot">
    <span>${collection.count} 首</span>
    <span>${escapeHtml(collection.years || '待续')}</span>
  </div>
</a>`;
}

export function poemRow(site, poem, { indexLabel = null, showCollection = true } = {}) {
  const marker =
    indexLabel === 'dot'
      ? '<span class="poem-dot" aria-hidden="true"></span>'
      : `<span class="poem-index" aria-hidden="true">${escapeHtml(
          indexLabel ?? String(poem.order ?? 0).padStart(2, '0'),
        )}</span>`;

  return `<li class="poem-row-item" data-poem data-title="${escapeAttr(poem.title)}" data-date="${escapeAttr(poem.date)}" data-collection="${escapeAttr(poem.collectionSlug)}" data-collection-order="${escapeAttr(poem.collection.order)}" data-search="${escapeAttr(poem.searchText)}">
  <a class="poem-row${showCollection ? '' : ' poem-row-no-collection'}" href="${withBase(site, poem.canonicalPath)}">
    ${marker}
    <span class="poem-main">
      <span class="poem-title">${escapeHtml(poem.title)}</span>
      <span class="poem-excerpt">${escapeHtml(poem.excerpt)}</span>
    </span>
    ${showCollection ? `<span class="poem-collection">${escapeHtml(poem.collection.title)}</span>` : ''}
    ${poem.date
      ? `<time class="poem-date" datetime="${escapeAttr(poem.date)}">${escapeHtml(poem.dateShort)}</time>`
      : '<span class="poem-date">未系年</span>'}
  </a>
</li>`;
}

export function breadcrumb(items) {
  return `<nav class="breadcrumb container" aria-label="面包屑">
  ${items
    .map((item, index) =>
      item.href
        ? `<a href="${item.href}">${escapeHtml(item.label)}</a>${index < items.length - 1 ? '<span aria-hidden="true">/</span>' : ''}`
        : `<span aria-current="page">${escapeHtml(item.label)}</span>`,
    )
    .join('\n  ')}
</nav>`;
}

export function tagList(site, tags) {
  if (!tags.length) return '';
  return `<ul class="tag-list" aria-label="作品标签">
  ${tags
    .map(
      (tag) =>
        `<li><a href="${withBase(site, '/poems/')}?q=${encodeURIComponent(tag)}">#${escapeHtml(tag)}</a></li>`,
    )
    .join('\n  ')}
</ul>`;
}

export function structuredDataWebsite(site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.title,
    description: site.description,
    url: canonical(site, '/'),
    author: {
      '@type': 'Person',
      name: site.author,
    },
  };
}

export function structuredDataPoem(site, poem) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: poem.title,
    text: poem.stanzas.join('\n'),
    ...(poem.date ? { dateCreated: poem.date } : {}),
    author: {
      '@type': 'Person',
      name: site.author,
    },
    isPartOf: {
      '@type': 'CollectionPage',
      name: poem.collection.title,
      url: canonical(site, `/collections/${poem.collection.slug}/`),
    },
    url: canonical(site, poem.canonicalPath),
  };
}
