import { createHash, randomUUID } from 'node:crypto';
import { chmod, lstat, mkdir, open, readFile, readdir, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';

const maximum = 8 * 1024 * 1024;
const digest = value => createHash('sha256').update(value).digest('hex');
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });
const catalogFields = new Set(['新增官方船型', 'msrp', 'purchasable', 'productionStatus']);
const eventFields = new Set(['官方限量整船波次', '官方新船技术字段与双语说明']);
const categories = new Set(['officialCatalog', 'officialEvents', 'officialNews', 'officialVersions', 'maintenance']);
const titles = {
  officialCatalog: ['官方舰船目录与价格更新', 'Official ship catalog and price updates'],
  officialEvents: ['活动排期与舰船说明更新', 'Event schedule and ship detail updates'],
  officialNews: ['官方动态更新', 'Official news updates'],
  officialVersions: ['官方 PTU 版本更新', 'Official PTU patch notes'],
  maintenance: ['网站维护修复', 'Website maintenance fixes'],
};
const sources = {
  officialCatalog: ['RSI 官方舰船目录', 'RSI official ship catalog'],
  officialEvents: ['RSI 官方活动与舰船公告', 'RSI official event and ship announcements'],
  officialNews: ['RSI 官方新闻', 'RSI official news'],
  officialVersions: ['RSI CIG 官方补丁日志', 'RSI CIG official patch notes'],
};
const inside = (parent, target) => {
  const part = relative(parent, target);
  return part === '' || part !== '..' && !part.startsWith('..' + sep) && !isAbsolute(part);
};
const semantic = value => {
  if (Array.isArray(value)) return value.map(semantic);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort()
    .filter(key => !['checkedAt', 'checked_at', 'last_checked_at', 'last_success_at', 'fetched_at'].includes(key))
    .map(key => [key, semantic(value[key])]));
  return value;
};
const meaningful = changes => [...new Map((Array.isArray(changes) ? changes : []).filter(change =>
  change && typeof change.entry === 'string' && typeof change.field === 'string' &&
  Object.hasOwn(change, 'after') && change.after !== undefined && JSON.stringify(semantic(change.before ?? null)) !== JSON.stringify(semantic(change.after)))
  .map(change => [JSON.stringify(semantic(change)), change])).values()];

function publicUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'robertsspaceindustries.com' || url.port || url.username || url.password || url.search || url.hash) return null;
    if (!/^\/(?:en\/)?(?:comm-link\/|spectrum\/community\/SC\/forum\/(?:1|190048)\/thread\/|ship-upgrades\/|pledge\/)/.test(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}

function publicLabel(value) {
  if (typeof value !== 'string' || value.length > 160 || value !== value.trim() || !/[\p{L}\p{N}]/u.test(value) ||
      !/^[\p{L}\p{N}\p{M} ()'"’“”.,:!?&+%·\-–—]+$/u.test(value) ||
      /\b(?:token|password|passwd|secret|bearer|authorization|api[ -]?key|ssh|powershell|cmd)\b/i.test(value)) return null;
  return value;
}
const publicMoney = value => Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000
  ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value / 100) : null;

function publicExample(category, change) {
  const source = publicUrl(change.source);
  const name = publicLabel(change.entry);
  if (!source || !name) return null;
  if (category === 'officialNews') {
    const title = publicLabel(change.after?.title);
    const id = String(change.after?.id ?? '');
    if (title !== name || !/^\d+$/.test(id) || !new URL(source).pathname.match(new RegExp('^/en/comm-link/[a-z-]+/' + id + '-[A-Za-z0-9-]+$', 'i'))) return null;
    return { zh: `《${title}》`, en: `“${title}”` };
  }
  if (category === 'officialVersions') {
    const row = change.after;
    if (change.field !== '官方PTU版本' || row?.channel !== 'PTU' || row.state !== 'testing' ||
        !/^\d+$/.test(row.build || '') || !/^alpha-[\d-]+-ptu-\d+$/.test(row.id || '') ||
        !/^\/spectrum\/community\/SC\/forum\/190048\/thread\/[a-z0-9-]*(?:patch-notes|release-notes)[a-z0-9-]*(?:\/\d+)?\/?$/i.test(new URL(source).pathname)) return null;
    return { zh: `PTU 构建 ${row.build}`, en: `PTU build ${row.build}` };
  }
  if (category === 'officialCatalog') {
    if (!/^\/(?:en\/)?pledge\/ships\/?$/.test(new URL(source).pathname)) return null;
    if (change.field === 'msrp') {
      const before = publicMoney(change.before), after = publicMoney(change.after);
      if (before && after) return { zh: `${name}：${before} → ${after}`, en: `${name}: ${before} → ${after}` };
      if (after) return { zh: `${name}：${after}`, en: `${name}: ${after}` };
    }
    if (change.field === '新增官方船型') {
      const price = publicMoney(change.after?.msrp);
      return { zh: name + (price ? `：${price}` : ''), en: name + (price ? `: ${price}` : '') };
    }
    if (change.field === 'purchasable' && typeof change.after === 'boolean') {
      return { zh: `${name}：${change.after ? '目录快照开放' : '目录快照未开放'}`,
        en: `${name}: ${change.after ? 'offered in catalog snapshot' : 'not offered in catalog snapshot'}` };
    }
    if (change.field === 'productionStatus') {
      const states = { 'flight-ready': ['可飞行', 'flight ready'], 'in-concept': ['概念阶段', 'in concept'],
        'in-production': ['制作中', 'in production'], 'under-construction': ['建造中', 'under construction'] };
      const state = Object.hasOwn(states, change.after) ? states[change.after] : null;
      return { zh: name + (state ? `：${state[0]}` : ''), en: name + (state ? `: ${state[1]}` : '') };
    }
    return { zh: name, en: name };
  }
  if (category === 'officialEvents') return { zh: name, en: name };
  return null;
}

function description(category, changes) {
  const counts = new Map();
  for (const change of changes) counts.set(change.field, (counts.get(change.field) || 0) + 1);
  const zh = [], en = [];
  let budget = 3;
  const add = (field, chinese, english) => {
    const count = counts.get(field);
    if (!count) return;
    const examples = changes.filter(change => change.field === field).map(change => publicExample(category, change)).filter(Boolean).slice(0, budget);
    budget -= examples.length;
    const remaining = count - examples.length;
    const chineseExamples = examples.length ? `（${examples.map(row => row.zh).join('；')}${remaining ? `；其余 ${remaining} 项` : ''}）` : '';
    const englishExamples = examples.length ? ` (${examples.map(row => row.en).join('; ')}${remaining ? `; ${remaining} other ${remaining === 1 ? 'change' : 'changes'}` : ''})` : '';
    zh.push(chinese(count).replace('。', chineseExamples + '。'));
    en.push(english(count).replace(/\.(?=\s|$)/, englishExamples + '.'));
  };
  if (category === 'officialCatalog') {
    add('新增官方船型', n => `新增 ${n} 款官方船型资料。`, n => `Added ${n} official ship ${n === 1 ? 'model' : 'models'}.`);
    add('msrp', n => `更新 ${n} 款飞船的官方税前目录价。`, n => `Updated official pre-tax list prices for ${n} ship ${n === 1 ? 'model' : 'models'}.`);
    add('purchasable', n => `更新 ${n} 款飞船的官网目录可购快照；升级包与购买资格分别核实。`, n => `Updated RSI catalog availability snapshots for ${n} ship ${n === 1 ? 'model' : 'models'}; upgrade offers and purchase eligibility are checked separately.`);
    add('productionStatus', n => `更新 ${n} 款飞船的官方开发状态。`, n => `Updated official production status for ${n} ship ${n === 1 ? 'model' : 'models'}.`);
  } else if (category === 'officialEvents') {
    add('官方限量整船波次', n => `更新 ${n} 款限量整船的官方销售波次；不代表升级包在售或保证结账库存。`, n => `Updated official sale waves for ${n} limited whole-ship ${n === 1 ? 'model' : 'models'}; schedules do not confirm upgrade offers or guarantee checkout stock.`);
    add('官方新船技术字段与双语说明', n => `补充 ${n} 款新船的官方技术信息和中英说明。`, n => `Updated official technical details and Chinese and English descriptions for ${n} new ship ${n === 1 ? 'model' : 'models'}.`);
  } else if (category === 'officialNews') {
    add('官方新闻', n => `更新 ${n} 条官方动态，首页与新闻归档已同步。`,
      n => `Updated ${n} official news ${n === 1 ? 'entry' : 'entries'} across the homepage and news archive.`);
  } else if (category === 'officialVersions') {
    add('官方PTU版本', n => `新增 ${n} 条已核实的官方 PTU 补丁日志，保留英文正文；中文逐段翻译待审校，不代表 LIVE 实装。`,
      n => `Added ${n} verified official PTU patch ${n === 1 ? 'note' : 'notes'} with original English text; reviewed Chinese translation is pending. These are test builds, not LIVE releases.`);
  } else if (category === 'maintenance') {
    zh.push(`完成 ${changes.length} 项网站页面维护修复。`);
    en.push(`Completed ${changes.length} website maintenance ${changes.length === 1 ? 'fix' : 'fixes'}.`);
  }
  if (zh.length) {
    zh[zh.length - 1] += ' 本轮变更已发布并通过正式页面回读。';
    en[en.length - 1] += ' These changes were published and verified against the live site.';
  }
  return { changes: zh, changes_en: en };
}

function publishedLeaves(key, result) {
  const leaves = [];
  if (key === 'rsiNews' && result?.status === 'changed' && result.online === true && result.metrics?.pageReadback === 'verified') {
    leaves.push({ category: 'officialNews', changes: meaningful(result.changes).filter(change => change.field === '官方新闻') });
  }
  if (key === 'commerce') {
    const independent = result?.metrics?.independentResults || [];
    const found = category => independent.some(row => row.source === category && row.status === 'changed' && row.online === true);
    if (found('officialCatalog') && result.metrics?.liveCatalog?.published === true && result.metrics.liveCatalog.pageReadback === 'verified') {
      leaves.push({ category: 'officialCatalog', changes: meaningful(result.changes).filter(change => catalogFields.has(change.field)) });
    }
    if (found('officialEvents') && result.metrics?.officialEvents?.published === true &&
        result.verification?.some(row => row.item === '官方限量整船排期' && row.status === 'verified' && row.detail === '正文排期与正式接口逐项一致。')) {
      leaves.push({ category: 'officialEvents', changes: meaningful(result.changes).filter(change => eventFields.has(change.field)) });
    }
  }
  // New website maintenance publishers must provide their own verified publication receipt.
  // Raw health checks, backup/retention work and configuration changes never qualify.
  for (const receipt of result?.publications || []) {
    if (key === 'officialVersions' && receipt?.category === 'officialVersions' && receipt.status === 'changed' && receipt.online === true &&
        receipt.metrics?.published === true && receipt.metrics?.pageReadback === 'verified') {
      leaves.push({ category: 'officialVersions', changes: meaningful(receipt.changes).filter(change => publicExample('officialVersions', change)) });
      continue;
    }
    if (receipt?.category !== 'maintenance' || receipt.status !== 'changed' || receipt.online !== true ||
        receipt.metrics?.published !== true || receipt.metrics?.pageReadback !== 'verified') continue;
    leaves.push({ category: 'maintenance', changes: meaningful(receipt.changes).filter(change => change.field === '页面维护修复') });
  }
  return leaves.filter(leaf => leaf.changes.length);
}

export function publicUpdateEntries({ key, context, result }, observed = new Date()) {
  if (context?.mode !== 'apply' || !Number.isSafeInteger(context.plan?.id) || context.plan.id < 1) return [];
  const date = new Date(observed);
  if (!Number.isFinite(+date)) throw new Error('公开更新记录时间无效。');
  return publishedLeaves(key, result).map(({ category, changes }) => {
    const values = [...new Set(changes.map(change => JSON.stringify(semantic({ entry: change.entry, field: change.field,
      before: change.before ?? null, after: change.after }))))].sort();
    const fingerprint = digest(JSON.stringify({ category, values }));
    const links = [...new Set(changes.map(change => publicUrl(change.source)).filter(Boolean))].sort();
    const [title, title_en] = titles[category];
    const names = sources[category];
    return { id: 'ops-' + digest(`${context.plan.id}/${category}`).slice(0, 24), origin: 'dsa-ops', category,
      fingerprint, published_at: date.toISOString(), date: day.format(date), title, title_en, ...description(category, changes),
      ...(names && links.length ? { sources: links.map(url => ({ name: names[0], url })),
        sources_en: links.map(url => ({ name: names[1], url })) } : {}) };
  }).filter(entry => entry.changes.length);
}

function validAutomated(entry) {
  return entry?.origin === 'dsa-ops' && /^ops-[a-f0-9]{24}$/.test(entry.id || '') && categories.has(entry.category) &&
    /^[a-f0-9]{64}$/.test(entry.fingerprint || '') && Number.isFinite(Date.parse(entry.published_at)) &&
    entry.date === day.format(new Date(entry.published_at)) && typeof entry.title === 'string' && typeof entry.title_en === 'string' &&
    Array.isArray(entry.changes) && entry.changes.length && Array.isArray(entry.changes_en) &&
    entry.changes.length === entry.changes_en.length && [...entry.changes, ...entry.changes_en].every(value => typeof value === 'string');
}

async function bytes(file) {
  try {
    const stat = await lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maximum) throw new Error('invalid-file');
    return await readFile(file);
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
async function atomic(file, content, mode) {
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, content, { flag: 'wx', mode });
    await chmod(temporary, mode);
    await rename(temporary, file);
  } finally { await unlink(temporary).catch(() => {}); }
}
async function acquire(file) {
  try {
    const handle = await open(file, 'wx', 0o600);
    try { await handle.writeFile(JSON.stringify({ pid: process.pid, at: new Date().toISOString() })); }
    catch (error) { await handle.close(); await unlink(file).catch(() => {}); throw error; }
    return handle;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const prior = await bytes(file);
    let abandoned = false;
    try {
      const owner = JSON.parse(prior.toString('utf8'));
      if (!Number.isSafeInteger(owner.pid) || owner.pid <= 0) throw new Error('invalid-lock');
      try { process.kill(owner.pid, 0); } catch (check) { abandoned = check.code === 'ESRCH'; }
    } catch {
      // A process may have stopped between creating and filling the lock file.
      abandoned = Date.now() - (await lstat(file)).mtimeMs > 10 * 60_000;
    }
    if (!abandoned || signature(await bytes(file)) !== signature(prior)) throw new Error('public-update-busy');
    await unlink(file);
    return acquire(file);
  }
}
function array(content) {
  if (!content) return [];
  const value = JSON.parse(content.toString('utf8').replace(/^\uFEFF/, ''));
  if (!Array.isArray(value)) throw new Error('invalid-json');
  return value;
}
const signature = content => content ? digest(content) : null;

