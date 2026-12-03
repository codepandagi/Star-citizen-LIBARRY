import { createHash } from 'node:crypto';
import path from 'node:path';

const OFFICIAL = 'https://robertsspaceindustries.com';
const MEDIA = 'https://media.robertsspaceindustries.com';
const LIMITS = { documents: 32, bytes: 4 * 1024 * 1024, nodes: 80_000, depth: 24, videos: 256, pending: 256, embedded: 24 };
const VIDEO_FIELDS = new Set(['mp4', 'src', 'source', 'file', 'url', 'contenturl', 'videourl', 'videosrc', 'backgroundvideourl', 'backgroundvideosrc']);
const VIDEO_CONTAINERS = new Set(['video', 'videos', 'videoviewports', 'backgroundvideo', 'backgroundvideos', 'background', 'desktop', 'mobile', 'tablet', 'sources', 'source', 'file', 'files', 'asset', 'assets', 'formats', 'variants', 'renditions']);
const POSTER_FIELDS = ['poster', 'posterUrl', 'poster_url', 'posterSource', 'poster_source', 'heapThumb', 'thumbnailUrl', 'thumbnail_url', 'thumbnail', 'thumbnailImage', 'previewImage', 'backgroundImage', 'background_image', 'fallbackImage', 'image', 'cover'];
const TITLE_FIELDS = ['heading', 'title', 'name', 'label'];
const DATE_FIELDS = ['lastUpdateDate', 'dateModified', 'updated_at', 'updatedAt', 'source_updated', 'uploadDate', 'datePublished', 'published_at', 'publishedAt'];
const normalize = value => value.toLowerCase().replace(/[-_:]/g, '');
const sha = value => createHash('sha256').update(value).digest('hex');
const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);

function decodeEntities(value) {
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (whole, entity) => {
    if (entity[0] === '#') {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : whole;
    }
    return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }[entity.toLowerCase()] ?? whole;
  });
}

function text(value) {
  return typeof value === 'string' ? decodeEntities(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500) : '';
}

function absolute(value, extension) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(decodeEntities(value.trim()), OFFICIAL);
    if (url.origin !== MEDIA || url.username || url.password || url.search || url.hash || url.port || !extension.test(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}

const videoURL = value => absolute(value, /\.mp4$/i);
function imageURL(value) {
  const media = absolute(value, /\.(?:jpe?g|png|webp)$/i);
  if (media) return media;
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(decodeEntities(value.trim()), OFFICIAL);
    return url.origin === OFFICIAL && !url.username && !url.password && !url.port && !url.search && !url.hash && /^\/i\/.+\.(?:jpe?g|png|webp)$/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}

function officialPage(value) {
  try {
    const url = new URL(value);
    return url.origin === OFFICIAL && !url.username && !url.password && !url.port ? url.href : null;
  } catch { return null; }
}

/** Only RSI's explicit encoding filenames in an opaque asset directory share an identity. */
export function officialMediaKey(value) {
  const valid = videoURL(value);
  if (!valid) return null;
  const url = new URL(valid);
  const match = url.pathname.match(/^(.*\/)(mp4_(?:\d{3,4}|source)|source)\.mp4$/i);
  return match && /\/[a-z0-9]{8,}\/$/i.test(match[1]) ? MEDIA + match[1] : valid;
}

function actualDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|[T ])/.test(value)) return null;
  const day = value.slice(0, 10);
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day && Number.isFinite(Date.parse(value.replace(' ', 'T'))) ? value : null;
}

function metadata(record, fields) {
  if (!isRecord(record)) return null;
  for (const field of fields) if (typeof record[field] === 'string' && record[field].trim()) return record[field];
  return null;
}

function dateMetadata(...records) {
  for (const record of records) {
    for (const field of DATE_FIELDS) {
      const valid = actualDate(record?.[field]);
      if (valid) return valid;
    }
  }
  return null;
}

function posterValue(value, depth = 0) {
  const direct = imageURL(value);
  if (direct) return direct;
  if (!value || typeof value !== 'object' || depth > 4) return null;
  if (Array.isArray(value)) {
    for (const child of value.slice(0, 8)) { const result = posterValue(child, depth + 1); if (result) return result; }
    return null;
  }
  for (const field of ['source', 'src', 'url', 'heapImage', 'desktop', 'originalFormat', 'webp', 'image', 'poster', 'thumbnailUrl']) {
    const result = posterValue(value[field], depth + 1);
    if (result) return result;
  }
  return null;
}

function posterOf(record) {
  for (const field of POSTER_FIELDS) {
    const poster = posterValue(record?.[field]);
    if (poster) return poster;
  }
  return null;
}

function attrs(value) {
  const result = Object.create(null);
  const expression = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = expression.exec(value))) result[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
  return result;
}

