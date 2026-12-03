import {calculateSubscriptionPlan, dateParts, localDate, localTime, shiftMonth, validateCatalog} from './subscription-model.js';

const html = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const short = date => date.slice(5).replace('-', '/');
const pair = (zh,en) => [zh,en];
const copy = {
  title:pair('订阅礼物时间窗','Subscriber gift window'),
  intro:pair('查看每月订阅礼物，试算一个月订阅能否覆盖连续两期。','Browse monthly subscriber gifts and see whether one month can cover two issues.'),
  loading:pair('正在读取订阅资料…','Loading subscriber gifts…'),
  unavailable:pair('暂时无法读取订阅资料。','Subscriber gift data is temporarily unavailable.'),
  retry:pair('重试','Retry'),
  previous:pair('上一个月','Previous month'),
  next:pair('下一个月','Next month'),
  window:pair('建议开通窗口','Suggested start window'),
  noWindow:pair('暂无稳妥窗口','No full-day window'),
  estimated:pair('预计','Projected'),
  confirmed:pair('已确认','Confirmed'),
  dateOnly:pair('时刻待确认','Time unconfirmed'),
  upcomingWindow:pair('窗口未到','Window upcoming'),
  activeWindow:pair('当前在窗口内','Window active'),
  endedWindow:pair('本期窗口已结束','Window ended'),
  betweenWindow:pair('等待下一段窗口','Between windows'),
  current:pair('本期','This issue'),
  upcoming:pair('下期','Next issue'),
  closed:pair('资格已截止','Eligibility closed'),
  upcomingGifts:pair('资格尚未开放','Eligibility upcoming'),
  opening:pair('开放日 · 时刻待确认','Opening day · time unconfirmed'),
  open:pair('资格已开放','Eligibility open'),
  openDate:pair('资格开放','Eligibility opens'),
  cutoff:pair('资格截止','Eligibility cutoff'),
  unknown:pair('礼物信息待确认','Gifts to be announced'),
  missingImage:pair('图片暂不可用','Image unavailable'),
  details:pair('展开日期与覆盖试算','Calendar and coverage calculator'),
  calendar:pair('开通日期','Start date'),
  coverage:pair('两期覆盖试算','Two-issue coverage'),
  clock:pair('北京时间（UTC+8）','Beijing time (UTC+8)'),
  windowDay:pair('建议日期','Suggested date'),
  today:pair('今天','Today'),
  partial:pair('部分时段','Partial day'),
  critical:pair('临界，需核对','Timing needs verification'),
  startDate:pair('开通日期','Start date'),
  startTime:pair('开通时间','Start time'),
  start:pair('订阅生效','Subscription starts'),
  nextOpen:pair('下期资格开放','Next issue opens'),
  nextEstimated:pair('下期预计开放','Next issue projected to open'),
  end:pair('估算到期','Estimated expiry'),
  eligible:pair('预计可覆盖连续两期','Expected to cover both issues'),
  ineligible:pair('该开通时间未覆盖两期','This start time does not cover both issues'),
  validInput:pair('请选择本月有效的开通日期和时间。','Choose a valid start date and time in this month.'),
  checked:pair('资料核对','Data checked'),
  giftsTier:pair('礼物栏展示 Imperator 档的完整清单。','Gift lists show the full Imperator selection.'),
  terms:pair('到期按北京时间加一个日历月估算，以 RSI 账户显示为准。覆盖取决于资格开放时间。','Expiry is estimated by adding one calendar month in Beijing time. Check your RSI account for the actual expiry. Coverage depends on when eligibility opens.'),
};
const reasonEn = {
  invalidExpiry:'Expiry must be later than the start.',
  pastCutoff:'The start is at or after this issue’s cutoff.',
  afterNextOpen:'The start is later than the next opening.',
  beforeNextOpen:'The subscription expires at or before the next opening.',
  outsideNextOpenDay:'The subscription does not cover the next opening day.',
  checkNextOpen:'Check the next opening time and the actual expiry in your account.',
  checkCutoff:'Check this issue’s exact cutoff time.',
  coversNextOpen:'The subscription is expected to be active when the next issue opens.',
};
const windowKeys = {none:'noWindow',upcoming:'upcomingWindow',active:'activeWindow',ended:'endedWindow',between:'betweenWindow'};
const giftKeys = {closed:'closed',upcoming:'upcomingGifts',opening:'opening',open:'open'};

