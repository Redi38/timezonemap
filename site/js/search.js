// Search: finds a city (cities.json, fetched on first use) or a country, flies the globe to it and marks it. Owns `sel`.
// On the Currencies map it finds countries and currencies (by name or code) instead of cities; a currency is lit up on the globe.
import {F,cname} from './zones.js';
import {t,regionName,onLang,lang} from './i18n.js';
import {offOf,fo,clock,zoneName,nowDate} from './tz.js';
import {ctx,proj,ctr,k,k0,vis,pathF,inF} from './view.js';
import {setAuto,flyTo,cancelFly} from './anim.js';
import {DATA} from './data-files.js';
import {pal} from './palette.js';
import {daylight,sunWords} from './daylight.js';
import {mode} from './mode.js';
import {list,onLoad,pin,infoHtml,currencyHtml,curName} from './money.js';
const qEl=document.getElementById('q'),resEl=document.getElementById('res'),foundEl=document.getElementById('found');
const nrm=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N} ,'-]/gu,' ').replace(/\s+/g,' ').trim();
const CALIAS={usa:'United States of America',us:'United States of America','united states':'United States of America',america:'United States of America',uk:'United Kingdom',britain:'United Kingdom',england:'United Kingdom',china:"People's Republic of China",czechia:'Czech Republic',burma:'Myanmar','cote d\'ivoire':'Ivory Coast',holland:'Netherlands',russia:'Russia'};
let cities=null,cityTried=false,cIdx=[],items=[],cur=-1,sel=null;const cbs=[];
// Countries and currencies are found by their name in the current language and by the English one (n: shown, en: English, key/alt: normalised).
let cntIdx=[],curIdx=[];const lcc=new Map();
const buildCnt=()=>{cntIdx=F.map(f=>({kind:'country',n:cname(f),en:f.properties.n,f,key:nrm(cname(f)),alt:nrm(f.properties.n)}))};
const buildCur=()=>{curIdx=list?list.map(c=>({kind:'currency',n:curName(c),en:c.n,c,key:nrm(curName(c)),alt:nrm(c.n),code:c.c.toLowerCase()})):[]};
buildCnt();onLoad(()=>{buildCur();if(qEl.value&&mode==='money')search()});
// A city's country in the current language (cities.json has the English name), and its normalised form for the part after a comma.
export const ccn=c=>regionName(c.cc)||c.cn;
const ccKey=cc=>{let k=lcc.get(cc);if(k===undefined){k=nrm(regionName(cc)||'');lcc.set(cc,k)}return k};
export function loadCities(){if(cityTried)return;cityTried=true;fetch(DATA['cities.json']).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
 cities=d;cIdx=d.c.map(r=>({kind:'city',n:r[0],cc:r[1],cn:d.k[r[1]]||r[1],ll:[r[3],r[2]],tz:r[4],pop:r[5],key:nrm(r[0]),alt:r[6]?nrm(r[6]):'',ckey:nrm(d.k[r[1]]||''),ln:'',lk:''}));
 useNames();if(qEl.value)search();cbs.forEach(f=>f())}).catch(()=>{cityTried=false;cities=null})}
// City names in the current language: city-names-<lang>.json lines up with the rows of cities.json (tools/build_city_names.py).  dn(c) is
// the name to show (the English one when there is none), c.lk the normalised one to search; English names are always searchable too.
export const dn=c=>c.ln||c.n;
const names=new Map(),asked=new Set(),nameCbs=[];export const onNames=f=>{nameCbs.push(f)};
function useNames(){if(!cities)return;const ns=lang==='en'?null:names.get(lang)||null;
 cIdx.forEach((c,i)=>{c.ln=ns&&ns[i]||'';c.lk=c.ln?nrm(c.ln):''});
 if(lang!=='en'&&!ns&&!asked.has(lang))fetchNames(lang);
 syncBox();if(qEl.value&&resEl.style.display==='block')search();card();nameCbs.forEach(f=>f())}
function fetchNames(L){asked.add(L);const file=DATA[`city-names-${L}.json`];if(!file)return;   // not built: the English names stay
 fetch(file).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{if(!Array.isArray(d.n)||d.n.length!==cIdx.length)throw 0;names.set(L,d.n);if(L===lang)useNames()}).catch(()=>{asked.delete(L)})}
