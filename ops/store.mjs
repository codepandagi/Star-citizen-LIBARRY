import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const decode = (value, fallback) => value ? JSON.parse(value) : fallback;
const pending = ['queued', 'waiting'];
const complete = ['success', 'unchanged'];

export function stepOutcome(step) {
  if (['changed', 'unchanged'].includes(step.status)) return 'completed';
  if (['failed', 'restored'].includes(step.status)) return 'failed';
  if (step.status === 'skipped') return 'skipped';
  if (step.status === 'backoff' || (step.status === 'deferred'
      && Date.parse(step.metrics?.retryAt) > Date.parse(step.finishedAt ?? step.startedAt))) return 'backoff';
  return 'waiting';
}

function runView(row) {
  if (!row) return null;
  return {
    id: row.id, kind: row.kind, trigger: row.trigger, status: row.status,
    mode: row.mode, plannedAt: row.planned_at, startedAt: row.started_at,
    finishedAt: row.finished_at, updatedAt: row.updated_at, parentId: row.parent_id,
    targetId: row.target_id, summary: row.summary, ...decode(row.report, {}),
    cancelled: Boolean(row.cancel_requested)
  };
}

export function redact(value) {
  if (Array.isArray(value)) return value.slice(0, 1000).map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).slice(0, 150).map(([key, item]) => [
      key, /password|secret|token|authorization|cookie|api[_-]?key|credential/i.test(key) ? '[已隐藏]' : redact(item)
    ]));
  }
  if (typeof value !== 'string') return value;
  return value.slice(0, 16000)
    .replace(/https?:\/\/[^\s<>"']+/gi, input => {
      try {
        const url = new URL(input);
        url.username = '';
        url.password = '';
        for (const key of [...url.searchParams.keys()]) {
          if (/code|auth|token|key|secret|session|sign|password/i.test(key)) url.searchParams.delete(key);
        }
        return url.href;
      } catch { return '[链接无法解析]'; }
    })
    .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [已隐藏]')
    .replace(/-----BEGIN [\w ]*PRIVATE KEY-----[\s\S]*/gi, '[已隐藏密钥]')
    .replace(/\b(?:password|secret|token|authorization|cookie|api[_-]?key|credential)\s*[:=]\s*[^\s,;]+/gi, '[已隐藏凭据]');
}