function officialUrl(value) {
  try {
    const url = new URL(value);
    if (url.origin === 'https://robertsspaceindustries.com' && !url.username && !url.password) return url.href;
  } catch {}
  return null;
}

function labelMonth(month, en) {
  const {year,month:number} = dateParts(month + '-01');
  return en ? new Intl.DateTimeFormat('en', {year:'numeric',month:'long',timeZone:'UTC'}).format(Date.UTC(year,number - 1,1))
    : year + '年' + number + '月';
}

function giftPanel(period, node, title, t, en) {
  const items = [...period.items].reverse().map(gift => {
    const image = /^\/subscription\/[a-z0-9-]+\.webp$/.test(gift.imagePath) ? gift.imagePath : null;
    const fallback = `<span class="subscription-missing"${image ? ' hidden' : ''}>${t('missingImage')}</span>`;
    const picture = (image ? '<img src="' + html(image) + '" alt="" loading="lazy" width="640" height="275">' : '') + fallback;
    const name = '<span class="subscription-gift-name">' + html(en ? gift.nameEn || gift.name : gift.name) + '</span>';
    const source = officialUrl(gift.sourceUrl);
    return '<li>' + (source ? '<a href="' + html(source) + '" target="_blank" rel="noreferrer">' + picture + name + '</a>'
      : '<div>' + picture + name + '</div>') + '</li>';
  }).join('');
  const status = period.known ? t(giftKeys[period.state]) : node.label + ' ' + t('openDate') + ' · ' + t(node.status === 'confirmed' ? 'confirmed' : 'estimated');
  return `<section class="subscription-gift-period">
    <h2>${title} · ${labelMonth(period.month,en)}</h2>
    <p class="subscription-gift-state">${html(status)}</p>
    ${items ? '<ul class="subscription-gifts">' + items + '</ul>' : '<p class="subscription-unknown">' + t('unknown') + '</p>'}
  </section>`;
}

function sourceNode(label, node, t) {
  const value = `<time datetime="${html(node.at || node.date)}">${html(node.label)}</time>`;
  const url = officialUrl(node.sourceUrl);
  return `<div class="subscription-source-node"><span>${label}</span>
    <strong>${url ? '<a href="' + html(url) + '" target="_blank" rel="noreferrer">' + value + '</a>' : value}</strong>
    <small>${t(node.status === 'confirmed' ? 'confirmed' : 'estimated')}${node.precision === 'date' ? ' · ' + t('dateOnly') : ''}</small>
  </div>`;
}

