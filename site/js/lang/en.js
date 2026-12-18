// English texts: the master list.  Every other language has the same keys (tests/i18n.test.mjs checks that), and a missing one
// falls back to this.  {name} is filled in by t(); plural texts have .one/.few/.many/.other forms for tn().  Texts with markup
// (<b>, <br>) are inserted as HTML: the caller escapes the values it passes in.
export default {
 // map tabs and titles
 'maps.aria':'Maps','map.time.label':'Time zones','map.time.title':'World Time Globe','map.money.label':'Currencies','map.money.title':'World Currency Globe',
 'lang.aria':'Language',
 // header and controls
 'theme.toLight':'Switch to light theme','theme.toDark':'Switch to dark theme',
 'search.city':'Search a city or country','search.money':'Search a country or currency',
 'btn.pause':'Pause rotation','btn.resume':'Resume rotation','btn.h12':'Use 12-hour','btn.h24':'Use 24-hour',
 'btn.chgShow':'Show clock changes','btn.chgHide':'Hide clock changes','btn.compare':'Compare cities','btn.convert':'Convert',
 'btn.zoomIn':'Zoom in','btn.zoomOut':'Zoom out','btn.clear':'Clear','btn.close':'Close','btn.closeList':'Close list',
 'ts.label':'Time','ts.now':'Now','ts.live':'live',
 // units and words shared by several panels
 'unit.h':'h','unit.min':'min','unit.s':'s','dir.N':'N','dir.S':'S','dir.E':'E','dir.W':'W',
 'zone.conventional':'Conventional zone','zone.more':'+{n} more',
 'search.country':'country','search.noMatch':'No match','search.loadingCities':'Loading cities…','search.loadingCurrencies':'Loading currencies…',
 // clock changes
 'chg.forward':'forward','chg.back':'back','chg.text':'{day} · {dir} {amt}','chg.row':'{day} · clocks {dir} {amt}','chg.thisMonth':'Clocks change this month',
 'chg.title':'Clock changes in {month}','chg.shaded.one':'{n} country · shaded on the globe','chg.shaded.other':'{n} countries · shaded on the globe',
 'chg.none':'No country changes its clocks this month.',
 // tooltip and cards
 'tip.noTime':'No official local time','tip.zones.one':'{n} time zone','tip.zones.other':'{n} time zones',
 'tip.antarctica':'No official time: zones follow longitude, and research stations often keep their own.',
 'tip.dst':'Observes daylight saving time','tip.noDst':'No daylight saving time · {off} all year.',
 'tip.pauseRam':'during Ramadan','tip.pauseShort':'for a short period',
 'tip.special':'{country} keeps {base} most of the year and switches to {alt} {when}.',
 'tip.nowUsual':'Currently on its usual time · clocks change {next}','tip.nowTemp':'Currently on the temporary time · clocks change {next}',
 'tip.summer':'Summer (DST): {off}{name}','tip.winter':'Winter: {off}{name}',
 'tip.nowDst':'Currently on daylight saving time · clocks change {next}','tip.nowStd':'Currently on standard time · clocks change {next}',
 'tip.rowSpecial':'DST: {base}, {alt} {when} · clocks change {next}','tip.rowDst':'DST: summer {s} · winter {w} · clocks change {next}','tip.rowNoDst':'No daylight saving time',
 'card.centre':'centre {co}','card.in':' · in {country}','card.zonesList':'{n} time zones: {offs}',
 // sunrise and sunset
 'sun.polarNight':'Polar night: the sun does not rise today','sun.polarNightShort':'Polar night: no sunrise',
 'sun.polarDay':'Polar day: the sun does not set today','sun.polarDayShort':'Polar day: no sunset','sun.daylight24':'Daylight 24 h',
 'sun.nextDay':' (next day)','sun.prevDay':' (previous day)','sun.same':'same as yesterday','sun.longer':'{d} longer than yesterday','sun.shorter':'{d} shorter than yesterday',
 'sun.line1':'Sunrise {rise} · Sunset {set}','sun.line2':'Daylight {len} ({vs})','sun.short':'Sun {rise}–{set} · {len}',
 // compare cities
 'cmp.title':'Compare cities','cmp.first':'First city','cmp.second':'Second city','cmp.swap':'⇅ Swap','cmp.swapAria':'Swap the two cities',
 'cmp.ahead':'<b>{b}</b> is <b>{amt}</b> ahead of <b>{a}</b>','cmp.behind':'<b>{b}</b> is <b>{amt}</b> behind <b>{a}</b>','cmp.same':'<b>{b}</b> is on <b>the same time</b> as <b>{a}</b>',
 'cmp.nextDay':' · next day','cmp.prevDay':' · previous day','cmp.sameZone':'Both are in the same time zone.',
 'cmp.changes':'On <b>{date}</b> in {city} the difference changes to <b>{to}</b> (daylight saving).',
 'cmp.toSame':'the same time','cmp.toAhead':'{amt} ahead','cmp.toBehind':'{amt} behind',
 'cmp.stays':'The difference stays the same for at least the next year.','cmp.pickSecond':'Pick a second city to see the difference.',
 'cmp.hint':'Type two cities (add the country after a comma to be specific) to see the time difference.','cmp.sunTitle':'Sunrise to sunset, and the length of daylight',
 // currencies map
 'money.failed':'The currencies could not be loaded.','money.failedRetry':'The currencies could not be loaded. Switch maps to try again.','money.loading':'Loading currencies…',
 'money.none':'No official currency','money.more':'+{n} more','money.moreChips':'{n} more: use the search box',
 'money.places.one':'{n} country or territory','money.places.other':'{n} countries and territories',
 'money.alsoUsed.one':'Also used in {n} other country or territory:','money.alsoUsed.other':'Also used in {n} other countries and territories:',
 'money.usedInOne':'Used in {name}','money.usedIn.one':'Used in {n} country or territory:','money.usedIn.other':'Used in {n} countries and territories:',
 'money.accepted':'Also widely accepted: {name} ({code})',
 // currency converter
 'conv.title':'Convert currency','conv.amount':'Amount','conv.from':'From (country or currency)','conv.to':'To (country or currency)','conv.swap':'⇅ Swap','conv.swapAria':'Swap the two currencies',
 'conv.hint':'Pick two countries (or currencies) and an amount.','conv.loading':'Loading exchange rates…','conv.failed':'The exchange rates could not be loaded.',
 'conv.badAmount':'Enter an amount.','conv.noRate':'No exchange rate for {code}.','conv.same':'Both use the same currency: {code}.',
 'conv.rate':'1 {a} = {x} {b}','conv.rates':'Rates of {date} · {source}','conv.disclaimer':'Reference rates only: banks and exchange offices add their own margin.',
};
