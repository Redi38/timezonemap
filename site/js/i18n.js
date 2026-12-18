// Languages: the interface texts, plural forms, and the names of countries and currencies in the viewer's language.
// Owns the language choice (kept in localStorage, else the browser's first supported language, else English).  The texts live in
// lang/<id>.js (English is always loaded and fills any gap in another language); the others are fetched when chosen.
// Country and currency names come from the browser's Intl.DisplayNames, so no name tables are shipped; English keeps the names the
// data files carry.  City names stay as they are in cities.json.  Depends on lang/en.js only, and touches `document` only if there is one.
import en from './lang/en.js';
export const LANGS=[
 {id:'en',label:'English',tag:'en-GB'},{id:'uk',label:'Українська',tag:'uk-UA'},{id:'ru',label:'Русский',tag:'ru-RU'},
 {id:'de',label:'Deutsch',tag:'de-DE'},{id:'es',label:'Español',tag:'es-ES'},{id:'fr',label:'Français',tag:'fr-FR'}];
const KEY='lang',known=id=>LANGS.some(l=>l.id===id);
export let lang='en',locale='en-GB';   // live bindings: read them while drawing, do not copy them
let dict=en,plural=new Intl.PluralRules('en'),regions=null,currencies=null;const subs=[];
function saved(){try{const s=localStorage.getItem(KEY);if(known(s))return s}catch(e){}return null}
function guess(){for(const x of (typeof navigator!=='undefined'&&(navigator.languages||[navigator.language]))||[]){const p=String(x).toLowerCase().split('-')[0];if(known(p))return p}return'en'}
async function load(id){if(id==='en')return en;try{return(await import(`./lang/${id}.js`)).default}catch(e){return en}}
function use(id,d){lang=id;dict=d;locale=LANGS.find(l=>l.id===id).tag;plural=new Intl.PluralRules(locale);regions=currencies=null;
 if(typeof document!=='undefined')document.documentElement.lang=id}
const first=saved()||guess();use(first,await load(first));   // top-level await: the first frame is already in the right language
const fill=(s,p)=>p?s.replace(/\{(\w+)\}/g,(m,k)=>k in p?p[k]:m):s;
// t('key', {name: value}): the text with {name} replaced.  Values go in as they are, so the caller escapes anything that comes from data.
export const t=(key,p)=>fill(dict[key]??en[key]??key,p);
// tn('key', n): the plural form for n, from key.one / key.few / key.many / key.other; {n} is filled in.
export function tn(key,n,p){const c=plural.select(n),s=dict[key+'.'+c]??dict[key+'.other']??en[key+'.'+c]??en[key+'.other']??key;return fill(s,{n,...p})}
export const onLang=f=>{subs.push(f)};
const up=s=>s?s.charAt(0).toLocaleUpperCase(locale)+s.slice(1):s;
// The name of a country by ISO code in the current language, or undefined (English, or the browser has no name): keep the data's name.
let noRegion;   // what the browser calls a code it does not know ("Unknown Region")
export function regionName(iso){if(lang==='en'||!iso)return;try{if(!regions){regions=new Intl.DisplayNames(locale,{type:'region'});noRegion=regions.of('ZZ')}const n=regions.of(iso);return n&&n!==iso&&n!==noRegion?n:undefined}catch(e){}}
export function currencyName(code){if(lang==='en')return;try{currencies=currencies||new Intl.DisplayNames(locale,{type:'currency'});const n=currencies.of(code);return n&&n!==code?up(n):undefined}catch(e){}}
// Texts of the page's own markup: data-i18n="key" sets the text, data-i18n-attr="placeholder:key;aria-label:key" sets attributes.
export function applyStatic(root=document){
 root.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=t(e.dataset.i18n)});
 root.querySelectorAll('[data-i18n-attr]').forEach(e=>{for(const a of e.dataset.i18nAttr.split(';')){const[n,k]=a.split(':');e.setAttribute(n,t(k))}})}
export async function setLang(id){if(!known(id)||id===lang)return;const d=await load(id);use(id,d);
 try{localStorage.setItem(KEY,id)}catch(e){}   // storage can be blocked: the choice then lasts until the page is closed
 if(typeof document!=='undefined')applyStatic();for(const f of subs)try{f(id)}catch(e){console.error(e)}}   // one panel failing must not stop the others
// The language box in the header.
export function init(){const s=document.getElementById('lang');if(!s)return;
 s.innerHTML=LANGS.map(l=>`<option value="${l.id}" lang="${l.id}">${l.label}</option>`).join('');s.value=lang;
 s.addEventListener('change',()=>setLang(s.value));applyStatic()}
