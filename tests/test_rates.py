"""The exchange-rate builder (tools/build_rates.py): reading each source's answer and refusing answers that cannot be trusted.

No network: the sources' answers are written out here in the shape they have.  Run from the repo root:  python3 -m unittest discover tests
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import build_rates as br  # noqa: E402

WANTED = {'USD', 'EUR', 'UAH', 'JPY', 'GBP'}


class Parse(unittest.TestCase):
    def test_er_api(self):
        doc = {'result': 'success', 'time_last_update_unix': 1797552000, 'rates': {'USD': 1, 'EUR': 0.85, 'uah': 41.2}}
        day, rates = br.parse_er_api(doc)
        self.assertEqual(day, '2026-12-18')
        self.assertEqual(rates, {'USD': 1, 'EUR': 0.85, 'UAH': 41.2})  # codes upper-cased

    def test_er_api_error_answer(self):
        with self.assertRaises(ValueError):
            br.parse_er_api({'result': 'error', 'error-type': 'quota-reached'})

    def test_currency_api(self):
        day, rates = br.parse_currency_api({'date': '2026-12-18', 'usd': {'usd': 1, 'eur': 0.85}})
        self.assertEqual((day, rates), ('2026-12-18', {'USD': 1, 'EUR': 0.85}))

    def test_currency_api_bad_date_or_shape(self):
        with self.assertRaises(ValueError):
            br.parse_currency_api({'date': 'yesterday', 'usd': {}})
        with self.assertRaises(KeyError):
            br.parse_currency_api({'date': '2026-12-18'})


class Keep(unittest.TestCase):
    good = {'USD': 1, 'EUR': 0.85, 'UAH': 41.2345678912, 'JPY': 155.5, 'GBP': 0.74, 'BTC': 1e-5, 'XXX': 3}

    def test_keeps_only_wanted_currencies_with_short_numbers(self):
        got = br.keep(self.good, WANTED)
        self.assertEqual(set(got), WANTED)
        self.assertEqual(got['UAH'], 41.234568)

    def test_refuses_without_the_dollar(self):
        with self.assertRaises(ValueError):
            br.keep({**self.good, 'USD': 0.99}, WANTED)
        with self.assertRaises(ValueError):
            br.keep({k: v for k, v in self.good.items() if k != 'USD'}, WANTED)

    def test_refuses_when_too_many_are_missing(self):
        with self.assertRaises(ValueError):
            br.keep({'USD': 1, 'EUR': 0.85}, WANTED)

    def test_drops_nonsense_rates(self):
        wanted = {f'C{i:02d}' for i in range(30)} | {'USD'}
        rates = {c: 2.0 for c in wanted} | {'USD': 1, 'C00': 0, 'C01': -3, 'C02': float('nan'), 'C03': 1e12, 'C04': True, 'C05': 'x'}
        got = br.keep(rates, wanted)
        self.assertFalse({'C00', 'C01', 'C02', 'C03', 'C04', 'C05'} & set(got))
        self.assertEqual(len(got), 25)


class Render(unittest.TestCase):
    def test_format(self):
        text = br.render('ExchangeRate-API', '2026-12-18', {'USD': 1.0, 'EUR': 0.85})
        self.assertEqual(text, '{"v":1,"d":"2026-12-18","s":"ExchangeRate-API","r":{\n"EUR":0.85,\n"USD":1.0\n}}\n')
        import json

        self.assertEqual(json.loads(text)['r']['EUR'], 0.85)


if __name__ == '__main__':
    unittest.main()
