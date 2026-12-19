// Currency converter (Currencies map): pick two countries or currencies and an amount; see the converted amount and the rate.
// A country stands for its currency.  The rates are rates.json (tools/build_rates.py: one snapshot a day), fetched the first time the
// panel is opened.  Both countries are outlined on the globe in the panel's two colours.  The arithmetic is in exchange.js.
// Depends on search (the lookup), money, view, anim, zones, i18n, exchange, data-files.
import {ctx,vis,pathF} from './view.js';
import {setAuto,flyTo} from './anim.js';
import {findMoney} from './search.js';
import {curName,fit} from './money.js';
import {cname} from './zones.js';
import {DATA} from './data-files.js';
import {t,locale,onLang,applyStatic} from './i18n.js';
import {convert,hasRate,parseAmount,formatMoney,formatRate} from './exchange.js';
const btn=document.getElementById('bconv'),box=document.getElementById('conv');
const COL=['#ffd34d','#5fd1ff'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let open=false,rates=null,tried=false,failed=false,pick=[null,null],sug=[[],[]],cur=[-1,-1],inp=[],ul=[],amt,out;
// A pick is {code, cur: the currency, f: the country, or null when a currency was chosen}.
const toPick=it=>it.kind==='country'?{code:it.f.cur.c,cur:it.f.cur,f:it.f}:{code:it.c.c,cur:it.c,f:null};
const label=p=>`${p.f?cname(p.f):curName(p.cur)} · ${p.code}`;
function loadRates(){if(tried)return;tried=true;failed=false;const name=DATA['rates.json'];
 if(!name){failed=true;render();return}   // the file has not been built yet (python3 tools/build_rates.py)
 fetch(name).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{if(!d||!d.r||typeof d.r!=='object')throw 0;rates=d;render()}).catch(()=>{tried=false;failed=true;render()})}
