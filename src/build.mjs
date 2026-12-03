import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadContent, ROOT } from './content.mjs';
import { canonical, escapeXml } from './html.mjs';
import {
  render404,
  renderAbout,
  renderCollection,
  renderCollections,
  renderHome,
  renderPoem,
  renderPoemsIndex,
} from './pages.mjs';

export async function build(root = ROOT) {
  const data = await loadContent(root);
  const { site, collections, poems, allPoemsByTitle } = data;
  const dist = path.join(root, 'dist');
  const today = new Date().toISOString().slice(0, 10);

  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await cp(path.join(root, 'public'), dist, { recursive: true });

  const outputs = [
    ['index.html', renderHome(data)],
    ['404.html', render404(data)],
    ['collections/index.html', renderCollections(data)],
    ['poems/index.html', renderPoemsIndex({ ...data, poems: allPoemsByTitle })],
    ['about/index.html', renderAbout(data)],
    ...collections.map((collection) => [
      `collections/${collection.slug}/index.html`,
      renderCollection({ ...data, collection }),
    ]),
    ...poems.map((poem) => [
      `poems/${poem.slug}/index.html`,
      renderPoem({ ...data, poem }),
    ]),
  ];

  for (const [relativePath, html] of outputs) {
    const file = path.join(dist, relativePath);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, html, 'utf8');
  }

  const sitemapUrls = [
    { loc: canonical(site, '/'), lastmod: today, priority: '1.0', changefreq: 'weekly' },
    { loc: canonical(site, '/collections/'), lastmod: today, priority: '0.9', changefreq: 'monthly' },
    ...collections.map((collection) => ({
      loc: canonical(site, `/collections/${collection.slug}/`),
      lastmod: latestDate(collection.poems) || today,
      priority: '0.8',
      changefreq: 'monthly',
    })),
    { loc: canonical(site, '/poems/'), lastmod: latestDate(poems) || today, priority: '0.9', changefreq: 'monthly' },
    ...poems.map((poem) => ({
      loc: canonical(site, poem.canonicalPath),
      lastmod: poem.date || today,
      priority: '0.7',
      changefreq: 'yearly',
    })),
    { loc: canonical(site, '/about/'), lastmod: today, priority: '0.5', changefreq: 'yearly' },
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    <lastmod>${escapeXml(url.lastmod)}</lastmod>
    <changefreq>${escapeXml(url.changefreq)}</changefreq>
    <priority>${escapeXml(url.priority)}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

  const rssPoems = poems
    .filter((poem) => poem.date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20);

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escapeXml(site.title)}</title>
  <link>${escapeXml(canonical(site, '/'))}</link>
  <description>${escapeXml(site.description)}</description>
  <language>zh-CN</language>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  <atom:link href="${escapeXml(canonical(site, '/rss.xml'))}" rel="self" type="application/rss+xml" />
${rssPoems
  .map(
    (poem) => `  <item>
    <title>${escapeXml(poem.title)}</title>
    <link>${escapeXml(canonical(site, poem.canonicalPath))}</link>
    <guid isPermaLink="true">${escapeXml(canonical(site, poem.canonicalPath))}</guid>
    <pubDate>${new Date(`${poem.date}T00:00:00+08:00`).toUTCString()}</pubDate>
    <category>${escapeXml(poem.collection.title)}</category>
    <description>${escapeXml(poem.excerpt)}</description>
  </item>`,
  )
  .join('\n')}
</channel>
</rss>
`;

  const robots = `User-agent: *
Allow: /

Sitemap: ${canonical(site, '/sitemap.xml')}
`;

  await writeFile(path.join(dist, 'sitemap.xml'), sitemap, 'utf8');
  await writeFile(path.join(dist, 'rss.xml'), rss, 'utf8');
  await writeFile(path.join(dist, 'robots.txt'), robots, 'utf8');

  for (const warning of data.warnings) {
    console.warn(`提示：${warning}`);
  }

  return {
    ...data,
    dist,
    pageCount: outputs.length,
  };
}

function latestDate(poems) {
  return poems
    .map((poem) => poem.date)
    .filter(Boolean)
    .sort()
    .at(-1) || '';
}
