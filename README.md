# World Time Globe

An interactive 3D globe that shows the current time in every country and time zone. Drag to rotate, zoom in to see
zone borders inside big countries, and scrub a slider to see what the world looks like up to 24 hours from now.

A second map, **Currencies**, uses the same globe to show the money of every country. Switch with the tabs in the header; each map
has its own link (`#currencies` opens the second one) and the browser's back button switches between them.

![World Time Globe](docs/screenshot.jpg)

## Features

- **Live clocks** on a rotating globe, with every zone coloured by its UTC offset (UTC−12 … +12) and a legend.
- **Hover tooltips** with the local time, UTC offset and zone names, including a note on daylight saving time.
- **Zones inside countries.** Countries that span several zones (US, Russia, Brazil, Australia, …) are split into
  their real zone regions, and the map gets finer detail as you zoom in.
- **Search** for a city or country and fly straight to it.
- **Clock changes.** Highlights the countries that change their clocks this month and lists them.
- **Compare cities.** Pick two cities and see the time difference between them.
- **Time slider.** Move ±24 h from now; clocks, zones, DST and search all follow it. *Now* snaps back to live time.
- **Day and night** with civil, nautical and astronomical twilight and a sun marker.
- **Sunrise, sunset and day length** for a city, in its search card and in Compare, for the day the time slider is on,
  with how much longer or shorter the day is than yesterday (and polar day / night near the poles).
- **Legend focus.** Point at an hour on the colour legend (or tap it) and only the zones with that UTC offset keep their
  colour; click to keep the choice, click again or press Esc to clear it.
- **12 / 24-hour** display, pause/resume rotation, zoom buttons and touch support.
- **Light and dark themes**, including a light-blue globe with pastel zones. Follows your system setting until you click
  the sun/moon button in the top right corner; it then remembers your choice.
