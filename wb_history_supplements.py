"""Merge reviewed, dated CCU quotations without treating tiers as pair quotes."""
from datetime import date
import json
import math
import os
from pathlib import Path
import sqlite3
import tempfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
SOURCE_DIR = Path('sources/wb-2025-review-20261105')
SUPPLEMENT_DIR = Path('sources/wb-history-supplements')
REVIEW_START, REVIEW_END = '2025-01-01', '2026-11-05'
BASE = Path('sources/wb-history.json')
OFFICIAL = Path('sources/ccu-official-review.json')
AUDIT = SOURCE_DIR / 'merge-audit.json'
CONTEXT = SOURCE_DIR / 'price-context.json'
ACCEPTED_STATUS = {'candidate_exact_pair', 'candidate_normal_historical_only', 'candidate_corroborated_purchase'}
REVIEW_METHOD = ('首批使用 2026-11-03 取得的公开活动报价摘录，2026-11-04 复核时部分原站返回 403。'
                 '2026-11-05 补录逐日活动表和同日报价或买家记录，并核对准确型号、单次升级费和报价日期。'
                 '各批记录保留实际采集与核验日期。')


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def catalog_from(root):
    with sqlite3.connect((root / 'storage/library.sqlite').as_uri() + '?mode=ro', uri=True) as db:
        return json.loads(db.execute("SELECT value FROM ccu WHERE key='catalog'").fetchone()[0])


def write(path, value):
    with tempfile.NamedTemporaryFile('w', dir=path.parent, encoding='utf-8', newline='\n', delete=False) as output:
        tmp = Path(output.name)
        json.dump(value, output, ensure_ascii=False, indent=2)
        output.write('\n')
    try:
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def marker(row):
    return (*quote_identity(row), row['price'])


def quote_identity(row):
    return (str(row['from']), str(row['to']), row['sale_date'], row['type'], row.get('currency', 'USD'))


