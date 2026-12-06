import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(SRC_DIR, '..');

const DEFAULT_ACCENTS = ['#5f7364', '#9d2f2a', '#6b6a8a', '#8a6f4d'];
const collator = new Intl.Collator('zh-Hans-u-co-pinyin', {
  sensitivity: 'base',
  numeric: true,
});

export async function loadContent(root = ROOT) {
  const contentDir = path.join(root, 'content');
  const warnings = [];

  const site = await readJson(path.join(contentDir, 'site.json'), root);
  if (!site.title || !site.author) {
    throw new Error('content/site.json: title 和 author 不能为空');
  }

  site.baseUrl = String(site.baseUrl || '').replace(/\/+$/, '');
  site.basePath = normalizeBasePath(site.basePath);
  site.bio = Array.isArray(site.bio)
    ? site.bio.map(String)
    : site.bio
      ? [String(site.bio)]
      : [];
  site.links = Array.isArray(site.links)
    ? site.links.filter((link) => link && link.label && link.url)
    : [];

  if (!site.baseUrl || site.baseUrl.includes('example.com')) {
    warnings.push('content/site.json 的 baseUrl 还是示例地址，部署前请改成你的真实域名。');
  }

  const collectionsDir = path.join(contentDir, 'collections');
  const collectionFiles = (await readdir(collectionsDir))
    .filter((file) => file.endsWith('.json'))
    .sort();

  const collections = [];
  const seenCollectionSlugs = new Set();

  for (const file of collectionFiles) {
    const data = await readJson(path.join(collectionsDir, file), root);
    const slug = String(data.slug || path.basename(file, '.json')).trim();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`content/collections/${file}: slug 只能使用小写字母、数字和连字符`);
    }
    if (seenCollectionSlugs.has(slug)) {
      throw new Error(`content/collections/${file}: slug "${slug}" 重复`);
    }
    if (!data.title) {
      throw new Error(`content/collections/${file}: title 不能为空`);
    }

    seenCollectionSlugs.add(slug);
    collections.push({
      ...data,
      slug,
      title: String(data.title),
      subtitle: String(data.subtitle || ''),
      description: String(data.description || ''),
      emblem: String(data.emblem || data.title).slice(0, 1),
      accent: /^#[0-9a-f]{6}$/i.test(data.accent || '')
        ? data.accent
        : DEFAULT_ACCENTS[collections.length % DEFAULT_ACCENTS.length],
      order: Number.isFinite(Number(data.order)) ? Number(data.order) : collections.length + 1,
      poems: [],
    });
  }

  collections.sort(
    (a, b) => a.order - b.order || collator.compare(a.title, b.title),
  );
  collections.forEach((collection, index) => {
    collection.volume = `卷${toChineseNumber(index + 1)}`;
    collection.accent = collection.accent || DEFAULT_ACCENTS[index % DEFAULT_ACCENTS.length];
  });

  const collectionBySlug = new Map(collections.map((collection) => [collection.slug, collection]));
  const poemsDir = path.join(contentDir, 'poems');
  const poemFiles = (await readdir(poemsDir))
    .filter((file) => file.endsWith('.md'))
    .sort();

  const poems = [];
  const seenPoemSlugs = new Set();

  for (const file of poemFiles) {
    const slug = path.basename(file, '.md');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`content/poems/${file}: 文件名只能使用小写字母、数字和连字符`);
    }
    if (seenPoemSlugs.has(slug)) {
      throw new Error(`content/poems/${file}: 作品 slug "${slug}" 重复`);
    }

    const raw = await readFile(path.join(poemsDir, file), 'utf8');
    const data = parsePoem(raw, file);
    if (data.draft) continue;

    if (!data.title) throw new Error(`content/poems/${file}: title 不能为空`);
    if (!data.collectionSlug) throw new Error(`content/poems/${file}: collection 不能为空`);

    const collection = collectionBySlug.get(data.collectionSlug);
    if (!collection) {
      throw new Error(
        `content/poems/${file}: 找不到诗集 "${data.collectionSlug}"，请检查 content/collections/ 里的 slug`,
      );
    }

    if (data.date) assertDate(data.date, file);
    const tags = normalizeTags(data.tags);
    const location = String(data.location || '');
    const dedication = String(data.dedication || '');
    const excerpt = String(data.excerpt || firstStanzaText(data.stanzas));
    const searchText = [
      data.title,
      collection.title,
      tags.join(' '),
      location,
      excerpt,
      data.stanzas.join(' '),
    ]
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    seenPoemSlugs.add(slug);
    poems.push({
      ...data,
      slug,
      title: String(data.title),
      collectionSlug: collection.slug,
      collection,
      tags,
      location,
      dedication,
      excerpt,
      previewLines: String(data.excerpt || data.stanzas[0]).split('\n').slice(0, 4).join('\n'),
      searchText,
      charCount: countCharacters(data.stanzas.join('')),
      dateLabel: data.date ? formatDate(data.date) : '未系年',
      dateShort: data.date ? data.date.replaceAll('-', '.') : '未系年',
      year: data.date ? data.date.slice(0, 4) : '',
      canonicalPath: `/poems/${slug}/`,
      prev: null,
      next: null,
    });
  }

  const collectionOrder = new Map(collections.map((collection, index) => [collection.slug, index]));
  const poemsSorted = [...poems].sort((a, b) => {
    const collectionA = collectionOrder.get(a.collectionSlug) ?? 999;
    const collectionB = collectionOrder.get(b.collectionSlug) ?? 999;
    return (
      collectionA - collectionB ||
      (a.order ?? 9999) - (b.order ?? 9999) ||
      a.date.localeCompare(b.date) ||
      collator.compare(a.title, b.title)
    );
  });

  for (const collection of collections) {
    collection.poems = poemsSorted.filter((poem) => poem.collectionSlug === collection.slug);
    collection.count = collection.poems.length;
    collection.years = yearRange(collection.poems.map((poem) => poem.year));
    collection.poems.forEach((poem, index) => {
      poem.prev = collection.poems[index - 1] || null;
      poem.next = collection.poems[index + 1] || null;
    });
  }

  const latestPoems = [...poemsSorted].slice(-5).reverse();
  const featuredPoems = poemsSorted.filter((poem) => poem.featured);
  const featuredPoem = featuredPoems[0] || poemsSorted[0] || null;
  const allPoemsByTitle = [...poemsSorted].sort((a, b) => collator.compare(a.title, b.title));

  const year = new Date().getFullYear();
  site.year = year;
  site.copyrightYears = site.startYear && Number(site.startYear) < year
    ? `${site.startYear}–${year}`
    : String(year);

  return {
    site,
    collections,
    poems: poemsSorted,
    allPoemsByTitle,
    latestPoems,
    featuredPoem,
    collectionBySlug,
    warnings,
  };
}