// The search box keeps showing what was chosen, in the language it is now in.
function syncBox(){if(sel&&qEl.value)qEl.value=sel.kind==='country'?cname(sel.f):sel.kind==='currency'?curName(sel.c):dn(sel)}
// For other panels: run f once the city list has loaded, and look cities up with the search box's rules ('paris, france' works).
// findCities gives null while the list is still loading.
export const onCities=f=>{cbs.push(f)};
export function findCities(text,n=6){if(!cities)return null;let q=nrm(text),cq='';if(q.includes(',')){[q,cq]=q.split(',').map(x=>x.trim())}
 if(!q)return[];const out=[];cityHits(q,cq,out);out.sort((a,b)=>a[0]-b[0]);return out.slice(0,n).map(x=>x[1])}
function cityHits(q,cq,out){for(const c of cIdx){if(cq&&!c.ckey.includes(cq)&&!ccKey(c.cc).includes(cq))continue;const sc=Math.min(score(c.key,q),c.alt?score(c.alt,q):9,c.lk?score(c.lk,q):9);if(sc<9)out.push([sc*2+1-Math.min(.9,Math.log10(c.pop+1)/8),c]);if(out.length>400)break}}
function score(key,q){return key===q?0:key.startsWith(q)?1:key.includes(' '+q)?2:key.includes(q)?3:9}
// Countries that have a currency, and currencies, for the converter's boxes (a country stands for its currency): best matches first.
export function findMoney(text,n=6){const q=nrm(text);if(!q)return[];const out=[],al=CALIAS[q];
 for(const c of cntIdx){if(!c.f.cur)continue;const sc=Math.min(score(c.key,q),score(c.alt,q),al&&c.en===al?0:9);if(sc<9)out.push([sc*2+.5,c])}
 curHits(q,out);out.sort((a,b)=>a[0]-b[0]);return out.slice(0,n).map(x=>x[1])}
function curHits(q,out){for(const c of curIdx){const sc=Math.min(score(c.key,q),score(c.alt,q),c.code===q?0:c.code.startsWith(q)?1:9);if(sc<9)out.push([sc*2+.4-Math.min(.3,c.c.users.length/100),c])}}
function search(){let q=nrm(qEl.value),cq='';if(q.includes(',')){[q,cq]=q.split(',').map(x=>x.trim())}
 if(!q){close();return}
 const out=[],al=CALIAS[q];
 if(!cq)for(const c of cntIdx){const sc=Math.min(score(c.key,q),score(c.alt,q),al&&c.en===al?0:9);if(sc<9)out.push([sc*2+.5,c])}
 if(mode==='money'){if(!cq)curHits(q,out)}
 else cityHits(q,cq,out);
 out.sort((a,b)=>a[0]-b[0]);items=out.slice(0,8).map(x=>x[1]);cur=items.length?0:-1;
 resEl.innerHTML=items.length?items.map((c,i)=>`<li role="option" data-i="${i}" aria-selected="${i===0}"><span>${esc(dn(c))}</span><span class="m">${c.kind==='city'?esc(ccn(c)):c.kind==='currency'?`${c.c.c} · ${c.c.users.length}`:t('search.country')}</span></li>`).join(''):
  `<li class="m">${mode==='money'?(list?t('search.noMatch'):t('search.loadingCurrencies')):cities||cityTried&&!cities?t('search.noMatch'):t('search.loadingCities')}</li>`;
 resEl.style.display='block';qEl.setAttribute('aria-expanded','true')}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function close(){resEl.style.display='none';qEl.setAttribute('aria-expanded','false');items=[];cur=-1}
function mark(){[...resEl.children].forEach((li,i)=>li.setAttribute('aria-selected',i===cur))}
function choose(it){if(!it)return;close();qEl.value=dn(it);qEl.blur();
 let ll,z;
 if(it.kind==='city'){ll=it.ll;z=Math.max(k/k0,3.5);it.f=F.find(f=>inF(f,ll))||null}
 else if(it.kind==='currency'){pin(it.c.c,true);sel=it;foundEl.style.display='block';card();return}   // pin() turns the globe to it
 else{ll=it.f.c;z=Math.max(1,Math.min(7,.62/Math.sin(Math.min(1.3,it.f.br||.3))))}
 sel=it;setAuto(false);flyTo(ll,z);
 foundEl.style.display='block';card()}
