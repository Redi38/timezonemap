// The map switch in the header: the tabs, the page title, and what is kept when the map changes.  Switching drops what belongs to the
// map being left (hover, search selection, the clock-change layer, the compare panel, the lit-up currency), so each map starts clean.
// style.css shows and hides the controls of each map through body[data-map].  Depends on mode, view, search, changes, compare, converter, money.
import {MAPS,mode,go,onMode} from './mode.js';
import {clearHover} from './view.js';
import {clearSel} from './search.js';
import * as changes from './changes.js';
import * as compare from './compare.js';
import * as converter from './converter.js';
import * as money from './money.js';
import {t,onLang} from './i18n.js';
const nav=document.getElementById('maps'),h1=document.querySelector('h1'),q=document.getElementById('q');
function apply(){const m=MAPS.find(x=>x.id===mode);
 document.body.dataset.map=mode;document.title=h1.textContent=t(`map.${m.id}.title`);
 nav.querySelectorAll('button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.m===mode));
 const ph=t(mode==='money'?'search.money':'search.city');q.placeholder=ph;q.setAttribute('aria-label',ph);
 if(mode==='money')money.load()}
const tabs=()=>{nav.innerHTML=MAPS.map(m=>`<button data-m="${m.id}">${t(`map.${m.id}.label`)}</button>`).join('')};
export function init(){
 tabs();onLang(()=>{tabs();apply()});
 nav.addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b)go(b.dataset.m)});
 onMode(()=>{clearHover();clearSel();changes.off();compare.close();converter.close();money.pin(null);apply()});
 apply()}