export function createPublicUpdatePublisher({ file, projectRoot, stateDirectory }, { now = () => new Date() } = {}) {
  let queue = Promise.resolve();
  async function publish(input) {
    if (input?.context?.mode !== 'apply') return { status: 'skipped', added: 0, ids: [] };
    let lock;
    let lockFile;
    let receiptSaved = false;
    try {
      if (![file, projectRoot, stateDirectory].every(value => typeof value === 'string' && isAbsolute(value)) || basename(file) !== 'maintenance-log.json') throw new Error('invalid-config');
      const project = await realpath(projectRoot);
      const publicDirectory = await realpath(dirname(file));
      await mkdir(stateDirectory, { recursive: true, mode: 0o700 });
      const privateDirectory = await realpath(stateDirectory);
      if (inside(project, publicDirectory) || inside(privateDirectory, publicDirectory) || inside(publicDirectory, privateDirectory)) throw new Error('invalid-config');
      const target = join(publicDirectory, basename(file));
      const fresh = publicUpdateEntries(input, now());
      const pendingDirectory = join(privateDirectory, 'public-updates-pending');
      await mkdir(pendingDirectory, { recursive: true, mode: 0o700 });
      for (const entry of fresh) {
        // One immutable receipt per run/category also survives a busy cross-process lock.
        await writeFile(join(pendingDirectory, entry.id + '.json'), JSON.stringify(entry), { flag: 'wx', mode: 0o600 })
          .catch(error => { if (error.code !== 'EEXIST') throw error; });
        receiptSaved = true;
      }
      lockFile = join(privateDirectory, 'public-updates.lock');
      lock = await acquire(lockFile);
      const receipts = [];
      for (const name of await readdir(pendingDirectory)) {
        if (!/^ops-[a-f0-9]{24}\.json$/.test(name)) continue;
        const content = await bytes(join(pendingDirectory, name));
        const entry = JSON.parse(content.toString('utf8'));
        if (!validAutomated(entry) || name !== entry.id + '.json') throw new Error('invalid-pending');
        receipts.push({ entry, name, signature: signature(content) });
        receiptSaved = true;
      }
      const pending = receipts.map(row => row.entry).sort((a, b) => Date.parse(a.published_at) - Date.parse(b.published_at));
      if (!pending.length) return { status: 'skipped', added: 0, ids: [] };
      const previous = await bytes(target);
      const entries = array(previous);
      const ids = new Set(entries.map(entry => entry?.id).filter(Boolean));
      const added = [];
      for (const entry of pending) {
        const latest = entries.find(row => row?.origin === 'dsa-ops' && row.category === entry.category);
        if (ids.has(entry.id) || latest?.fingerprint === entry.fingerprint) continue;
        entries.unshift(entry);
        added.push(entry.id);
        ids.add(entry.id);
      }
      if (added.length) {
        const backups = join(privateDirectory, 'public-updates-backups');
        await mkdir(backups, { recursive: true, mode: 0o700 });
        if (previous) await writeFile(join(backups, signature(previous) + '.json'), previous, { flag: 'wx', mode: 0o600 })
          .catch(error => { if (error.code !== 'EEXIST') throw error; });
        const content = Buffer.from(JSON.stringify(entries, null, 2) + '\n');
        if (content.length > maximum || signature(await bytes(target)) !== signature(previous)) throw new Error('concurrent-change');
        await atomic(target, content, 0o644);
        if (signature(await bytes(target)) !== signature(content)) throw new Error('readback-conflict');
      }
      for (const receipt of receipts) {
        const pendingFile = join(pendingDirectory, receipt.name);
        if (signature(await bytes(pendingFile)) === receipt.signature) await unlink(pendingFile);
      }
      return { status: added.length ? 'changed' : 'unchanged', added: added.length, ids: added };
    } catch {
      const error = new Error('公开更新记录暂未写入；已发布的网站内容不受影响。' +
        (receiptSaved ? '已保留的待写摘要会在下轮继续处理。' : '需核对公开日志写入配置和可用空间。'));
      error.code = 'DSA_PUBLIC_UPDATES_WRITE';
      throw error;
    } finally {
      if (lock) { await lock.close(); await unlink(lockFile).catch(() => {}); }
    }
  }
  return input => {
    const operation = queue.then(() => publish(input));
    queue = operation.catch(() => {});
    return operation;
  };
}