function calendar(plan, t, en) {
  const {year,month} = dateParts(plan.month + '-01');
  const leading = (new Date(Date.UTC(year,month - 1,1)).getUTCDay() + 6) % 7;
  const weekdays = en ? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] : ['一','二','三','四','五','六','日'];
  const cells = plan.calendar.days.map((day, index) => {
    const weekday = (leading + index) % 7;
    const range = plan.calendar.ranges.find(row => row.from <= day.date && row.to >= day.date);
    const cutoff = day.date === plan.current.cutoff.date;
    const today = day.date === plan.today;
    const partial = day.eligibility === 'partial';
    const critical = day.eligibility === 'critical';
    const marks = [
      range && 'in-window', range && (day.date === range.from || weekday === 0) && 'window-start',
      range && (day.date === range.to || weekday === 6) && 'window-end',
      partial && 'is-partial', critical && 'is-critical', today && 'is-today', cutoff && 'is-cutoff',
    ].filter(Boolean).join(' ');
    const context = [day.date, day.recommended && t('windowDay'), partial && t('partial'), critical && t('critical'), today && t('today'),
      cutoff && t('cutoff') + ' ' + (plan.current.cutoff.time || t('dateOnly'))].filter(Boolean).join(' · ');
    const selected = day.date === plan.example.startDate;
    const note = cutoff && plan.current.cutoff.time;
    return `<button type="button" class="subscription-day ${marks}" data-sub-date="${day.date}" aria-label="${html(context)}"
      aria-pressed="${selected}"${today ? ' aria-current="date"' : ''} title="${html(context)}"><span>${day.day}</span>
      ${note ? '<small aria-hidden="true">' + note + (en ? '' : ' 前') + '</small>' : ''}</button>`;
  }).join('');
  return `<div class="subscription-calendar">${weekdays.map(day => '<span class="subscription-weekday" aria-hidden="true">' + day + '</span>').join('')}
    ${'<span aria-hidden="true"></span>'.repeat(leading)}${cells}</div>
    <p class="subscription-legend"><span><i></i>${t('windowDay')}</span><span><i></i>${t('today')}</span>
      <span><i></i>${t('partial')}</span><span><i></i>${t('cutoff')}</span></p>`;
}

function coverage(plan, t, en) {
  const example = plan.example;
  const eventLabels = {start:t('start'),next:t(plan.next.opens.status === 'confirmed' ? 'nextOpen' : 'nextEstimated'),end:t('end')};
  const timeline = example.timeline.map(event => {
    const time = event.at ? localTime(Date.parse(event.at)) : t('dateOnly');
    return `<li class="subscription-event" data-event="${event.id}"><time datetime="${html(event.at || event.date)}">
      <strong>${short(event.date)}</strong><span>${html(time)}</span></time><span>${eventLabels[event.id]}</span></li>`;
  }).join('');
  const result = t(example.eligibility);
  return `<ol class="subscription-timeline">${timeline}</ol>
    <div class="subscription-result" data-eligibility="${example.eligibility}">
      <strong>${result}</strong><p>${html(en ? reasonEn[example.reasonCode] : example.reason)}</p>
    </div>`;
}

