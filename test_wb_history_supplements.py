import unittest

from wb_history_supplements import BASE, OFFICIAL, ROOT, catalog_from, marker, merge_rows, read, validate


class HistorySupplementTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ships = {str(x['id']): x for x in catalog_from(ROOT)['ships']}
        cls.offers = read(ROOT / BASE)['offers']
        cls.normal = next(r for r in cls.offers if r['type'] == 'CCU' and r.get('supplement_file'))
        cls.warbond = next(r for r in cls.offers if r['type'] == 'WB' and r.get('supplement_file'))

    def test_real_tables_retain_old_records_and_keep_one_ledger(self):
        self.assertTrue(any(r['sale_date'] < '2025-01-01' for r in self.offers))
        self.assertEqual(len({marker(r) for r in self.offers}), len(self.offers))
        self.assertEqual(read(ROOT / OFFICIAL)['historicalOffers'], self.offers)

    def test_source_batches_and_default_observed_window_use_record_dates(self):
        history = read(ROOT / BASE)
        review = read(ROOT / OFFICIAL)['history_review']
        batches = history['acquisition_batches']
        self.assertEqual(batches, review['acquisition_batches'])
        for batch in batches:
            dates = [r['sale_date'] for r in self.offers if r.get('acquired_at') == batch['acquired_at']
                     and r.get('checked_at') == batch['checked_at']]
            self.assertEqual(batch['dated_pairs'], len(dates))
            self.assertEqual(batch['observed_sale_window'], {'start': min(dates), 'end': max(dates)})
        self.assertEqual(sum(b['dated_pairs'] for b in batches), len(self.offers))
        dates = [r['sale_date'] for r in self.offers if review['requested_start'] <= r['sale_date'] <= review['requested_end']]
        self.assertEqual(review['dated_pairs_in_requested_window'], len(dates))
        self.assertEqual(review['default_observed_sale_window'], {'start': min(dates), 'end': max(dates)})
        self.assertEqual(history['default_observed_sale_window'], review['default_observed_sale_window'])

    def test_regular_price_never_impersonates_a_warbond(self):
        self.assertIsNone(validate(self.normal, self.ships))
        self.assertIsNotNone(validate({**self.normal, 'type': 'WB'}, self.ships))
        self.assertIsNotNone(validate({**self.normal, 'wb_upgrade_value_at_sale': 225}, self.ships))
        self.assertIsNotNone(validate({**self.warbond, 'type': 'CCU'}, self.ships))

    def test_near_matches_and_derived_or_live_quotes_are_rejected(self):
        self.assertIsNone(validate(self.warbond, self.ships))
        for change in ({'from_name': 'different variant'}, {'availableNow': True},
                       {'sale_date': '2025-02-30'}, {'price_is_arithmetic_only': True},
                       {'price': self.warbond['price'] + 1}):
            with self.subTest(change=change):
                self.assertIsNotNone(validate({**self.warbond, **change}, self.ships))

    def test_rebuild_keeps_accepted_manual_and_earlier_quotes(self):
        old = next(r for r in self.offers if r['sale_date'] < '2025-01-01')
        docs = [('current-reviewed-manual.json', [self.warbond, self.normal])]
        rebuilt, rejected = merge_rows([old], [self.normal], docs, self.ships)
        repeated, _ = merge_rows([old], rebuilt, docs, self.ships)
        self.assertFalse(rejected)
        self.assertEqual(len(rebuilt), 3)
        self.assertEqual(rebuilt, repeated)
        self.assertIn(self.normal, repeated)

    def test_new_batches_use_their_review_date_without_overwriting_same_type(self):
        sale = {**self.warbond, 'sale_date': '2026-11-09'}
        regular = {**sale, 'type': 'CCU', 'wb_upgrade_value_at_sale': None,
                   'price': sale['to_msrp_at_sale'] - sale['from_msrp_at_sale']}
        conflict = {**sale, 'wb_upgrade_value_at_sale': sale['wb_upgrade_value_at_sale'] - 1,
                    'price': sale['price'] - 1}
        docs = [('new-batch.json', [sale, regular, conflict])]
        offers, rejected = merge_rows([], [], docs, self.ships, {'new-batch.json': '2026-11-12'})
        self.assertEqual({row['type']: row['price'] for row in offers},
                         {'WB': sale['price'], 'CCU': regular['price']})
        self.assertEqual(len(rejected), 1)
        self.assertIn('冲突', rejected[0]['reason'])
        offers, rejected = merge_rows([], [], docs, self.ships, {'new-batch.json': '2026-11-08'})
        self.assertFalse(offers)
        self.assertEqual(len(rejected), 3)