async function readJson(file, root) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    throw new Error(`${path.relative(root, file)}: 无法读取文件（${error.message}）`);
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${path.relative(root, file)}: JSON 格式有误（${error.message}）`);
  }
}

function parsePoem(raw, file) {
  const text = raw.replace(/\r\n?/g, '\n');
  const lines = text.split('\n');

  if (lines[0]?.trim() !== '---') {
    throw new Error(`content/poems/${file}: 文件第一行必须是 ---`);
  }

  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) {
    throw new Error(`content/poems/${file}: 缺少结束的 ---`);
  }

  const data = parseFrontmatter(lines.slice(1, end), file);
  const bodyLines = lines.slice(end + 1);
  const poemLines = [];
  const sections = [];
  let currentSection = null;

  for (const line of bodyLines) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      currentSection = { title: heading[1], lines: [] };
      sections.push(currentSection);
      continue;
    }
    if (currentSection) currentSection.lines.push(line);
    else poemLines.push(line);
  }

  const stanzas = splitStanzas(poemLines);
  if (!stanzas.length) {
    throw new Error(`content/poems/${file}: 正文为空`);
  }

  return {
    ...data,
    collectionSlug: String(data.collection || '').trim(),
    date: String(data.date || '').trim(),
    order: Number.isFinite(Number(data.order)) ? Number(data.order) : null,
    featured: data.featured === true,
    draft: data.draft === true,
    align: data.align === 'left' ? 'left' : 'center',
    stanzas,
    sections: sections
      .map((section) => ({
        title: section.title,
        paragraphs: toParagraphs(section.lines),
      }))
      .filter((section) => section.paragraphs.length > 0),
  };
}

function parseFrontmatter(lines, file) {
  const data = {};

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const match = line.match(/^([A-Za-z][\w-]*)\s*[:：]\s*(.*)$/);
    if (!match) {
      throw new Error(`content/poems/${file}: 无法识别的 frontmatter 行 "${line}"`);
    }

    const key = match[1];
    let value = match[2].trim();

    if (!value) {
      data[key] = '';
    } else if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = value
        .slice(1, -1)
        .split(',')
        .map((item) => stripQuotes(item.trim()))
        .filter(Boolean);
    } else if (value === 'true' || value === 'false') {
      data[key] = value === 'true';
    } else if (/^-?\d+(?:\.\d+)?$/.test(value)) {
      data[key] = Number(value);
    } else {
      value = stripQuotes(value);
      data[key] = key === 'tags' ? value.split(',').map((item) => item.trim()).filter(Boolean) : value;
    }
  }

  return data;
}

function stripQuotes(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function splitStanzas(lines) {
  const stanzas = [];
  let current = [];

  for (const line of lines) {
    if (line.trim() === '') {
      if (current.length) {
        stanzas.push(current.join('\n').replace(/^\n+|\n+$/g, ''));
        current = [];
      }
    } else {
      current.push(line.replace(/\s+$/, ''));
    }
  }

  if (current.length) stanzas.push(current.join('\n').replace(/^\n+|\n+$/g, ''));
  return stanzas.filter((stanza) => stanza.trim());
}

function toParagraphs(lines) {
  const paragraphs = [];
  let current = [];

  for (const line of lines) {
    if (line.trim() === '') {
      if (current.length) {
        paragraphs.push(current.join('\n').trim());
        current = [];
      }
    } else {
      current.push(line.replace(/\s+$/, ''));
    }
  }

  if (current.length) paragraphs.push(current.join('\n').trim());
  return paragraphs.filter(Boolean);
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.map(String).map((tag) => tag.trim()).filter(Boolean);
  if (typeof tags === 'string') return tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  return [];
}

function firstStanzaText(stanzas) {
  return stanzas[0].replace(/\n/g, ' ').trim();
}

function countCharacters(text) {
  return Array.from(
    text.replace(/\s|[，。！？、；：,.!?;:'"“”‘’（）()《》〈〉—…·]/g, ''),
  ).length;
}

function assertDate(date, file) {
  if (!date) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`content/poems/${file}: date 必须写成 YYYY-MM-DD，例如 2026-03-18`);
  }
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`content/poems/${file}: date "${date}" 不是有效日期`);
  }
}

export function formatDate(date) {
  const [year, month, day] = date.split('-');
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
}

function yearRange(years) {
  const unique = [...new Set(years.filter(Boolean))].sort();
  if (!unique.length) return '';
  if (unique.length === 1) return unique[0];
  return `${unique[0]}—${unique[unique.length - 1]}`;
}

function toChineseNumber(number) {
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (number <= 10) return number === 10 ? '十' : digits[number];
  if (number < 20) return `十${digits[number - 10]}`;
  if (number < 100) {
    const tens = Math.floor(number / 10);
    const ones = number % 10;
    return `${digits[tens]}十${ones ? digits[ones] : ''}`;
  }
  return String(number);
}

function normalizeBasePath(value) {
  if (!value || value === '/') return '';
  return `/${String(value).replace(/^\/+|\/+$/g, '')}`;
}
