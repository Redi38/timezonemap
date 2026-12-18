// Hover tooltip: builds the per-country (or per-zone) card for the highlighted country and keeps it next to the pointer.
// On the Currencies map the card is money.js's infoHtml.
import {now,zoneGroups,gcol,cname} from './zones.js';
import {t,tn,lang} from './i18n.js';
import {dstInfo,dayStr,clock,fo,zoneName,zoneListName,changeText} from './tz.js';
import {W,H,hov,hgk,showChg} from './view.js';
import {mode} from './mode.js';
import {infoHtml} from './money.js';
const tip=document.getElementById('tip');let tkey='';
// A pause is a short drop in the offset that returns (Morocco in Ramadan); see dstInfo in tz.js.
const pauseWhen=i=>t(i.ram?'tip.pauseRam':'tip.pauseShort');
function dstHtml(f){const i=dstInfo(f.tz);
 if(i.special)return `<div class="d"><b>${t('tip.dst')}</b><br>${t('tip.special',{country:cname(f),base:fo(i.base),alt:fo(i.alt),when:pauseWhen(i)})}<div class="m">${t(Math.abs(f.off-i.base)<1e-6?'tip.nowUsual':'tip.nowTemp',{next:i.next})}</div></div>`;
 if(!i.dst)return `<div class="d m">${t('tip.noDst',{off:fo(f.off)})}</div>`;
 const summer=Math.abs(f.off-i.sOff)<1e-6;
 return `<div class="d"><b>${t('tip.dst')}</b><br>${t('tip.summer',{off:fo(i.sOff),name:i.sName?' · '+i.sName:''})}<br>${t('tip.winter',{off:fo(i.wOff),name:i.wName?' · '+i.wName:''})}<div class="m">${t(summer?'tip.nowDst':'tip.nowStd',{next:i.next})}</div></div>`}
// The clock-change layer's line: what changes this month, with the offsets before and after.
const chgHtml=(chg,cls)=>chg?`<div class="${cls}"><b class="cg">${t('chg.thisMonth')}</b><br>${chg.map(c=>`${changeText(c)} · ${fo(c.from)} → ${fo(c.to)}`).join('<br>')}</div>`:'';
function rowHtml(g,date,on){const i=g.i,tm=clock(g.tz,now,true),names=zoneListName(g.zs),
 dst=i.special?t('tip.rowSpecial',{base:fo(i.base),alt:fo(i.alt),when:pauseWhen(i),next:i.next}):i.dst?t('tip.rowDst',{s:fo(i.sOff),w:fo(i.wOff),next:i.next}):t('tip.rowNoDst');
 return `<div class="r${on?' on':''}"><i class="sw" style="background:${gcol(g)}"></i><span class="t2">${tm}</span> ${fo(g.off)}${date?' · '+date:''}<div class="m">${names}<br>${dst}</div>${showChg?chgHtml(g.chg,'m'):''}</div>`}
// mouse: [x,y] in canvas pixels or null; dragging: the tooltip is hidden while the globe is being dragged
export function tipUpdate(mouse,dragging){if(!hov||!mouse||dragging){tip.style.display='none';tkey='';return}
 let gs;const key=hov.properties.n+'|'+hgk+'|'+now.getSeconds()+'|'+showChg+'|'+mode+'|'+lang;if(key!==tkey){tkey=key;tip.className='';
  if(mode==='money')tip.innerHTML=infoHtml(hov);   // the Currencies map: its currency, not its clock
  else if(!hov.tz)tip.innerHTML=`<b>${cname(hov)}</b><div class="m">${t('tip.noTime')}</div>`;
  else if(hov.z.length>1&&(gs=zoneGroups(hov)).length>1){const ds=gs.map(g=>dayStr(g.tz,now)),same=ds.every(x=>x===ds[0]);
   tip.className=gs.length>5?'big':'';tip.innerHTML=`<b>${cname(hov)}</b> <span class="m">${tn('tip.zones',gs.length)}${same?' · '+ds[0]:''}</span><div class="cols">`+gs.map((g,j)=>rowHtml(g,same?'':ds[j],g.k===hgk)).join('')+'</div>'+(hov.properties.n==='Antarctica'?`<div class="m">${t('tip.antarctica')}</div>`:'')}
  else{const d=dayStr(hov.tz,now),tm=clock(hov.tz,now,true);
   tip.innerHTML=`<b>${cname(hov)}</b><div class="t">${tm}</div><div class="m">${d} · ${fo(hov.off)}<br>${zoneName(hov.tz)}</div>${dstHtml(hov)}${showChg?chgHtml(hov.chg,'d'):''}`}}
 tip.style.display='block';const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(4,Math.min(W-w-4,mouse[0]+14))+'px';tip.style.top=Math.max(4,Math.min(H-h-4,mouse[1]+14))+'px'}
