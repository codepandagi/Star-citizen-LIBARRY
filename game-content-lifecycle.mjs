import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const destinations = new Set(['ships', 'items', 'missions', 'blueprints', 'versions']);
const channelLabels = {
 PTU: {zh: 'PTU 测试', en: 'PTU testing'},
 LIVE: {zh: '已进入正式服', en: 'Released on LIVE'}
};
const nonempty = value => typeof value === 'string' && value.trim() === value && value.length > 0;

function isHttps(url){
 if (!nonempty(url)) return false;
 try {
  const parsed = new URL(url);
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
 } catch {
  return false;
 }
}

function isCheckedDate(value){
 if (!nonempty(value) || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value) || !Number.isFinite(Date.parse(value))) return false;
 const date = value.slice(0, 10);
 return new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
}

function checkObservation(observation, key){
 const match = typeof observation?.build === 'string' && /^(?:\d+\.){1,2}\d+-(PTU|LIVE)\.(\d+)$/.exec(observation.build);
 if (!match || match[1] !== observation.channel || !nonempty(observation.identity)
  || !isCheckedDate(observation.checked_at)
  || !isHttps(observation.source_url) || typeof observation.verified !== 'boolean') {
  throw new TypeError(`Invalid lifecycle observation for ${key}`);
 }
 if (observation.href !== undefined &&
  (typeof observation.href !== 'string' || !/^\/(?:entry|updates|tasks|industry\/recipe)\/[a-z0-9-]+$/.test(observation.href))) {
  throw new TypeError(`Invalid lifecycle observation link for ${key}`);
 }
 if ((observation.note !== undefined || observation.note_en !== undefined) &&
  (!nonempty(observation.note) || !nonempty(observation.note_en))) {
  throw new TypeError(`Invalid bilingual lifecycle observation note for ${key}`);
 }
}

export function validateGameContentLifecycle(data){
 if (!Array.isArray(data?.entries)) throw new TypeError('Lifecycle data requires an entries array');
 const keys = new Set();
 for (const entry of data.entries){
  if (!nonempty(entry?.key) || keys.has(entry.key) || !nonempty(entry.title) || !nonempty(entry.title_en)
   || !Array.isArray(entry.destinations) || !entry.destinations.length
   || !entry.destinations.every(destination => destinations.has(destination))
   || !Array.isArray(entry.observations) || !entry.observations.length
   || (entry.identity !== undefined && !nonempty(entry.identity))) {
   throw new TypeError(`Invalid or duplicate lifecycle entry ${entry?.key ?? ''}`);
  }
  keys.add(entry.key);
  for (const observation of entry.observations) checkObservation(observation, entry.key);
 }
 return data.entries;
}

export function readGameContentLifecycle(root = fileURLToPath(new URL('.', import.meta.url))){
 const source = path.join(root, 'sources', 'game-content-lifecycle.json');
 try {
  return validateGameContentLifecycle(JSON.parse(fs.readFileSync(source, 'utf8')));
 } catch (error){
  if (error.code === 'ENOENT') return [];
  throw error;
 }
}

function compareBuilds(a, b){
 const buildNumber = row => Number(row.build.split('.').at(-1));
 return buildNumber(a) - buildNumber(b) || Date.parse(a.checked_at) - Date.parse(b.checked_at);
}

export function filterGameContentLifecycle(entries, {destination, channel, build, language = 'zh'} = {}){
 const english = language === 'en';
 const results = [];
 for (const entry of entries){
  if (destination && !entry.destinations.includes(destination)) continue;
  const verified = entry.observations.filter(row => row.verified === true).sort(compareBuilds);
  const firstTest = verified.find(row => row.channel === 'PTU');
  const identity = entry.identity ?? firstTest?.identity ?? verified[0]?.identity;
  const matching = verified.filter(row => row.identity === identity);
  const tested = matching.filter(row => row.channel === 'PTU');
  const released = matching.filter(row => row.channel === 'LIVE' && (!tested.length || compareBuilds(row, tested[0]) >= 0));
  const visible = build ? [...tested, ...released].sort(compareBuilds).findLast(row => row.build === build)
   : released.at(-1) ?? tested.at(-1);
  if (!visible || (channel && channel !== visible.channel)) continue;
  const labels = channelLabels[visible.channel];
  results.push({
   ...entry,
   href: visible.href ?? entry.href,
   note: visible.note ?? entry.note,
   note_en: visible.note_en ?? entry.note_en,
   channel: visible.channel,
   build: visible.build,
   source_url: visible.source_url,
   checked_at: visible.checked_at,
   identity,
   label: labels.zh,
   label_en: labels.en,
   display_title: english ? entry.title_en : entry.title,
   display_label: english ? labels.en : labels.zh,
   promoted: visible.channel === 'LIVE' && tested.length > 0
  });
 }
 return results;
}