const dateText=d=>{try{return new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'))}catch(e){return d}};
function render(){if(!open)return;const [a,b]=pick,v=parseAmount(amt.value,locale);let h;
 if(failed)h=`<div class="note m">${t('conv.failed')}</div>`;
 else if(!rates)h=`<div class="note m">${t('conv.loading')}</div>`;
 else if(!a||!b)h=`<div class="note m">${t('conv.hint')}</div>`;
 else if(!(v>=0))h=`<div class="note m">${t('conv.badAmount')}</div>`;
 else if(a.code===b.code)h=`<div class="note m">${t('conv.same',{code:a.code})}</div>`;
 else{const bad=[a,b].find(p=>!hasRate(rates.r,p.code));
  if(bad)h=`<div class="note m">${t('conv.noRate',{code:bad.code})}</div>`;
  else{const x=convert(v,a.code,b.code,rates.r),rate=(p,q)=>t('conv.rate',{a:p.code,b:q.code,x:formatRate(convert(1,p.code,q.code,rates.r),locale)});
   h=`<div class="res"><div class="m">${esc(formatMoney(v,a.code,locale))} =</div><div class="t">${esc(formatMoney(x,b.code,locale))}</div></div><div class="note m">${esc(rate(a,b))}<br>${esc(rate(b,a))}</div>`}}
 if(rates)h+=`<div class="note m">${esc(t('conv.rates',{date:dateText(rates.d),source:rates.s||''}))}<br>${t('conv.disclaimer')}</div>`;
 if(out.innerHTML!==h)out.innerHTML=h}
function showSug(i){const q=inp[i].value;if(!q.trim()){hideSug(i);return}
 sug[i]=findMoney(q);cur[i]=sug[i].length?0:-1;
 ul[i].innerHTML=sug[i].length?sug[i].map((it,j)=>`<li role="option" data-j="${j}" aria-selected="${j===0}"><span>${esc(it.n)}</span><span class="m">${it.kind==='country'?it.f.cur.c:it.c.c}</span></li>`).join(''):`<li class="m">${t('search.noMatch')}</li>`;
 ul[i].style.display='block'}
function hideSug(i){ul[i].style.display='none';sug[i]=[];cur[i]=-1}
const markSug=i=>[...ul[i].children].forEach((li,j)=>li.setAttribute('aria-selected',j===cur[i]));
// Turn the globe to the country, or to the middle between the two.
function show(){const fs=pick.map(p=>p&&p.f).filter(Boolean);if(!fs.length)return;setAuto(false);
 if(fs.length===2){const dist=d3.geoDistance(fs[0].c,fs[1].c);flyTo(d3.geoInterpolate(fs[0].c,fs[1].c)(.5),Math.max(1,Math.min(7,1/Math.sin(Math.min(1.5,dist/1.6)))))}
 else flyTo(fs[0].c,fit(fs[0]))}
function choose(i,it){if(!it)return;pick[i]=toPick(it);inp[i].value=label(pick[i]);hideSug(i);inp[i].blur();show();render()}
function toggle(v){open=v;btn.setAttribute('aria-pressed',v);box.hidden=!v;if(v){loadRates();render();const e=inp.find(x=>!x.value)||amt;if(matchMedia('(pointer:fine)').matches)e.focus()}}
export const close=()=>{if(open)toggle(false)};   // the map was switched
export function init(){
 box.innerHTML=`<div class="h"><span data-i18n="conv.title"></span><button class="x" data-i18n-attr="aria-label:btn.close;title:btn.close">×</button></div>`+
  `<div class="in"><input class="amt" inputmode="decimal" value="100" autocomplete="off" spellcheck="false" data-i18n-attr="aria-label:conv.amount;placeholder:conv.amount"></div>`+
  [0,1].map(i=>`<div class="in"><i style="background:${COL[i]}"></i><input data-i="${i}" data-i18n-attr="placeholder:${i?'conv.to':'conv.from'};aria-label:${i?'conv.to':'conv.from'}" autocomplete="off" spellcheck="false"><ul class="sug" data-i="${i}" role="listbox"></ul></div>`).join('')+
  `<div class="sw"><button class="swap" data-i18n="conv.swap" data-i18n-attr="aria-label:conv.swapAria;title:conv.swapAria"></button></div><div class="out" aria-live="polite"></div>`;applyStatic(box);
 amt=box.querySelector('.amt');inp=[...box.querySelectorAll('input[data-i]')];ul=[...box.querySelectorAll('.sug')];out=box.querySelector('.out');
 btn.onclick=()=>toggle(!open);box.querySelector('.x').onclick=()=>toggle(false);
 amt.addEventListener('input',render);
 box.querySelector('.swap').onclick=()=>{pick.reverse();[inp[0].value,inp[1].value]=[inp[1].value,inp[0].value];render()};
 inp.forEach((e,i)=>{
  e.addEventListener('input',()=>{pick[i]=null;showSug(i);render()});
  e.addEventListener('keydown',ev=>{const n=sug[i].length;
   if(ev.key==='ArrowDown'&&n){cur[i]=(cur[i]+1)%n;markSug(i);ev.preventDefault()}
   else if(ev.key==='ArrowUp'&&n){cur[i]=(cur[i]-1+n)%n;markSug(i);ev.preventDefault()}
   else if(ev.key==='Enter'){choose(i,sug[i][cur[i]])}
   else if(ev.key==='Escape'){if(ul[i].style.display==='block')hideSug(i);else toggle(false)}});
  ul[i].addEventListener('pointerdown',ev=>{const li=ev.target.closest('li[data-j]');if(li){ev.preventDefault();choose(i,sug[i][+li.dataset.j])}})});
 amt.addEventListener('keydown',ev=>{if(ev.key==='Escape')toggle(false)});
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#conv .in'))ul.forEach((_,i)=>hideSug(i))});
 onLang(()=>{ul.forEach((_,i)=>hideSug(i));pick.forEach((p,i)=>{if(p)inp[i].value=label(p)});render()})}
// Overlay (drawn after the map): the chosen countries outlined in the panel's colours.
export function draw(){if(!open)return;
 pick.forEach((p,i)=>{const f=p&&p.f;if(f&&vis(f.bc,f.br)){ctx.beginPath();pathF(f);ctx.lineWidth=2.6;ctx.strokeStyle=COL[i];ctx.stroke()}})}
