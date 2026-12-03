// Reviewed times are scoped to a specific dated LIVE release and its own source list.
// A showcase window does not supply a cash-sale or reward deadline.
const scheduleId = '21386';
// Manufacturer aliases identify a subject, never its date, offer or eligibility.
const aliases = {
  rsi: ['ROBERTS SPACE INDUSTRIES', 'RSI', '开幕', '首日'],
  'origin-jumpworks': ['ORIGIN JUMPWORKS', '起源跃动'],
  'anvil-aerospace': ['ANVIL AEROSPACE', '铁砧航天'],
  'crusader-industries': ['CRUSADER INDUSTRIES', '十字军工业'],
  'tumbril-land-systems': ['TUMBRIL LAND SYSTEMS', '坦布里'],
  'drake-interplanetary': ['DRAKE INTERPLANETARY', '德雷克'],
  'argo-astronautics': ['ARGO ASTRONAUTICS', 'ARGO'],
  'consolidated-outland': ['CONSOLIDATED OUTLAND', '联合外域'],
  'greycat-industrial': ['GREYCAT INDUSTRIAL', '灰猫工业'],
  'greys-market': ["GREY'S MARKET", 'GREYS MARKET', 'GREY’S MARKET'],
  misc: ['MISC', '武藏'], mirai: ['MIRAI'],
  'kruger-intergalactic': ['KRUGER INTERGALACTIC', '克鲁格'],
  'aegis-dynamics': ['AEGIS DYNAMICS', '圣盾'],
};
const lower = value => String(value || '').toLowerCase().replace(/[’']/g, '').replace(/[-\s]+/g, ' ').trim();
const subjectAliases = slug => aliases[slug] || [slug.replaceAll('-', ' ')];
const subjectIn = (value, slug) => subjectAliases(slug).some(alias => lower(value).includes(lower(alias)));
const editionYear = 2026;
const validTime = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
const iso = value => new Date(value).toISOString();
function beijingStarts(section) {
  if (!section || /\b20(?:0\d|1\d|2[0-57-9]|[3-9]\d)\b/.test(section.body || '')) return [];
  return [...String(section.body || '').matchAll(/北京时间\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*(\d{1,2}):(\d{2})/g)]
    .flatMap(row => {
      const [month, day, hour, minute] = row.slice(1).map(Number);
      if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return [];
      const proposed = Date.UTC(editionYear, month - 1, day, hour - 8, minute);
      const same = new Date(proposed + 8 * 3600000);
      return same.getUTCMonth() === month - 1 && same.getUTCDate() === day ? [iso(proposed)] : [];
    });
}

const localTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function reviewedActivityEvidence(releases, now, readOfficialUrl) {
  const entry = releases?.entries?.find(row => row.state === 'released' &&
    /^\d+\.\d+\.\d+-LIVE\.\d+$/.test(row.build || '') && Array.isArray(row.sources) &&
    row.sources.some(source => /\/21386-Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule$/.test(source.url || '')));
  if (!entry || !Array.isArray(entry.sources) || !Array.isArray(entry.sections)) return [];
  const sources = new Map();
  for (const source of entry.sources) {
    const url = readOfficialUrl(source?.url);
    const id = /^\/en\/comm-link\/transmission\/(\d+)-/.exec(url?.pathname)?.[1];
    if (id) sources.set(id, url.href);
  }
  if (!sources.has(scheduleId)) return [];

  return [...sources.entries()].flatMap(([articleId, sourceUrl]) => {
    const slug = /-IAE-2956-([a-z0-9-]+)$/i.exec(new URL(sourceUrl).pathname)?.[1]?.toLowerCase();
    if (!slug) return [];
    const sections = entry.sections.filter(section => /IAE\s*2956/i.test(section.title || '') &&
      (subjectIn(section.title, slug) || subjectIn(section.title_en, slug)) && beijingStarts(section).length);
    if (sections.length !== 1) return [];
    const section = sections[0], dates = beijingStarts(section), startsAt = dates[0];
    // A recorded showcase duration is separate from the 48 hours after an individual rental.
    const explicitDuration = /(?:本轮展船|本轮入选载具).*(?:按官方排期开放|可试玩)\s*48\s*小时/.test(section.body);
    const endsAt = dates[1] || (explicitDuration ? iso(Date.parse(startsAt) + 48 * 3600000) : null);
    const checkedAt = new Date(now).toISOString();
    const expected = endsAt && now >= Date.parse(endsAt) ? 'ended' :
      now >= Date.parse(startsAt) ? 'active' : 'announced';
    const range = localTime.format(new Date(startsAt)) + (endsAt ? ' 至 ' + localTime.format(new Date(endsAt)) : ' 开始');
    const title = section.title, evidenceSources = [{ sourceUrl, channel: 'official-announcement', scope: 'showcase' },
      { sourceUrl: sources.get(scheduleId), channel: 'manufacturer-schedule', scope: 'showcase' }];
    return [{
      row: { id: 'iae-2956-' + slug, title, recorded: expected, expected, source: sourceUrl,
        startsAt, endsAt, checkedAt, scope: 'showcase', sources: evidenceSources },
      sourcePaths: [sourceUrl, sources.get(scheduleId)],
      verification: { item: title, sourceName: 'RSI 展商公告与排期', sourceUrl, sources: evidenceSources,
        method: '按唯一官方公告 ID、同届 IAE 2956 和已审 LIVE 版本的展商正文交叉核对总排期。',
        status: 'verified',
        detail: '复用已审版本记录核对北京时间 ' + range + '；不是本轮在线抓取。不据此确认销售、奖励截止或账户资格。',
        checkedAt },
    }];
  });
}

export function reviewedRestockEvidence(notes, now) {
  const source = 'https://robertsspaceindustries.com/spectrum/community/SC/forum/1/thread/iae-2956-faq-choose-your-adventure/575984';
  return Object.entries(notes?.ships ?? {}).flatMap(([id, note]) => {
    const events = note?.sale_events;
    if (!/^\d+$/.test(id) || typeof note.name !== 'string' || note.source_url !== source ||
        !(Date.parse(note.checked_at) <= now) || !Array.isArray(events) || events.length !== 6 ||
        !events.every(event => event?.source_url === source && Date.parse(event.checked_at) <= now &&
          Number.isFinite(Date.parse(event.starts_at)) && event.model_ids?.map(String).includes(id)) ||
        new Set(events.map(event => Date.parse(event.starts_at))).size !== 6) return [];
    const starts = events.map(event => event.starts_at).sort((a,b) => Date.parse(a) - Date.parse(b));
    return [{ row: { id: 'limited-sale-' + id, title: note.name + ' · IAE 2956 限量整船排期',
      recorded: 'scheduled', expected: 'scheduled', status: 'verified', source,
      startsAt: starts[0], waveStarts: starts, checkedAt: note.checked_at }, sourcePaths: [source],
      verification: { item: note.name + ' · 六波整船补货', sourceName: 'RSI 官方 FAQ 正文与运行时排期', sourceUrl: source,
        method: '核对已发布的唯一官方型号、六个不同 UTC 起点、来源和实际检查时间。', status: 'verified',
        detail: '已核对六波整船补货时间；实际剩余库存、WB 与 CCU 购买项各自核实。', checkedAt: note.checked_at } }];
  });
}
