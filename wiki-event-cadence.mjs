const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const iae2956 = {
  label: 'IAE 2956',
  source: 'https://robertsspaceindustries.com/en/community/devtracker',
  firstDate: '2026-11-13',
  lastDate: '2026-11-27',
};

// The announced dates define a polling window, independent of the venue's opening hour.
const opens = Date.parse(iae2956.firstDate + 'T00:00:00Z');
const closes = Date.parse(iae2956.lastDate + 'T00:00:00Z') + DAY;
const stages = [
  {until: opens - 2 * DAY, phase:'regular', versionMs:6 * HOUR, newsMs:10 * MINUTE},
  {until: opens, phase:'warmup', versionMs:HOUR, newsMs:5 * MINUTE},
  {until: opens + DAY, phase:'opening', versionMs:30 * MINUTE, newsMs:5 * MINUTE},
  {until: closes, phase:'event', versionMs:HOUR, newsMs:5 * MINUTE},
  {until: closes + DAY, phase:'cooldown', versionMs:3 * HOUR, newsMs:10 * MINUTE},
  {until: Infinity, phase:'regular', versionMs:6 * HOUR, newsMs:10 * MINUTE},
];

export function wikiEventCadence(now = Date.now()) {
  const {until, phase, versionMs, newsMs} = stages.find(stage => now < stage.until) ?? stages.at(-1);
  return {phase, versionMs: Math.min(versionMs, Math.max(MINUTE, until - now)), newsMs};
}

export function refreshRetryAfter(value, now) {
  if (!value) return 0;
  const text = value.trim();
  if (/^\d+$/.test(text)) {
    const ms = Number(text) * 1000;
    return Number.isFinite(ms) ? ms : 0;
  }
  return Math.max(0, Date.parse(text) - now) || 0;
}