function videoLike(value) {
  return typeof value === 'string' && /\.mp4(?:[?#].*)?$/i.test(value.trim());
}

function directVideos(record, location) {
  const result = [];
  for (const [field, value] of Object.entries(record)) {
    if (VIDEO_FIELDS.has(normalize(field)) && videoLike(value)) result.push({ raw: value, record, location: `${location}.${field}` });
  }
  return result;
}

function containedVideos(value, location, depth = 0) {
  if (videoLike(value)) return [{ raw: value, record: null, location }];
  if (!value || typeof value !== 'object' || depth > 4) return [];
  if (Array.isArray(value)) return value.slice(0, 32).flatMap((entry, index) => containedVideos(entry, `${location}[${index}]`, depth + 1));
  const result = directVideos(value, location);
  for (const [field, entry] of Object.entries(value)) {
    if (VIDEO_CONTAINERS.has(normalize(field))) result.push(...containedVideos(entry, `${location}.${field}`, depth + 1));
  }
  return result;
}

function renditionScore(raw, location) {
  const match = raw.match(/(?:mp4_|[_-])(\d{3,4})(?:p)?\.mp4$/i);
  return (/desktop/i.test(location) ? 10_000 : /mobile/i.test(location) ? -10_000 : 0) + Number(match?.[1] || 0);
}

/**
 * Discover complete video/poster pairs from already fetched official documents.
 * This function never fetches, executes page code, or claims that a pair is playable.
 * checked_at records the caller's real check; it is never used as a publication date.
 */
export function discoverOfficialMedia(documents) {
  if (!Array.isArray(documents)) throw new TypeError('documents must be an array');
  const candidates = new Map();
  const pending = [];
  const pendingKeys = new Set();
  const sources = [];
  const discoveredLinks = new Map();
  let nodes = 0;
  let embedded = 0;

  function discoverLink(raw, context, relation = 'page-link', label = '') {
    if (discoveredLinks.size >= 512 || typeof raw !== 'string' || raw.length > 2048 || !raw.trim()) return;
    try {
      const url = officialPage(new URL(raw, context.url).href);
      if (!url || url === context.url || /\.(?:mp4|webm|jpe?g|webp|png|gif|svg|css|js)(?:[?#]|$)/i.test(url)) return;
      const key = `${context.url}|${url}`;
      if (!discoveredLinks.has(key)) discoveredLinks.set(key, { url, source_page: context.url, relation, ...(label ? { label: text(label) } : {}) });
    } catch { /* Invalid or non-HTTP links are not crawl candidates. */ }
  }

  function defer(reason, context, raw, details) {
    if (pending.length >= LIMITS.pending) return;
    const key = `${reason}|${context.url}|${raw || context.location || ''}`;
    if (pendingKeys.has(key)) return;
    pendingKeys.add(key);
    pending.push({ reason, source_page: context.url || null, checked_at: context.checked_at || null, path: context.location || null, ...(raw ? { source_url: String(raw).slice(0, 2048) } : {}), ...(details ? { details } : {}) });
  }

  function add(entry, poster, owner, context, method, quality = 0) {
    const source = videoURL(entry.raw);
    const located = { ...context, location: entry.location };
    if (!source) { defer('invalid_video_url', located, entry.raw); return; }
    if (!poster) { defer('missing_official_poster', located, source); return; }
    const key = officialMediaKey(source);
    const title = text(metadata(owner, TITLE_FIELDS) || metadata(entry.record, TITLE_FIELDS));
    const name = title || context.title || 'Official RSI video';
    let sourcePage = context.url;
    if (owner?.videoViewports && typeof owner.targetPath === 'string' && /^\/schedule\/[a-z0-9_-]+$/i.test(owner.targetPath)) {
      const route = new URL(context.url);
      route.hash = owner.targetPath;
      sourcePage = route.href;
    }
    const sourceId = entry.record?.id ?? entry.record?.mediaId ?? entry.record?.media_id;
    const numericId = /^\d{1,12}$/.test(String(sourceId)) ? String(sourceId) : String(BigInt('0x' + sha(key).slice(0, 12)) % 1_000_000_000_000n);
    const id = `rsi-${numericId}-${sha(key).slice(0, 12)}`;
    const candidate = {
      id, type: 'video', name,
      description: text(owner?.description || entry.record?.description),
      src: `/hero-media/${id}.mp4`,
      poster: `/hero-media/${id}${path.posix.extname(new URL(poster).pathname).toLowerCase()}`,
      source_url: source, poster_source: poster, source_page: sourcePage,
      source_updated: dateMetadata(entry.record, owner),
      credit: 'RSI / Cloud Imperium Games', category: '官网活动与飞船宣传',
      identity_key: key,
      discovery: { method, path: entry.location, checked_at: context.checked_at, title_verified: !!title, title_source: title ? 'media' : context.title ? 'page' : 'fallback', id_kind: /^\d{1,12}$/.test(String(sourceId)) ? 'official-media-id' : 'deterministic-asset-id', ...(owner?.videoViewports ? { event_label: text(owner.label), event_belt_label: text(owner.beltLabel), event_target_path: owner.targetPath || null } : {}) },
      provenance: [{ source_page: sourcePage, document_url: context.url, checked_at: context.checked_at, method, path: entry.location, name, ...(owner?.videoViewports ? { discovery: { event_label: text(owner.label), event_belt_label: text(owner.beltLabel), event_target_path: owner.targetPath || null } } : {}) }],
      _quality: quality + renditionScore(source, entry.location) + (owner?.videoViewports ? 2000 + (sourcePage === context.url ? 1000 : 0) : 0),
    };
    const previous = candidates.get(key);
    if (previous) {
      const references = [...previous.provenance, ...candidate.provenance].filter((ref, index, all) => all.findIndex(other => other.source_page === ref.source_page && other.method === ref.method && other.path === ref.path) === index);
      // Prefer explicit slideshow pairing, a desktop encoding, then richer metadata.
      const score = value => value._quality + (value.discovery.title_verified ? 100 : 0) + (value.source_updated ? 50 : 0);
      const chosen = score(candidate) > score(previous) ? candidate : previous;
      chosen.provenance = references;
      candidates.set(key, chosen);
    } else if (candidates.size < LIMITS.videos) candidates.set(key, candidate);
    else defer('video_limit', located, source);
  }

  function inspectObject(record, context, location) {
    if (typeof record.href === 'string') discoverLink(record.href, context, 'json-link', metadata(record, TITLE_FIELDS));
    if (typeof record.htmlUrl === 'string' && record.htmlUrl.startsWith('/alexandria/html/')) discoverLink(record.htmlUrl, context, 'alexandria-body');
    if (typeof record.targetPath === 'string' && record.videoViewports) {
      const eventPage = new URL(context.url);
      eventPage.hash = record.targetPath;
      discoverLink(eventPage.href, context, 'event-route', record.label);
    }
    if (record.componentId === 'Slideshow') {
      const slides = record.componentProps?.content?.slides;
      if (Array.isArray(slides)) for (let index = 0; index < Math.min(slides.length, 128); index++) {
        const slide = slides[index];
        if (!isRecord(slide)) continue;
        const entries = containedVideos(slide.video, `${location}.componentProps.content.slides[${index}].video`);
        for (const entry of entries) add(entry, posterOf(slide) || posterOf(entry.record), slide, context, 'rsi-slideshow', 100_000);
      }
    }

    for (const entry of directVideos(record, location)) add(entry, posterOf(record), record, context, 'json-video-pair');
    const contained = [];
    for (const [field, value] of Object.entries(record)) {
      if (['video', 'videoviewports', 'backgroundvideo', 'backgroundvideos', 'videos'].includes(normalize(field))) contained.push(...containedVideos(value, `${location}.${field}`));
    }
    // A sibling cover can belong to one logical clip, including its desktop/mobile encodes.
    // An array of unrelated videos never receives a shared or arbitrarily selected cover.
    const identities = new Set(contained.map(entry => officialMediaKey(entry.raw)).filter(Boolean));
    for (const entry of contained) add(entry, posterOf(entry.record) || (identities.size === 1 ? posterOf(record) : null), record, context, 'json-background-pair');
  }

  function inspectJSON(root, context, location) {
    const stack = [{ value: root, location, depth: 0 }];
    while (stack.length) {
      const current = stack.pop();
      if (++nodes > LIMITS.nodes) { defer('node_limit', { ...context, location: current.location }); return; }
      if (current.depth > LIMITS.depth) { defer('depth_limit', { ...context, location: current.location }); continue; }
      if (typeof current.value === 'string') {
        if (embedded < LIMITS.embedded && current.value.length < LIMITS.bytes && /<(?:video|[a-z][\w-]*\s[^>]*(?::properties|data-video)|script)\b/i.test(current.value)) {
          embedded++;
          inspectHTML(current.value, context, current.location + '.html');
        }
        continue;
      }
      if (!current.value || typeof current.value !== 'object') continue;
      if (!Array.isArray(current.value)) inspectObject(current.value, context, current.location);
      const entries = Object.entries(current.value);
      for (let index = entries.length - 1; index >= 0; index--) {
        const [key, value] = entries[index];
        if (value && typeof value === 'object' || typeof value === 'string' && value.includes('<')) stack.push({ value, location: `${current.location}.${key}`, depth: current.depth + 1 });
      }
    }
  }

  function parseJSON(raw, context, location) {
    if (raw.length > LIMITS.bytes) { defer('json_too_large', { ...context, location }); return; }
    try { inspectJSON(JSON.parse(raw.replace(/^\uFEFF/, '')), context, location); }
    catch { defer('invalid_json', { ...context, location }); }
  }

  function inspectHTML(html, context, prefix = 'html') {
    // Script contents are JSON only: JavaScript assignments and expressions are never evaluated.
    let match;
    const scripts = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
    while ((match = scripts.exec(html))) {
      const attributes = attrs(match[1]);
      if (/^(?:application\/(?:ld\+)?json|application\/x-json|text\/json)$/i.test(attributes.type || '') || attributes.id === '__NEXT_DATA__' || attributes.id === '__NUXT_DATA__') {
        parseJSON(match[2], context, `${prefix}.script[${match.index}]`);
      }
    }
    const withoutScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
    const videos = /<video\b([^>]*?)(?:\/\s*>|>([\s\S]*?)<\/video\s*>)/gi;
    while ((match = videos.exec(withoutScripts))) {
      const attributes = attrs(match[1]);
      const location = `${prefix}.video[${match.index}]`;
      const entries = [];
      for (const field of ['src', 'data-src', 'data-video-src']) if (videoLike(attributes[field])) entries.push({ raw: attributes[field], record: null, location: `${location}.${field}` });
      const childSources = /<source\b([^>]*)>/gi;
      let child;
      while ((child = childSources.exec(match[2] || ''))) {
        const data = attrs(child[1]);
        const raw = data.src || data['data-src'];
        if (videoLike(raw)) entries.push({ raw, record: null, location: `${location}.source[${child.index}]` });
      }
      const poster = imageURL(attributes.poster || attributes['data-poster'] || attributes['data-video-poster']);
      const owner = { title: attributes['aria-label'] || attributes.title || attributes['data-title'], description: attributes['data-description'] };
      for (const entry of entries) add(entry, poster, owner, context, 'html-video-pair');
    }
    const tags = /<([a-z][\w:-]*)\b([^>]*)>/gi;
    while ((match = tags.exec(withoutScripts))) {
      if (++nodes > LIMITS.nodes) { defer('node_limit', { ...context, location: prefix }); return; }
      const attributes = attrs(match[2]);
      for (const [field, raw] of Object.entries(attributes)) {
        if ((field.startsWith(':') || ['data-properties', 'data-platform-client-props', 'data-props', 'data-video', 'data-background'].includes(field)) && raw && /^[\s]*[\[{]/.test(raw)) parseJSON(raw, context, `${prefix}.${match[1]}[${match.index}].${field}`);
      }
      if (match[1].toLowerCase() === 'a') discoverLink(attributes.href, context, 'anchor', attributes.title || attributes['aria-label']);
      const raw = attributes['data-background-video'] || attributes['data-video-src'];
      if (videoLike(raw) && match[1].toLowerCase() !== 'video') {
        const poster = imageURL(attributes['data-background-poster'] || attributes['data-video-poster'] || attributes['data-poster'] || attributes['data-background-image']);
        add({ raw, record: null, location: `${prefix}.${match[1]}[${match.index}]` }, poster, { title: attributes['data-title'] || attributes['aria-label'] || attributes.title }, context, 'html-background-pair');
      }
    }
  }

  for (const document of documents.slice(0, LIMITS.documents)) {
    const url = officialPage(document?.url);
    const checked_at = actualDate(document?.checked_at);
    const context = { url: url || document?.url || null, checked_at };
    if (!url) { defer('invalid_source_page', context); continue; }
    if (typeof document.html !== 'string') { defer('missing_document_html', context); continue; }
    if (Buffer.byteLength(document.html) > LIMITS.bytes) { defer('document_too_large', context); continue; }
    const html = document.html;
    context.title = text(html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]);
    const source = { url, checked_at, sha256: sha(html), videos_found: 0, discovered_links: [] };
    sources.push(source);
    inspectHTML(html, context);
  }
  if (documents.length > LIMITS.documents) defer('document_limit', { url: null, checked_at: null });

  const videos = [...candidates.values()].map(({ _quality, ...candidate }) => candidate).sort((a, b) => (Date.parse(b.source_updated?.replace(' ', 'T')) || 0) - (Date.parse(a.source_updated?.replace(' ', 'T')) || 0));
  const complete = new Set(videos.map(video => video.identity_key));
  for (const source of sources) {
    source.videos_found = videos.filter(video => video.provenance.some(reference => reference.document_url === source.url)).length;
    source.discovered_links = [...discoveredLinks.values()].filter(link => link.source_page === source.url).map(link => link.url);
  }
  return { videos, sources, discovered_links: [...discoveredLinks.values()], pending: pending.filter(item => item.reason !== 'missing_official_poster' || !complete.has(officialMediaKey(item.source_url))) };
}
