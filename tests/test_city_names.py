"""The city-name builder (tools/build_city_names.py): choosing the right name from GeoNames' alternate-names file and the CLDR fallback.

No network: the alternate names are written out here in the file's own format.  Run from the repo root:  python3 -m unittest discover tests
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import build_city_names as bcn  # noqa: E402


def line(gid, lang, name, preferred='', short='', colloquial='', historic=''):
    return '\t'.join(['1', str(gid), lang, name, preferred, short, colloquial, historic, '', '']) + '\n'


class PickNames(unittest.TestCase):
    def pick(self, *lines, wanted=(703448,)):
        return bcn.pick_names(list(lines), set(wanted))

    def test_takes_the_name_of_each_language(self):
        got = self.pick(line(703448, 'uk', 'Київ'), line(703448, 'ru', 'Киев'), line(703448, 'de', 'Kiew'), line(703448, 'link', 'https://x'))
        self.assertEqual(got, {'uk': {703448: 'Київ'}, 'ru': {703448: 'Киев'}})

    def test_preferred_beats_the_files_order_and_short_names(self):
        got = self.pick(line(703448, 'ru', 'Киев ош'), line(703448, 'ru', 'Киев', preferred='1'), line(703448, 'ru', 'Кв', short='1'))
        self.assertEqual(got['ru'][703448], 'Киев')

    def test_not_short_beats_short_when_none_is_preferred(self):
        got = self.pick(line(703448, 'uk', 'Кв', short='1'), line(703448, 'uk', 'Київ'))
        self.assertEqual(got['uk'][703448], 'Київ')

    def test_first_in_the_file_wins_a_tie(self):
        got = self.pick(line(703448, 'uk', 'Перше'), line(703448, 'uk', 'Друге'))
        self.assertEqual(got['uk'][703448], 'Перше')

    def test_historic_and_colloquial_names_are_skipped(self):
        got = self.pick(line(703448, 'ru', 'Киевъ', historic='1'), line(703448, 'ru', 'Киевчик', colloquial='1'))
        self.assertEqual(got['ru'], {})

    def test_other_places_and_junk_lines_are_ignored(self):
        got = self.pick(line(999, 'uk', 'Чужий'), 'broken line\n', '\n', line(703448, 'uk', ''), 'x\tnotanumber\tuk\tName\t\t\t\t\t\t\n')
        self.assertEqual(got, {'uk': {}, 'ru': {}})


class Cldr(unittest.TestCase):
    rows = [
        ['Moscow', 'RU', 55.75, 37.62, 'Europe/Moscow', 12000000],
        ['Saint Petersburg', 'RU', 59.93, 30.31, 'Europe/Moscow', 5000000],  # same zone, not the zone's city
        ['Kyiv', 'UA', 50.45, 30.52, 'Europe/Kyiv', 3000000],  # the zone was renamed since CLDR named it
        ['Tokyo', 'JP', 35.68, 139.69, 'Asia/Tokyo', 13000000],
        ['Kolkata', 'IN', 22.57, 88.36, 'Asia/Kolkata', 14000000, 'Calcutta'],
    ]

    def test_names_only_the_city_a_zone_is_named_after(self):
        got = bcn.cldr_names(self.rows)
        self.assertEqual(sorted(got['uk']), [0, 2, 3, 4])
        self.assertEqual((got['uk'][0], got['ru'][0]), ('Москва', 'Москва'))
        self.assertEqual((got['uk'][2], got['ru'][2]), ('Київ', 'Киев'))
        self.assertEqual(got['ru'][3], 'Токио')


class Render(unittest.TestCase):
    def test_lines_up_with_the_rows(self):
        text = bcn.render({0: 'Київ', 2: 'Харків'}, 4)
        self.assertEqual(text, '{"v":1,"n":[\n"Київ",\n"",\n"Харків",\n""\n]}\n')


if __name__ == '__main__':
    unittest.main()