def numeric(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def valid_date(value):
    try:
        return isinstance(value, str) and date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False


def validate(row, ships, reviewed_through=REVIEW_END):
    status = row.get('review_status')
    if status is not None and status not in ACCEPTED_STATUS:
        return '需要人工复核或交叉证据'
    if row.get('kind') != 'history' or row.get('type') not in {'WB', 'CCU'} or row.get('isUpgrade') is not True:
        return '非明确历史升级报价'
    if row.get('price_is_arithmetic_only') or row.get('availableNow') is not False or row.get('currency') != 'USD':
        return '推算价格、当前在售或非 USD'
    observed = row.get('sale_date')
    if not valid_date(observed) or not REVIEW_START <= observed <= reviewed_through or not row.get('date_basis'):
        return '缺少可验证的报价日期'
    src, dest = (ships.get(str(row.get(k))) for k in ('from', 'to'))
    if (not src or not dest or src == dest or src['name'].strip() != (row.get('from_name') or '').strip()
            or dest['name'].strip() != (row.get('to_name') or '').strip()):
        return '准确型号名称或 ID 不匹配'
    u = urlsplit(row.get('source_url') or '')
    if u.scheme != 'https' or not u.hostname or not (row.get('evidence_row') or row.get('source_evidence_id')) or not row.get('verification'):
        return '来源、核对标记或证据行缺失'
    start, end, fee = (row.get(k) for k in ('from_msrp_at_sale', 'to_msrp_at_sale', 'price'))
    if not all(map(numeric, (start, end, fee))) or not start < end < 1000:
        return '当时船体原价或费用不符合升级条件'
    if row['type'] == 'WB':
        tier = row.get('wb_upgrade_value_at_sale')
        if not numeric(tier) or not start < tier < end or abs(tier - start - fee) > .001:
            return 'WB 档位和单次升级费不符'
    elif row.get('wb_upgrade_value_at_sale') is not None or abs(end - start - fee) > .001:
        return '普通 CCU 混入 WB 档位或费用不等于当时普通差额'
    return None


def merge_rows(base, previous, documents, ships, review_dates=None):
    result = {}
    known_quotes = {}
    # Existing accepted observations (including runtime refresh) retain identity and metadata.
    for row in [*previous, *base]:
        result.setdefault(marker(row), row)
        known_quotes.setdefault(quote_identity(row), row)
    rejected = []
    for source, candidates in documents:
        reviewed_through = (review_dates or {}).get(source, REVIEW_END)
        for row in candidates:
            reason = validate(row, ships, reviewed_through)
            prior_quote = known_quotes.get(quote_identity(row)) if reason is None else None
            if prior_quote and marker(row) not in result:
                reason = '同日同类型报价与保留记录冲突'
            if reason:
                rejected.append({'id': row.get('id'), 'reason': reason, 'source': source})
                continue
            item = {**row, 'availableNow': False, 'requires_existing_historical_package': True,
                    'supplement_file': source}
            item.setdefault('quantity', None)
            if source.endswith('/broad-candidates.json'):
                # These reports substantiate one observed quote, not inventory or tax treatment.
                item.update(quantity=None, taxIncluded=None)
            result.setdefault(marker(row), item)
            known_quotes.setdefault(quote_identity(row), item)
    return sorted(result.values(), key=lambda row: (row['sale_date'], row['from'], row['to'], row['type'], row['price'])), rejected


def current_catalog_reference_only(offers, ships):
    retained = []
    for row in offers:
        origin, target = (ships.get(str(row[k]), {}).get('msrp', 0) for k in ('from', 'to'))
        if not 0 < origin < target:
            reason = '当前目录缺少有效标准价值，或该方向已不再升值'
        elif row['type'] == 'WB' and row['price'] > round(target - origin, 2):
            reason = '历史 WB 升级费高于当前目录普通差额'
        else:
            continue
        retained.append({'id': row['id'], 'from': row['from_name'], 'to': row['to_name'], 'reason': reason})
    return retained


def observed_sale_window(rows):
    dates = [row['sale_date'] for row in rows]
    return {'start': min(dates, default=None), 'end': max(dates, default=None)}


def acquisition_batches(offers):
    batches = {}
    for row in offers:
        key = (row.get('acquired_at'), row.get('checked_at'))
        batch = batches.setdefault(key, [])
        batch.append(row)
    return [{'acquired_at': acquired, 'checked_at': checked, 'dated_pairs': len(rows),
             'observed_sale_window': observed_sale_window(rows)}
            for (acquired, checked), rows in sorted(batches.items(), key=lambda entry: tuple(d or '' for d in entry[0]))]


def sync(root=ROOT, *, rebuilt=None, catalog=None):
    base_path, official_path = root / BASE, root / OFFICIAL
    prior = read(base_path) if base_path.exists() else {'offers': []}
    base = prior if rebuilt is None else rebuilt
    folder = root / SOURCE_DIR
    broad = read(folder / 'broad-candidates.json')
    targeted = read(folder / 'targeted-candidates.json')
    docs = [(str(SOURCE_DIR / 'broad-candidates.json').replace('\\', '/'), broad['offers']),
            (str(SOURCE_DIR / 'targeted-candidates.json').replace('\\', '/'), targeted['ilw_exact_pairs'] + targeted['targeted_pairs'])]
    review_dates = {}
    pending_leads = []
    for supplement in sorted((root / SUPPLEMENT_DIR).glob('*.json')):
        batch = read(supplement)
        check_date = batch['checked_at']
        if not valid_date(check_date) or check_date < REVIEW_START or check_date > date.today().isoformat():
            raise ValueError(f'Invalid review date in {supplement.name}')
        source = supplement.relative_to(root).as_posix()
        review_dates[source] = check_date
        docs.append((source, batch['offers']))
        pending_leads.extend(batch.get('pending', []))
    ships = {str(x['id']): x for x in (catalog or catalog_from(root))['ships']}
    official = read(official_path)
    offers, rejected = merge_rows(base['offers'], prior['offers'] + official.get('historicalOffers', []),
                                  docs, ships, review_dates)
    checked_through = max([REVIEW_END, *review_dates.values()])
    check = max(checked_through, base.get('checked_at', ''), prior.get('checked_at', ''))
    baseline = read(root / 'work/wb-sync-ui-before-20261105' / BASE) if (root / 'work/wb-sync-ui-before-20261105' / BASE).exists() else None
    selected = [r for r in offers if REVIEW_START <= r['sale_date'] <= check]
    audit = {'checked_at': checked_through, 'requested_window': {'start': REVIEW_START, 'end': check},
             'historical_total': len(offers), 'within_default_window': len(selected),
             'retained_before_window': len(offers) - len(selected),
             'warbond_total': sum(r['type'] == 'WB' for r in offers),
             'ordinary_total': sum(r['type'] == 'CCU' for r in offers),
             'supplement_pairs': sum('supplement_file' in r for r in offers),
             'prior_backup_total': len(baseline['offers']) if baseline else None,
             'increase_over_prior_backup': len(offers) - len(baseline['offers']) if baseline else None,
             'reference_only_in_current_catalog': current_catalog_reference_only(offers, ships),
             'candidate_count': sum(len(rows) for _, rows in docs), 'rejected': rejected,
             'supplement_reviews': review_dates, 'pending_leads': pending_leads,
             'distinct_dated_observations': len({r['sale_date'] for r in selected}),
             'coverage': '已核对有明确配对和费用的活动样本；没有完整官方历史，观察日期不一定是首次开售日。'}
    pending = {}
    active_ids = {row.get('id') for row in offers}
    for item in [*prior.get('pending', []), *base.get('pending', []), *rejected, *pending_leads]:
        item_id = item.get('id')
        if item_id not in active_ids:
            pending.setdefault(item_id or json.dumps(item, sort_keys=True), item)
    observed = observed_sale_window(offers)
    observed_default = observed_sale_window(selected)
    batches = acquisition_batches(offers)
    out = {**base, 'window': {'start': observed['start'], 'end': check}, 'checked_at': check,
           'default_history_start': REVIEW_START, 'offers': offers, 'review_method': REVIEW_METHOD,
           'observed_sale_window': observed, 'default_observed_sale_window': observed_default,
           'acquisition_batches': batches,
           'scope': '历史 WB 与普通 CCU 按原类型归档。默认浏览自 2025-01-01 起，旧记录保留；并非全量。',
           'pending': list(pending.values())}
    official['historicalOffers'] = offers
    official['history_review'] = {**official.get('history_review', {}), 'coverage': audit['coverage'],
          'requested_start': REVIEW_START, 'requested_end': check, 'dated_pairs': len(offers),
          'dated_pairs_in_requested_window': len(selected), 'observed_sale_window': observed,
          'default_observed_sale_window': observed_default, 'acquisition_batches': batches,
          'review_method': REVIEW_METHOD,
          'actual_checked_at': check, 'price_basis': '明确起止型号的历史升级费，普通 CCU 和 WB 分开；非整船价格',
          'source_urls': sorted({r['source_url'] for r in offers})}
    evidence = read(folder / 'broad-evidence.json')
    context = {'checked_at': REVIEW_END, 'scope': '船体原价变化和目标档位观察；此文件不提供可用于规划的报价。',
               'price_changes': evidence['price_changes'], 'target_tiers': evidence['target_tiers'],
               'event_notes': evidence['event_notes'], 'standalone': evidence['standalone'], 'gaps': evidence['gaps']}
    extra = folder / 'targeted-evidence.json'
    if extra.exists():
        context['targeted_evidence_file'] = str(SOURCE_DIR / extra.name).replace('\\', '/')
        ext = read(extra)
        for source in ext['sources']:
            if source['id'] != 'alien2025-ccu-target-values':
                continue
            for tier in source['facts']:
                context['target_tiers'].append({'target': tier['to'], 'source': source['title'],
                    'source_url': source['url'], 'event_year': source['event_year'], 'checked_at': source['checked_at'],
                    'wb_upgrade_value_usd': tier['wb_target_value_usd'], 'discount_usd': tier['discount_usd'],
                    'taxIncluded': tier['taxIncluded'], 'price_kind': 'target_tier_only',
                    'sale_date': None, 'from': None, 'fee_usd': None})
    for dest, data in ((base_path, out), (official_path, official), (root / AUDIT, audit), (root / CONTEXT, context)):
        write(dest, data)
    return audit


if __name__ == '__main__':
    print(json.dumps(sync(), ensure_ascii=True))