export function createStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, trigger TEXT NOT NULL,
      status TEXT NOT NULL, mode TEXT NOT NULL, planned_at TEXT NOT NULL, day TEXT NOT NULL,
      slot_key TEXT, unique_key TEXT UNIQUE, parent_id INTEGER, target_id INTEGER,
      plan TEXT NOT NULL, input TEXT NOT NULL DEFAULT '{}', summary TEXT NOT NULL, report TEXT NOT NULL DEFAULT '{}',
      started_at TEXT, finished_at TEXT, updated_at TEXT NOT NULL,
      worker TEXT, pid INTEGER, cancel_requested INTEGER NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS sole_running ON runs (status) WHERE status='running';
    CREATE INDEX IF NOT EXISTS runs_day ON runs(day,id);
    CREATE INDEX IF NOT EXISTS runs_applied_finish ON runs(finished_at) WHERE mode='apply';
    CREATE INDEX IF NOT EXISTS runs_queue ON runs(status,id);
    CREATE INDEX IF NOT EXISTS runs_slot ON runs(slot_key);
    CREATE TABLE IF NOT EXISTS steps (
      run_id INTEGER NOT NULL REFERENCES runs(id), key TEXT NOT NULL, result TEXT NOT NULL,
      PRIMARY KEY (run_id, key)
    );
    CREATE INDEX IF NOT EXISTS steps_key_run ON steps(key,run_id);
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL REFERENCES runs(id),
      at TEXT NOT NULL, level TEXT NOT NULL, message TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS messages_run ON messages(run_id,id);
  `);
  if (!db.prepare('PRAGMA table_info(runs)').all().some(field => field.name === 'input')) {
    db.exec("ALTER TABLE runs ADD COLUMN input TEXT NOT NULL DEFAULT '{}'");
  }
  const select = db.prepare('SELECT * FROM runs WHERE id=?');
  const transaction = fn => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  };
  const nowString = date => (date ?? new Date()).toISOString();

  function setting(key, fallback) {
    return decode(db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value, fallback);
  }
  function set(key, value) {
    db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
      .run(key, JSON.stringify(value));
    return value;
  }
  function get(id) { return runView(select.get(id)); }
  function row(id) { return select.get(id) ?? null; }
  function forKey(key) { return db.prepare('SELECT * FROM runs WHERE unique_key=?').get(key) ?? null; }
  function active() { return runView(db.prepare("SELECT * FROM runs WHERE status='running'").get()); }
  function addLog(id, level, message, now) {
    db.prepare('INSERT INTO messages(run_id,at,level,message) VALUES(?,?,?,?)')
      .run(id, nowString(now), level, String(redact(message)).slice(0, 2000));
  }

  function queue(job, now) {
    if (job.uniqueKey && forKey(job.uniqueKey)) return get(forKey(job.uniqueKey).id);
    const created = db.prepare(`INSERT INTO runs
      (kind,trigger,status,mode,planned_at,day,slot_key,unique_key,parent_id,target_id,plan,input,summary,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      job.kind, job.trigger, job.status ?? 'queued', job.mode ?? 'apply', job.plannedAt, job.day,
      job.slotKey ?? null, job.uniqueKey ?? null, job.parentId ?? null, job.targetId ?? null,
      JSON.stringify(job.plan ?? []), JSON.stringify(redact(job.input ?? {})), redact(job.summary ?? '等待执行'), nowString(now)
    );
    if (job.summary) addLog(created.lastInsertRowid, 'info', job.summary, now);
    return get(created.lastInsertRowid);
  }

  function finish(id, state, message, report, now) {
    const datetime = nowString(now);
    db.prepare("UPDATE runs SET status=?,summary=?,report=?,finished_at=?,updated_at=?,worker=NULL,pid=NULL WHERE id=?")
      .run(state, redact(message), JSON.stringify(redact(report ?? {})), datetime, datetime, id);
    addLog(id, ['failed', 'partial'].includes(state) ? 'warning' : 'info', message, now);
    return get(id);
  }

  function schedule(slotKey, jobs, now) {
    return transaction(() => {
      if (setting('paused', false)) return [];
      const previous = setting('scheduleCursor', '');
      if (previous >= slotKey) return [];
      const queued = db.prepare("SELECT * FROM runs WHERE slot_key IS NOT NULL AND slot_key<? AND status IN ('queued','waiting')")
        .all(slotKey);
      for (const item of queued) finish(item.id, 'skipped', `合并至最近的计划轮次 ${slotKey}`, {}, now);
      set('scheduleCursor', slotKey);
      return jobs.map(job => queue(job, now));
    });
  }

  function manual(job, now) {
    return transaction(() => {
      const running = active();
      const firstPending = db.prepare("SELECT * FROM runs WHERE status IN ('queued','waiting') ORDER BY id LIMIT 1").get();
      if (running || firstPending) return { run: null, active: running ?? runView(firstPending) };
      return { run: queue(job, now), active: null };
    });
  }

  function claim(worker, pid, now) {
    return transaction(() => {
      if (active()) return null;
      const paused = setting('paused', false);
      const next = db.prepare(`SELECT * FROM runs WHERE status IN ('queued','waiting')
        AND (?=0 OR slot_key IS NULL) ORDER BY id LIMIT 1`).get(Number(paused));
      if (!next) return null;
      const timestamp = nowString(now);
      db.prepare("UPDATE runs SET status='running',worker=?,pid=?,started_at=?,updated_at=? WHERE id=?")
        .run(worker, pid, timestamp, timestamp, next.id);
      addLog(next.id, 'info', '开始执行', now);
      return row(next.id);
    });
  }

  function recover(ownerIsDead, now) {
    return transaction(() => {
      const running = db.prepare("SELECT * FROM runs WHERE status='running'").get();
      if (!running || !ownerIsDead(running.worker, running.pid)) return null;
      return finish(running.id, 'partial', '上次执行中断，保留已完成步骤。重试前核对各来源的现行结果。', {
        interrupted: true
      }, now);
    });
  }

  function togglePause(paused, now) {
    return transaction(() => {
      set('paused', Boolean(paused));
      if (paused) {
        const waiting = db.prepare("SELECT id FROM runs WHERE slot_key IS NOT NULL AND status IN ('queued','waiting')").all();
        for (const item of waiting) finish(item.id, 'paused', '暂停自动运行', {}, now);
      }
      return { paused: Boolean(paused), active: active() };
    });
  }

  function requestCancel(id, now) {
    return transaction(() => {
      const value = row(id);
      if (!value) return null;
      if (pending.includes(value.status)) return finish(id, 'cancelled', '已取消排队中的任务', {}, now);
      if (value.status !== 'running' || value.cancel_requested) return get(id);
      db.prepare('UPDATE runs SET cancel_requested=1,updated_at=? WHERE id=?').run(nowString(now), id);
      addLog(id, 'info', '已请求取消，等待当前步骤到达安全停止点', now);
      return get(id);
    });
  }

  function recordStep(id, key, result, now) {
    const saved = redact({ ...result, key });
    db.prepare(`INSERT INTO steps VALUES(?,?,?) ON CONFLICT(run_id,key) DO UPDATE SET result=excluded.result`)
      .run(id, key, JSON.stringify(saved));
    db.prepare('UPDATE runs SET updated_at=? WHERE id=?').run(nowString(now), id);
    return saved;
  }
  const getSteps = id => db.prepare('SELECT result FROM steps WHERE run_id=? ORDER BY rowid')
    .all(id).map(item => decode(item.result, {}));
  function withHistoricalOutcomes(run, steps) {
    if (run.outcomes || !run.finishedAt || run.kind === 'guard') return run;
    const saved = steps ?? getSteps(run.id);
    if (!saved.length) return run;
    const outcomes = { completed: 0, failed: 0, waiting: 0, backoff: 0, skipped: 0 };
    for (const step of saved) outcomes[stepOutcome(step)]++;
    return { ...run, outcomes };
  }
  function updateReport(id, report, now) {
    db.prepare('UPDATE runs SET report=?,updated_at=? WHERE id=?')
      .run(JSON.stringify(redact(report)), nowString(now), id);
  }
  function detail(id, { afterLog = 0, logLimit = 100 } = {}) {
    const data = get(id);
    if (!data) return null;
    const logs = db.prepare('SELECT id,at,level,message FROM messages WHERE run_id=? AND id>? ORDER BY id LIMIT ?')
      .all(id, afterLog, logLimit + 1);
    const more = logs.length > logLimit;
    if (more) logs.pop();
    const steps = getSteps(id);
    return { ...withHistoricalOutcomes(data, steps), steps, logs, nextLogCursor: more ? logs.at(-1).id : null };
  }

  function list(filters = {}) {
    const { after, cursor, limit = 30, kind, state, trigger, query, from, to, day } = filters;
    const clauses = [];
    const bindings = [];
    const add = (clause, value) => { clauses.push(clause); bindings.push(value); };
    if (after != null) add('r.id>?', after);
    else if (cursor != null) add('r.id<?', cursor);
    if (kind) add('r.kind=?', kind);
    if (state) add('r.status=?', state);
    if (trigger) add('r.trigger=?', trigger);
    if (day) add('r.day=?', day);
    if (from) add('r.day>=?', from);
    if (to) add('r.day<=?', to);
    if (query) {
      const value = query.toLowerCase().slice(0, 102);
      clauses.push(`(instr(lower(r.summary),?)>0 OR instr(lower(r.kind),?)>0 OR CAST(r.id AS TEXT)=?
        OR EXISTS (SELECT 1 FROM steps s WHERE s.run_id=r.id AND instr(lower(s.result),?)>0)
        OR EXISTS (SELECT 1 FROM messages m WHERE m.run_id=r.id AND instr(lower(m.message),?)>0))`);
      bindings.push(value, value, value, value, value);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const items = db.prepare(`SELECT r.* FROM runs r ${where} ORDER BY r.id ${after == null ? 'DESC' : 'ASC'} LIMIT ?`)
      .all(...bindings, limit + 1).map(runView);
    const more = items.length > limit;
    if (more) items.pop();
    const bounds = db.prepare('SELECT min(id) AS earliestId,max(id) AS latestId FROM runs').get();
    return { items: items.map(item => withHistoricalOutcomes(item)), nextCursor: more ? items.at(-1).id : null, ...bounds };
  }
  function totals(day) {
    return Object.fromEntries(db.prepare('SELECT status,count(*) AS count FROM runs WHERE day=? GROUP BY status')
      .all(day).map(row => [row.status, row.count]));
  }
  function latestSuccess() {
    return runView(db.prepare(`SELECT * FROM runs WHERE kind='incremental' AND mode='apply' AND status IN (?,?)
      ORDER BY id DESC LIMIT 1`).get(...complete));
  }
  function latestPublished() {
    return runView(db.prepare(`SELECT * FROM runs WHERE mode='apply' AND finished_at IS NOT NULL
      AND json_extract(report,'$.online')=1 ORDER BY finished_at DESC LIMIT 1`).get());
  }
  function dayOutcomes(day) {
    const start = new Date(day + 'T00:00:00+08:00');
    const begin = start.toISOString();
    const end = new Date(start.getTime() + 86_400_000).toISOString();
    const outcomes = { published: 0, failed: 0, waiting: 0, backoff: 0 };
    for (const row of db.prepare(`SELECT r.id,s.result FROM runs r JOIN steps s ON s.run_id=r.id
      WHERE r.mode='apply' AND (r.day=? OR r.finished_at BETWEEN ? AND ?) ORDER BY r.id`).all(day, begin, end)) {
      const step = decode(row.result, {});
      const at = step.finishedAt ?? step.startedAt;
      if (!at || at < begin || at >= end) continue;
      const bucket = stepOutcome(step);
      if (bucket in outcomes) outcomes[bucket]++;
    }
    outcomes.published = db.prepare(`SELECT count(*) AS count FROM runs
      WHERE mode='apply' AND finished_at>=? AND finished_at<? AND json_extract(report,'$.online')=1`)
      .get(begin, end).count;
    return outcomes;
  }
  function latestStep(key) {
    const row = db.prepare('SELECT s.result FROM steps s WHERE s.key=? ORDER BY s.run_id DESC LIMIT 1').get(key);
    return decode(row?.result, null);
  }
  function stepHistory(keys, limit = 84) {
    const selectHistory = db.prepare(`SELECT s.result,s.run_id AS runId,r.mode,r.trigger,r.planned_at AS plannedAt
      FROM steps s JOIN runs r ON r.id=s.run_id WHERE s.key=? ORDER BY s.run_id DESC LIMIT ?`);
    return keys.flatMap(key => selectHistory.all(key, limit).map(({ result, ...meta }) => ({ ...decode(result, {}), ...meta })))
      .sort((left, right) => right.runId - left.runId);
  }
  return { close: () => db.close(), transaction, setting, set, row, forKey, get, active, queue, finish,
    schedule, manual, claim, recover, togglePause, requestCancel, addLog, recordStep, updateReport, getSteps, detail, list,
    totals, latestSuccess, latestPublished, dayOutcomes, latestStep, stepHistory };
}