function mount(host, catalog, t, en) {
  const now = Date.now();
  const present = localDate(now).slice(0,7);
  const months = catalog.periods.map(period => period.month).sort();
  const first = [present, months[0]].filter(Boolean).sort()[0];
  const last = [shiftMonth(present,2), months.at(-1)].filter(Boolean).sort().at(-1);
  let plan;
  let expanded = false;

  function renderMonth(month, direction) {
    plan = calculateSubscriptionPlan(catalog, {month}, now);
    const window = plan.recommendation;
    const lastDay = plan.calendar.days.at(-1).date;
    const windowLabel = window.windows.length ? window.label : t('noWindow');
    host.innerHTML = `<div class="subscription-heading">
      <div><h1>${t('title')}</h1><p>${t('intro')}</p></div>
      <div class="subscription-month">
        <button type="button" data-sub-month="${plan.previousMonth}" data-direction="previous" aria-label="${t('previous')}" ${month <= first ? 'disabled' : ''}>‹</button>
        <strong>${labelMonth(month,en)}</strong>
        <button type="button" data-sub-month="${plan.nextMonth}" data-direction="next" aria-label="${t('next')}" ${month >= last ? 'disabled' : ''}>›</button>
      </div>
    </div>
    <div class="subscription-card">
      <div class="subscription-overview">
        <section class="subscription-window"><h2>${t('window')} <span>${t('estimated')}</span></h2>
          <p class="subscription-window-dates">${html(windowLabel)}</p>${window.state !== 'none' ? '<p>' + t(windowKeys[window.state]) + ' · ' + t('clock') + '</p>' : ''}</section>
        ${giftPanel(plan.gifts.current,plan.current.opens,t('current'),t,en)}
        ${giftPanel(plan.gifts.next,plan.next.opens,t('upcoming'),t,en)}
      </div>
      <details class="subscription-details" ${expanded ? 'open' : ''}>
        <summary>${t('details')}</summary>
        <div class="subscription-details-grid">
          <section class="subscription-calendar-panel"><h2>${t('calendar')}</h2>${calendar(plan,t,en)}
            <div class="subscription-source-nodes">
              ${sourceNode(t('openDate'),plan.current.opens,t)}${sourceNode(t('cutoff'),plan.current.cutoff,t)}
            </div>
          </section>
          <section class="subscription-calculator"><h2>${t('coverage')}</h2>
            <div class="subscription-inputs">
              <label>${t('startDate')}<input type="date" data-sub-start min="${month}-01" max="${lastDay}" value="${plan.example.startDate}" required></label>
              <label>${t('startTime')}<input type="time" data-sub-time value="${localTime(Date.parse(plan.example.startAt))}" step="60" required></label>
              <small>${t('clock')}</small>
            </div>
            <div class="subscription-coverage" aria-live="polite">${coverage(plan,t,en)}</div>
            <p class="subscription-terms">${t('terms')}</p>
          </section>
        </div>
      </details>
    </div>
    <p class="subscription-data-note">${t('giftsTier')}${plan.checkedOn ? ' ' + t('checked') + ' ' + html(plan.checkedOn) : ''}</p>`;
    if (direction) {
      const nav = host.querySelector('[data-direction="' + direction + '"]');
      (nav.disabled ? host.querySelector('[data-sub-month]:enabled') : nav)?.focus();
    }
  }

  function updateSelection(date, time) {
    const result = host.querySelector('.subscription-coverage');
    const dateInput = host.querySelector('[data-sub-start]');
    const timeInput = host.querySelector('[data-sub-time]');
    if (date < dateInput.min || date > dateInput.max || !timeInput.validity.valid) {
      result.textContent = t('validInput');
      return;
    }
    dateInput.value = date;
    const updated = calculateSubscriptionPlan(catalog, {month:plan.month,startAt:date + 'T' + time.slice(0,5) + ':00+08:00'}, now);
    result.innerHTML = coverage(updated,t,en);
    for (const day of host.querySelectorAll('[data-sub-date]')) day.setAttribute('aria-pressed', String(day.dataset.subDate === date));
  }

  host.addEventListener('error', event => {
    if (!event.target.matches?.('.subscription-gifts img')) return;
    event.target.hidden = true;
    event.target.nextElementSibling.hidden = false;
  },true);
  host.addEventListener('click', event => {
    const control = event.target.closest('[data-sub-month], [data-sub-date]');
    if (!control) return;
    if (control.dataset.subMonth) {
      expanded = host.querySelector('.subscription-details').open;
      renderMonth(control.dataset.subMonth,control.dataset.direction);
    } else {
      updateSelection(control.dataset.subDate,host.querySelector('[data-sub-time]').value);
    }
  });
  host.addEventListener('change', event => {
    if (!event.target.matches('[data-sub-start], [data-sub-time]')) return;
    updateSelection(host.querySelector('[data-sub-start]').value,host.querySelector('[data-sub-time]').value);
  });
  renderMonth(present);
}

export async function renderSubscription() {
  const app = document.querySelector('#app');
  const en = document.documentElement.lang === 'en';
  const t = key => copy[key][Number(en)];
  const host = document.createElement('section');
  host.className = 'subscription-page';
  app.replaceChildren(host);

  async function load() {
    host.innerHTML = '<h1>' + t('title') + '</h1><p role="status">' + t('loading') + '</p>';
    try {
      const response = await fetch('/subscription/periods.json');
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const catalog = validateCatalog(await response.json());
      if (host.isConnected) mount(host,catalog,t,en);
    } catch {
      if (!host.isConnected) return;
      host.innerHTML = '<h1>' + t('title') + '</h1><p role="alert">' + t('unavailable') + '</p><button type="button">' + t('retry') + '</button>';
      host.querySelector('button').addEventListener('click',load,{once:true});
    }
  }

  await load();
}
