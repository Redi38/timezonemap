#!/usr/bin/env python3
"""Writes site/city-names-<lang>.<hash>.json (see data_files.py): the names of the cities in cities.json in Ukrainian and Russian.

cities.json has English names only.  These files line up with its rows (entry i is the name of row i, "" when there is none), and
the page loads the one for the chosen language next to cities.json.  Two sources:

    python3 tools/build_city_names.py            GeoNames' alternate names (alternateNamesV2.zip, about 190 MB, downloaded once and
                                                 kept in the temp folder; --alt FILE uses a copy you already have).  Names are tagged
                                                 with their language there, so this covers nearly every city; a name marked
                                                 "preferred" wins, then a non-short one; historic and colloquial names are skipped.
    python3 tools/build_city_names.py --cldr     No download: the city names of the Unicode CLDR (via Babel), which exist for the
                                                 zone cities only (Moscow, Tokyo, Vienna, ... about 230 of 6,271 cities).

Run build_cities.py first (this script refuses to write when the rows no longer match site/cities.<hash>.json).
Format: {"v":1,"n":["Шанхай","","Шэньчжэнь", ...]}
"""

import io
import json
import os
import re
import sys
import tempfile
import unicodedata
import urllib.request
import zipfile

import geonamescache
from build_cities import select
from data_files import SITE, publish, read_manifest

LANGS = ('uk', 'ru')
ALT_URL = 'https://download.geonames.org/export/dump/alternateNamesV2.zip'
# Zone ids that CLDR (and so Babel) still knows by an older name, for the cities whose zone was renamed.
RENAMED = {
    'Europe/Kyiv': 'Europe/Kiev',
    'Asia/Kolkata': 'Asia/Calcutta',
    'Asia/Ho_Chi_Minh': 'Asia/Saigon',
    'Asia/Yangon': 'Asia/Rangoon',
    'Asia/Kathmandu': 'Asia/Katmandu',
    'America/Nuuk': 'America/Godthab',
    'Pacific/Chuuk': 'Pacific/Truk',
    'Pacific/Pohnpei': 'Pacific/Ponape',
    'Africa/Asmara': 'Africa/Asmera',
}


def plain(s):
    return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('_', ' ').replace('-', ' ').replace('’', "'").strip()


def pick_names(lines, wanted, langs=LANGS):
    """The name of each wanted city in each language from the lines of GeoNames' alternateNamesV2.txt.

    wanted: set of geonameids.  Returns {lang: {geonameid: name}}.  A line is
    id, geonameid, isolanguage, name, isPreferredName, isShortName, isColloquial, isHistoric, from, to (tab separated).
    """
    best = {lang: {} for lang in langs}
    for n, line in enumerate(lines):
        f = line.rstrip('\n').split('\t')
        if len(f) < 8 or f[2] not in best:
            continue
        gid = int(f[1]) if f[1].isdigit() else 0
        if gid not in wanted or not f[3] or f[6] == '1' or f[7] == '1':
            continue
        rank = (f[4] != '1', f[5] == '1', n)  # preferred first, then not short, then the file's order
        have = best[f[2]].get(gid)
        if have is None or rank < have[0]:
            best[f[2]][gid] = (rank, f[3].strip())
    return {lang: {gid: v[1] for gid, v in best[lang].items()} for lang in langs}


def open_alternates(path):
    """The lines of alternateNamesV2.txt from a .zip or a .txt."""
    if path.lower().endswith('.zip'):
        zf = zipfile.ZipFile(path)
        return io.TextIOWrapper(zf.open('alternateNamesV2.txt'), encoding='utf-8')
    return open(path, encoding='utf-8')


def download():
    path = os.path.join(tempfile.gettempdir(), 'alternateNamesV2.zip')
    if not os.path.exists(path):
        print('downloading', ALT_URL, '->', path, '(about 190 MB, once)', file=sys.stderr)
        req = urllib.request.Request(ALT_URL, headers={'User-Agent': 'timezonemap-build/1.0 (+https://github.com/Redi38/timezonemap)'})
        with urllib.request.urlopen(req, timeout=60) as resp, open(path + '.part', 'wb') as out:
            while chunk := resp.read(1 << 20):
                out.write(chunk)
        os.replace(path + '.part', path)
    return path


def cldr_names(rows):
    """{lang: {row index: name}} from the exemplar city names of the Unicode CLDR: the city a time zone is named after."""
    from babel import Locale

    en = Locale('en').time_zones
    loc = {lang: Locale(lang).time_zones for lang in LANGS}
    out = {lang: {} for lang in LANGS}
    for i, row in enumerate(rows):
        zone = RENAMED.get(row[4], row[4])
        if zone not in loc['uk'] or 'city' not in loc['uk'][zone]:
            continue
        english = en.get(zone, {}).get('city') or zone.split('/')[-1].replace('_', ' ')
        if plain(row[0]) != plain(english) and plain(row[6] if len(row) > 6 else '') != plain(english):
            continue
        for lang in LANGS:
            name = loc[lang].get(zone, {}).get('city')
            if name:
                out[lang][i] = name
    return out


def check_aligned(rows):
    """Stop unless site/cities.<hash>.json has exactly these rows: the names are matched to it by position."""
    with open(os.path.join(SITE, read_manifest()['cities.json']), encoding='utf-8') as fh:
        have = json.load(fh)['c']
    same = len(have) == len(rows) and all(a[:4] == b[:4] for a, b in zip(have, rows))
    if not same:
        sys.exit(
            'site/cities.<hash>.json does not match the cities this script selects (a different geonamescache?).\nRun tools/build_cities.py first.'
        )


def render(names, count):
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    return '{"v":1,"n":[\n' + ',\n'.join(dump(names.get(i, '')) for i in range(count)) + '\n]}\n'


def main():
    pairs = select(geonamescache.GeonamesCache())
    rows = [r for r, _ in pairs]
    check_aligned(rows)
    if '--cldr' in sys.argv:
        by_lang = cldr_names(rows)
    else:
        path = sys.argv[sys.argv.index('--alt') + 1] if '--alt' in sys.argv else download()
        ids = {gid: i for i, (_, gid) in enumerate(pairs)}
        with open_alternates(path) as lines:
            found = pick_names(lines, set(ids))
        by_lang = {lang: {ids[gid]: name for gid, name in found[lang].items()} for lang in LANGS}
    for lang in LANGS:
        text = render(by_lang[lang], len(rows))
        print(
            f'{lang}: {len(by_lang[lang])} of {len(rows)} cities have a name,', len(text) // 1024, 'KiB ->', publish(f'city-names-{lang}.json', text)
        )


if __name__ == '__main__':
    main()
