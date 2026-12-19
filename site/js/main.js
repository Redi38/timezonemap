// Entry point: wires the modules together and starts the frame loop.
//   i18n.js     language choice, texts, translated names    (lang/*.js; iso.js has the country codes)
//   tz.js       zone names, offsets, DST, clock strings     (i18n)
//   zones.js    zone data per country, grouping, colours    (tz)
//   detail.js   loads and unpacks the zoomed-in outlines    (no imports)
//   camera.js   canvas, projection, rotation and zoom       (no imports)
//   outlines.js country outlines, detail file loading       (camera, zones, detail)
//   hit.js      hit-testing, the highlighted country        (camera, outlines, zones)
//   layers.js   base layer, hover, night, dots, labels      (camera, outlines, hit, zones, tz, sun, palette)
//   view.js     the frame and its cache; re-exports the above (all of them)
//   tooltip.js  hover tooltip                               (zones, tz, view)
//   anim.js     frame loop, auto-rotation, fly-to           (view)
//   search.js   city/country search and its map marker      (zones, tz, view, anim)
//   changes.js  clock-change layer: button and monthly list (zones, tz, view, anim)
//   compare.js  compare two cities: time difference, arc    (tz, view, anim, search)
//   converter.js   currency converter on the Currencies map (search, money, view, anim, exchange.js, i18n)
//   exchange.js    converter arithmetic and number text (no imports)
//   timeslider.js  the time slider: shifts the page's clock  (tz, zones)
//   input.js    pointer, wheel and button handlers          (zones, tz, view, anim)
//   palette.js  canvas colours per theme (light / dark)     (no imports)
//   sun.js      where the sun is overhead, sunrise and sunset (no imports)
//   daylight.js sunrise, sunset, day length in words for a place (tz, sun)
//   legend.js   the colour legend: point at an offset to light up its zones (view)
//   theme.js    sun/moon button, saved choice               (palette)
//   mode.js     which map is showing, kept in the URL hash   (no imports)
//   money.js    the Currencies map: data, texts, legend     (zones, view, anim, palette)
//   maps.js     the map tabs; clean state on a switch       (mode, view, search, changes, compare, money)
import {refresh,stamp} from './zones.js';
import * as i18n from './i18n.js';
import {size,addOverlay} from './view.js';
import {tipUpdate} from './tooltip.js';
import {start} from './anim.js';
import * as search from './search.js';
import * as input from './input.js';
import * as changes from './changes.js';
import * as compare from './compare.js';
import * as converter from './converter.js';
import * as timeslider from './timeslider.js';
import * as theme from './theme.js';
import * as legendfocus from './legend.js';
import * as money from './money.js';
import * as maps from './maps.js';
import {landColor,onPalette} from './palette.js';
theme.init();   // first: it sets the globe's palette before anything is drawn
i18n.init();   // the language box, and the texts of the page's own markup
i18n.onLang(refresh);   // zone data holds words (dates, zone names): rebuild it.  tz.js has already dropped its caches by now
const lb=document.getElementById('lb');
function legend(){const st=[];for(let o=-12;o<=14;o++)st.push(landColor(o));lb.style.background=`linear-gradient(90deg,${st.join(',')})`}
legend();onPalette(legend);
window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe(document.getElementById('wrap'));   // any layout change, not only the window
size();refresh();setInterval(stamp,1000);setInterval(refresh,60000);
input.init();search.init();changes.init();compare.init();converter.init();timeslider.init();legendfocus.init();money.init();maps.init();
addOverlay(search.drawSel);addOverlay(compare.draw);addOverlay(converter.draw);addOverlay(()=>tipUpdate(input.getMouse(),input.isDragging()));
start(input.isDragging);