// Sunrise, sunset and length of daylight for the day the page's clock is on (the time slider moves it).
const sunHtml=(ll,tz,d)=>`<div class="sun m">${sunWords(daylight(ll,tz,d)).lines.map(esc).join('<br>')}</div>`;
function card(){if(!sel)return;const it=sel,ms=nowDate().getTime();let h;
 const dir=k=>{const w=t('dir.'+k);return w.length>1?' '+w:w},co=(l)=>`${Math.abs(l[1]).toFixed(2)}°${dir(l[1]<0?'S':'N')}, ${Math.abs(l[0]).toFixed(2)}°${dir(l[0]<0?'W':'E')}`;
 if(mode==='money')h=it.kind==='currency'?currencyHtml(it.c):infoHtml(it.f);
 else if(it.kind==='city'){const d=new Date(ms),o=offOf(it.tz,d),tm=clock(it.tz,d,true);
  h=`<b>${esc(dn(it))}</b>, ${esc(ccn(it))}<div class="m">${co(it.ll)}${it.f&&it.f.properties.n!==it.cn?t('card.in',{country:esc(cname(it.f))}):''}</div><div class="t">${tm} <span class="m">${fo(o)}</span></div><div class="m">${esc(zoneName(it.tz))}</div>`+sunHtml(it.ll,it.tz,d)}
 else{const f=it.f,gs=f.gs&&f.gs.length>1?f.gs:null;
  h=`<b>${esc(cname(f))}</b><div class="m">${t('card.centre',{co:co(f.c)})}</div>`+(gs?`<div class="m">${t('card.zonesList',{n:gs.length,offs:gs.map(g=>fo(g.off)).join(', ')})}</div>`:f.tz?`<div class="t">${f.t} <span class="m">${fo(f.off)}</span></div><div class="m">${esc(zoneName(f.tz))}</div>`:`<div class="m">${t('tip.noTime')}</div>`)}
 const html=h+`<button aria-label="${t('btn.clear')}" title="${t('btn.clear')}">×</button>`;if(foundEl.dataset.h!==html){foundEl.dataset.h=html;foundEl.innerHTML=html;foundEl.querySelector('button').onclick=clearSel}}
export function clearSel(){if(sel&&sel.kind==='currency')pin(null);sel=null;cancelFly();foundEl.style.display='none';foundEl.dataset.h='';qEl.value=''}
// outline of the country the result is in, and a pulsing pin at the exact spot (a view overlay, drawn after the map)
export function drawSel(){if(!sel)return;const f=sel.f;
 if(f&&vis(f.bc,f.br)){ctx.beginPath();pathF(f);ctx.lineWidth=2.4;ctx.strokeStyle=pal.sel;ctx.stroke()}
 if(sel.kind!=='city'||d3.geoDistance(ctr,sel.ll)>1.5)return;const p=proj(sel.ll);if(!p)return;const ph=(performance.now()%1600)/1600;
 ctx.beginPath();ctx.arc(p[0],p[1],6+ph*18,0,6.2832);ctx.lineWidth=2;ctx.strokeStyle=`rgba(${pal.selRgb},${1-ph})`;ctx.stroke();
 ctx.beginPath();ctx.arc(p[0],p[1],5,0,6.2832);ctx.fillStyle=pal.sel;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#13202f';ctx.stroke();
 ctx.font='650 13px system-ui,sans-serif';ctx.lineWidth=3.5;ctx.strokeStyle=pal.halo;ctx.fillStyle=pal.txt;ctx.strokeText(dn(sel),p[0],p[1]-16);ctx.fillText(dn(sel),p[0],p[1]-16)}
export function init(){
 onLang(()=>{lcc.clear();buildCnt();buildCur();syncBox();if(resEl.style.display==='block'&&qEl.value)search();useNames()});
 qEl.addEventListener('focus',()=>{if(mode==='time')loadCities()});
 qEl.addEventListener('input',()=>{if(mode==='time')loadCities();search()});
 qEl.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&items.length){cur=(cur+1)%items.length;mark();e.preventDefault()}
  else if(e.key==='ArrowUp'&&items.length){cur=(cur-1+items.length)%items.length;mark();e.preventDefault()}
  else if(e.key==='Enter'){choose(items[cur])}
  else if(e.key==='Escape'){if(resEl.style.display==='block')close();else clearSel()}});
 resEl.addEventListener('pointerdown',e=>{const li=e.target.closest('li[data-i]');if(li){e.preventDefault();choose(items[+li.dataset.i])}});
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#sb'))close()});
 setInterval(card,1000)}