- **Languages:** English, Українська and Русский, chosen in the box in the top right corner (it remembers your choice, and
  first follows your browser's language). Country and currency names, dates and month names come from the browser, so they are
  translated too, and you can search a country by its name in your language. City names are translated as well once
  `tools/build_city_names.py` has been run (until then they show in English); you can search a city by either name.
- A plain message is shown when JavaScript is turned off.

### Currencies map

- **Every country in the colour of its currency.** Countries that share a currency (the euro, the US dollar, the two CFA francs,
  the East Caribbean dollar, ...) share a colour, and currencies that touch never do, so neighbours are always easy to tell apart.
  Each country is labelled with its currency code.
- **Hover tooltips** with the currency's name, code and symbol, the other countries and territories that use it, and a second
  currency that is widely accepted there (the US dollar in Panama or Cambodia, say).
- **Currency legend.** The most used currencies are chips under the globe: point at one to light up its countries, click to keep
  the choice, click again or press Esc to clear it.
- **Search** a country or a currency, by name or code: "peso" lists every peso, "EUR" finds the euro, and the globe turns to it.
- **Currency converter.** Pick two countries (or currencies) and an amount: the converted amount, the rate both ways and the
  date of the rates. Both countries are outlined on the globe. The rates are a daily snapshot (`tools/build_rates.py`), so
  using the page sends nothing to a rates service; they are reference rates, not what a bank or exchange office will give you.

## For developers

Running it locally, rebuilding the data and the project layout are folded away below.

<details>
<summary><b>How to run it</b></summary>

The site is static (vanilla JavaScript and [d3](https://d3js.org), no build step), but it uses ES modules, so it has to be
served over HTTP; opening `index.html` from disk will not work.

```sh
# quickest
python3 -m http.server 8000 --directory site      # http://localhost:8000

# or with nginx in Docker (gzip + long-lived caching for the data files)
docker compose up -d                              # http://localhost:8080
```

</details>

<details>
<summary><b>Project layout</b></summary>

| Path | What it is |
| --- | --- |
| `site/` | The web page: `index.html`, `style.css`, `js/` (one module per feature) and the data files |
| `site/countries.js`, `site/cities.<hash>.json`, `site/currencies.<hash>.json`, `site/detail-N.<hash>.json` | Generated data. The hash in the name lets nginx cache them for a year |
| `site/js/i18n.js`, `site/js/lang/*.js` | The languages: the texts of each one (`en.js` is the master list), plural forms, translated names |
| `site/js/iso.js` | Generated: the ISO code of each country on the globe, so its name can be shown in the viewer's language |
| `site/city-names-<lang>.<hash>.json` | Generated: the city names in Ukrainian and Russian, lined up with the rows of `cities.json` (`tools/build_city_names.py`) |
| `site/rates.<hash>.json` | Generated: the day's exchange rates for the converter (`tools/build_rates.py`; refreshed daily by `.github/workflows/rates.yml`) |
| `tools/` | Python scripts that generate that data |
| `nginx/default.conf` | nginx config used by `docker-compose.yml` (gzip, cache headers) |

</details>

<details>
<summary><b>Rebuilding the data</b></summary>

The generated files are committed, so you only need this to update the map or the city list.

```sh
pip install -r requirements.txt

python3 tools/build_zones.py             # per-zone geometry -> site/countries.js
python3 tools/build_zones.py --detail    # zoomed-in outlines -> site/detail-1/2.<hash>.json
python3 tools/build_cities.py            # city search list   -> site/cities.<hash>.json
python3 tools/build_currencies.py        # currency of each country, colours -> site/currencies.<hash>.json
python3 tools/build_iso.py               # ISO code of each country (for translated names) -> site/js/iso.js
python3 tools/build_city_names.py        # city names in uk and ru (downloads GeoNames' alternate names, ~190 MB, once) -> site/city-names-<lang>.<hash>.json
python3 tools/build_city_names.py --cldr # the same without a download, for the ~230 zone cities only (Unicode CLDR via Babel)
python3 tools/build_rates.py             # today's exchange rates (needs internet, no packages) -> site/rates.<hash>.json
```

Add `--check` to `build_zones.py` to report without writing. Per-country tweaks live in `tools/zone_settings.json`.
Each script's docstring explains its inputs and output format.

</details>

<details>
<summary><b>Development</b></summary>

```sh
pip install -r requirements-dev.txt   # the tools' packages and ruff, at pinned versions
ruff format tools            # format the Python tools (settings in pyproject.toml)
ruff format --check tools    # check only

node --test tests/*.test.mjs  # daylight-saving logic in site/js/tz.js, the language files, the converter's arithmetic (Node 18 or newer)
python3 -m unittest discover tests  # borders in the zoomed-in data stay shared (about 30 s), currency data checks (needs shapely), the rates and city-name builders
```

`.editorconfig` covers the basics (UTF-8, LF, final newline) for any editor that supports it.

</details>

### Adding a language

Copy `site/js/lang/en.js` to `<id>.js` and translate the values (keep the keys, the `{placeholders}` and the `<b>` markup; plural
texts have `.one`/`.few`/`.many`/`.other` forms as the language needs them), then add the language to `LANGS` in
`site/js/i18n.js`. `node --test tests/*.test.mjs` checks that nothing is missing.

## Data and credits

- Country outlines: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- Time zone rules and history: the IANA time zone database, via Python's `tzdata`. Zone boundaries come from
  [timezonefinder](https://github.com/jannikmi/timezonefinder).
- Cities: [GeoNames](https://www.geonames.org/) (CC BY 4.0), via the `geonamescache` package.
- Currencies: the currency code of each country from [GeoNames](https://www.geonames.org/) (CC BY 4.0), via the `geonamescache`
  package; currency names and symbols from the Unicode [CLDR](https://cldr.unicode.org/), via [Babel](https://babel.pocoo.org/).
- Exchange rates: [ExchangeRate-API](https://www.exchangerate-api.com) (open access endpoint; its terms ask for this credit, and the
  converter shows the source's name), with [fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api) as a fallback
  source. Check each service's current terms before relying on it.
- Translated country and currency names: the browser's own Unicode CLDR data (`Intl.DisplayNames`).
- City names in Ukrainian and Russian: [GeoNames](https://www.geonames.org/) alternate names (CC BY 4.0), or the Unicode CLDR city
  names for the zone cities.
- Rendering: [d3-geo](https://github.com/d3/d3-geo) 3.1.1 (ISC license), bundled with the few functions the page uses as
  `site/d3-geo.min.js` (27 KB; rebuild with `npm install && npm run build` in `tools/d3-geo`).

Time zone borders, daylight saving rules and currencies change (Bulgaria, for one, adopted the euro on 1 January 2026). Check an
official source before relying on this for anything important.

## License

[MIT](LICENSE) for the code in this repository. The data above keeps its own licenses.
