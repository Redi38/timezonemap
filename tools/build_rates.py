#!/usr/bin/env python3
"""Writes site/rates.<hash>.json (see data_files.py): one day's exchange rates, for the converter on the Currencies map.

The rates are a snapshot taken here, not fetched by the page: nothing is sent to a third party when someone uses the site, and the
page needs no API key.  Sources are tried in order until one gives a usable answer (all free, no key):
    ExchangeRate-API   https://open.er-api.com/v6/latest/USD            (asks for a credit: the page shows the source's name)
    currency-api       https://github.com/fawazahmed0/exchange-api      (served from two CDNs)
Only the currencies on the Currencies map (the "c" table of site/currencies.<hash>.json) are kept.  Run:
    python3 tools/build_rates.py        (add --check to fetch and report without writing)

The build stops without touching the old file when a source's answer has the wrong shape, lacks the US dollar, or has rates for
fewer than 80% of the currencies on the map, so a broken source can never replace good rates with bad ones.

Format: {"v":1, "d": "2026-12-18" (the day the source calculated them), "s": source name,
         "r": {code: units of that currency per US dollar, ...}}      the US dollar itself is 1
"""

import json
import os
import sys
import urllib.request
from datetime import datetime, timezone

from data_files import SITE, publish, read_manifest

MIN_SHARE = 0.8  # of the currencies on the map that a source must have a rate for
LOW, HIGH = 1e-5, 1e8  # a rate outside this is a mistake in the source (the weakest currencies are near 1e5 per dollar)


def parse_er_api(doc):
    """open.er-api.com: {"result":"success", "time_last_update_unix":..., "rates":{"USD":1,"EUR":0.85,...}} -> (date, {CODE: rate})"""
    if doc.get('result') != 'success':
        raise ValueError('result is not "success"')
    day = datetime.fromtimestamp(int(doc['time_last_update_unix']), timezone.utc).date().isoformat()
    return day, {str(k).upper(): v for k, v in doc['rates'].items()}


def parse_currency_api(doc):
    """fawazahmed0/currency-api: {"date":"2026-12-18", "usd":{"eur":0.85,...}} -> (date, {CODE: rate})"""
    day = str(doc['date'])
    datetime.strptime(day, '%Y-%m-%d')
    return day, {str(k).upper(): v for k, v in doc['usd'].items()}


SOURCES = [
    ('ExchangeRate-API', 'https://open.er-api.com/v6/latest/USD', parse_er_api),
    ('currency-api', 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', parse_currency_api),
    ('currency-api', 'https://latest.currency-api.pages.dev/v1/currencies/usd.json', parse_currency_api),
]


def wanted_codes():
    with open(os.path.join(SITE, read_manifest()['currencies.json']), encoding='utf-8') as fh:
        return set(json.load(fh)['c'])


def keep(rates, wanted):
    """The usable rates of the wanted currencies: {code: float}.  Raises ValueError when the answer cannot be trusted."""
    good = {}
    for code in wanted:
        v = rates.get(code)
        if isinstance(v, (int, float)) and not isinstance(v, bool) and LOW < v < HIGH:
            good[code] = float(f'{v:.8g}')
    if good.get('USD') != 1.0:
        raise ValueError('the US dollar is missing or is not 1')
    if len(good) < MIN_SHARE * len(wanted):
        raise ValueError(f'only {len(good)} of {len(wanted)} currencies have a rate')
    return good


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'timezonemap-build/1.0 (+https://github.com/Redi38/timezonemap)'})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def get_rates(wanted):
    """(source name, date, {code: rate}) from the first source that works."""
    problems = []
    for name, url, parse in SOURCES:
        try:
            day, rates = parse(fetch(url))
            return name, day, keep(rates, wanted)
        except Exception as e:  # network, JSON, shape, sanity: all mean "try the next one"
            problems.append(f'{name} ({url}): {e!r}')
    sys.exit('No source gave usable rates:\n  ' + '\n  '.join(problems))


def render(source, day, rates):
    dump = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
    return (
        '{"v":1,"d":' + dump(day) + ',"s":' + dump(source) + ',"r":{\n' + ',\n'.join(f'{dump(c)}:{dump(rates[c])}' for c in sorted(rates)) + '\n}}\n'
    )


def main():
    wanted = wanted_codes()
    source, day, rates = get_rates(wanted)
    text = render(source, day, rates)
    print(
        f'{source}, {day}: {len(rates)} of {len(wanted)} currencies, missing: {", ".join(sorted(wanted - set(rates))) or "none"}, {len(text)} bytes'
    )
    if '--check' in sys.argv:
        return
    print('->', publish('rates.json', text))


if __name__ == '__main__':
    main()
