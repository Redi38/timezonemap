// Tests for the converter's arithmetic and number text in site/js/exchange.js.  Run from the repo root:  node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const { convert, hasRate, parseAmount, formatMoney, formatRate } = await import('../site/js/exchange.js');
const rates = { USD: 1, EUR: 0.5, UAH: 40, JPY: 150, BAD: 0, NAN: NaN };

test('convert goes through the base currency in both directions', () => {
    assert.equal(convert(100, 'USD', 'UAH', rates), 4000);
    assert.equal(convert(4000, 'UAH', 'USD', rates), 100);
    assert.equal(convert(80, 'UAH', 'EUR', rates), 1);
    assert.equal(convert(0, 'EUR', 'JPY', rates), 0);
    const there = convert(123.45, 'EUR', 'JPY', rates);
    assert.ok(Math.abs(convert(there, 'JPY', 'EUR', rates) - 123.45) < 1e-9, 'and back again');
});

test('a currency without a usable rate gives NaN, not a wrong number', () => {
    assert.ok(Number.isNaN(convert(1, 'USD', 'XXX', rates)));
    assert.ok(Number.isNaN(convert(1, 'BAD', 'USD', rates)), 'a zero rate would divide by zero');
    assert.ok(Number.isNaN(convert(1, 'NAN', 'USD', rates)));
    assert.deepEqual(['USD', 'XXX', 'BAD', 'NAN'].map(c => hasRate(rates, c)), [true, false, false, false]);
});

test('parseAmount reads plain, grouped and decimal numbers', () => {
    const cases = [['100', 100], ['0', 0], ['12.5', 12.5], ['12,5', 12.5], ['.5', 0.5], [' 1 234 ', 1234], ['1\u00a0234,5', 1234.5], ['1\u202f234.5', 1234.5], ["1'234.5", 1234.5],
        ['1,234.56', 1234.56], ['1.234,56', 1234.56], ['1,234,567', 1234567], ['1.234.567', 1234567], ['1.234.567,5', 1234567.5], ['0,123', 0.123]];
    for (const [text, want] of cases) assert.equal(parseAmount(text, 'en'), want, text);
});

test('"1,234" and "1.234" are read the way the locale writes numbers', () => {
    assert.equal(parseAmount('1,234', 'en'), 1234);
    assert.equal(parseAmount('1.234', 'en'), 1.234);
    assert.equal(parseAmount('1.234', 'de'), 1234);
    assert.equal(parseAmount('1,234', 'de'), 1.234);
    assert.equal(parseAmount('1,234', 'ru'), 1.234);
    assert.equal(parseAmount('1.234', 'ru'), 1.234);
});

test('parseAmount rejects what is not a plain non-negative number', () => {
    for (const bad of ['', '  ', 'abc', '12abc', '-5', '+5', '1e3', '1..2', '$5', 'NaN', '∞']) assert.ok(Number.isNaN(parseAmount(bad)), JSON.stringify(bad));
});

test('formatMoney writes the code with the amount in the locale', () => {
    assert.match(formatMoney(1234.5, 'USD', 'en').replace(/\s/g, ' '), /^USD 1,234\.50$/);
    assert.match(formatMoney(1234.5, 'EUR', 'de').replace(/\s/g, ' '), /^1\.234,50 EUR$/);
    assert.match(formatMoney(1234.5, 'UAH', 'ru').replace(/\s/g, ' '), /^1 234,50 UAH$/);
    assert.match(formatMoney(150, 'JPY', 'en').replace(/\s/g, ' '), /^JPY 150$/, 'the currency decides the decimals');
    assert.equal(formatMoney(NaN, 'USD', 'en'), '');
});

test('amounts below one cent keep their significant digits', () => {
    assert.match(formatMoney(0.0000601234, 'USD', 'en'), /0\.0000601/);
    assert.match(formatMoney(0, 'USD', 'en'), /0\.00/);
});

test('formatRate keeps five significant digits', () => {
    assert.equal(formatRate(41.234567, 'en'), '41.235');
    assert.equal(formatRate(0.0242534, 'en'), '0.024253');
    assert.equal(formatRate(1234567.8, 'en'), '1,234,600');
    assert.equal(formatRate(41.234567, 'de'), '41,235');
});
