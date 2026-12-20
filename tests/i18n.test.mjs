// Tests for the languages in site/js/i18n.js and site/js/lang/*.js.  Run from the repo root:  node --test tests/*.test.mjs
// Every language has the keys English has, the same {placeholders} and markup in each text, and the plural forms its language needs.
import test from 'node:test';
import assert from 'node:assert/strict';

const i18n = await import('../site/js/i18n.js');
const en = (await import('../site/js/lang/en.js')).default;
const ids = i18n.LANGS.map(l => l.id).filter(id => id !== 'en');
const dicts = Object.fromEntries(await Promise.all(ids.map(async id => [id, (await import(`../site/js/lang/${id}.js`)).default])));
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();
const tags = s => (s.match(/<\/?[a-z]+>/g) || []).sort().join();
const NEED = { uk: ['one', 'few', 'many', 'other'], ru: ['one', 'few', 'many', 'other'] };

test('every language has its plural forms listed here', () => assert.deepEqual(ids.sort(), Object.keys(NEED).sort()));

for (const id of ids) {
    test(`${id}: same keys as English, nothing extra`, () => {
        const base = k => k.replace(/\.(one|few|many)$/, '.other'); // a language may have more plural forms than English
        const have = [...new Set(Object.keys(dicts[id]).map(base))], want = [...new Set(Object.keys(en).map(base))];
        assert.deepEqual(want.filter(k => !have.includes(k)), [], 'missing');
        assert.deepEqual(have.filter(k => !want.includes(k)), [], 'unknown');
    });
    test(`${id}: same {placeholders} and markup as English in every text`, () => {
        // the plural forms of one key may need different ones ({n} can be left out of a form that is never used for 1), so compare one-to-one
        for (const k of Object.keys(en)) {
            if (dicts[id][k] === undefined) continue;
            assert.equal(tags(dicts[id][k]), tags(en[k]), `markup of ${k}`);
            if (/\.(one|few|many|other)$/.test(k)) continue;
            assert.equal(holes(dicts[id][k]), holes(en[k]), `placeholders of ${k}`);
        }
    });
    test(`${id}: has the plural forms of its language`, () => {
        const keys = Object.keys(en).filter(k => k.endsWith('.other')).map(k => k.slice(0, -6));
        for (const base of keys) for (const c of NEED[id]) assert.ok(dicts[id][`${base}.${c}`], `${base}.${c}`);
    });
    test(`${id}: plural forms of one key use the same placeholders`, () => {
        for (const k of Object.keys(dicts[id]).filter(k => k.endsWith('.other'))) {
            const base = k.slice(0, -6), want = holes(dicts[id][k]);
            for (const c of NEED[id]) assert.equal(holes(dicts[id][`${base}.${c}`]), want, `${base}.${c}`);
        }
    });
}

test('t fills {name}; tn picks the plural form and fills {n}', () => {
    assert.equal(i18n.t('conv.noRate', { code: 'XYZ' }), 'No exchange rate for XYZ.');
    assert.equal(i18n.t('no.such.key'), 'no.such.key');
    assert.equal(i18n.tn('chg.shaded', 1), '1 country · shaded on the globe');
    assert.equal(i18n.tn('chg.shaded', 3), '3 countries · shaded on the globe');
});

test('Ukrainian and Russian use their four plural forms', async () => {
    await i18n.setLang('uk');
    assert.deepEqual([1, 2, 5, 21].map(n => i18n.tn('chg.shaded', n)), ['1 країна', '2 країни', '5 країн', '21 країна'].map(s => s + ' · виділено на глобусі'));
    await i18n.setLang('ru');
    assert.deepEqual([1, 3, 11, 22].map(n => i18n.tn('tip.zones', n)), ['1 часовой пояс', '3 часовых пояса', '11 часовых поясов', '22 часовых пояса']);
});

test('country and currency names come from the browser; English keeps the data names', async () => {
    await i18n.setLang('uk');
    assert.equal(i18n.regionName('UA'), 'Україна');
    assert.match(i18n.currencyName('UAH'), /^Українська гривня$/i);
    assert.equal(i18n.currencyName('UAH')[0], 'У', 'starts with a capital');
    assert.equal(i18n.regionName('ZZ'), undefined, 'unknown code: no name, so the caller keeps the English one');
    await i18n.setLang('ru');
    assert.equal(i18n.regionName('DE'), 'Германия');
    assert.match(i18n.currencyName('EUR'), /^Евро$/i);
    await i18n.setLang('en');
    assert.equal(i18n.regionName('DE'), undefined);
    assert.equal(i18n.lang, 'en');
});

test('every country on the globe has a code the browser can name', async () => {
    const { ISO } = await import('../site/js/iso.js');
    await i18n.setLang('ru');
    const bad = Object.entries(ISO).filter(([, c]) => !i18n.regionName(c));
    await i18n.setLang('en');
    assert.deepEqual(bad, []);
});
