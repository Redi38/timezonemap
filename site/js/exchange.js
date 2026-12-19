// Money arithmetic and number text for the converter.  Pure functions: no page, no imports, so tests/exchange.test.mjs can run them.
// rates is {CODE: how many units of that currency one unit of the base (US dollar) buys}, as in rates.json.

export const hasRate = (rates, code) => Number.isFinite(rates[code]) && rates[code] > 0;

// amount of `from` as an amount of `to`; NaN when either currency has no rate.
export function convert(amount, from, to, rates) {
    if (!hasRate(rates, from) || !hasRate(rates, to)) return NaN;
    return (amount / rates[from]) * rates[to];
}

// The separators a locale writes numbers with.
function separators(locale) {
    const parts = new Intl.NumberFormat(locale).formatToParts(1000.5);
    const get = type => (parts.find(p => p.type === type) || { value: '' }).value;
    return { group: get('group'), decimal: get('decimal') };
}

// What the person typed as a number, or NaN.  Spaces (also the narrow and no-break ones) and apostrophes group digits; a comma or a
// dot is the decimal mark when it is the last one, and when it is the only one and not followed by exactly three digits.  "1,234"
// is the one ambiguous case ("1234" or "1.234"): it is read the way the locale writes numbers.  Negative numbers are not accepted.
export function parseAmount(text, locale = 'en') {
    const s = String(text).replace(/[\s\u00a0\u202f']/g, '');
    if (!/^(\d[\d.,]*|[.,]\d+)$/.test(s)) return NaN;
    const i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    if (i < 0) return Number(s);
    const sep = s[i], other = sep === '.' ? ',' : '.', frac = s.slice(i + 1);
    let decimal = s.split(sep).length === 2;   // the same mark twice or more: groups of thousands ("1.234.567")
    if (decimal && frac.length === 3 && !s.includes(other) && /^\d{1,3}$/.test(s.slice(0, i)) && s[0] !== '0') decimal = sep !== separators(locale).group;
    const group = decimal ? other : sep, whole = decimal ? s.slice(0, i) : s;
    // digits, or groups of exactly three after the first one: "1.234.567" is a number, "1..2" and "1.23.4" are not
    if (whole.includes(group) ? !new RegExp(`^\\d{1,3}(\\${group}\\d{3})+$`).test(whole) : /\D/.test(whole)) return NaN;
    const v = Number(whole.split(group).join('') + (decimal && frac ? '.' + frac : ''));
    return Number.isFinite(v) ? v : NaN;
}

// An amount of money in a currency, the way the locale writes it with the code ("USD 1,234.50", "1 234,50 USD").  Amounts below
// one cent keep three significant digits instead of rounding to zero (1 Indonesian rupiah is 0.00006 dollars).
export function formatMoney(value, code, locale) {
    if (!Number.isFinite(value)) return '';
    const tiny = value !== 0 && Math.abs(value) < 0.01;
    try {
        return new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'code', ...(tiny ? { maximumSignificantDigits: 3 } : null) }).format(value);
    } catch (e) {
        return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value) + ' ' + code;   // a code the browser does not know
    }
}

// An exchange rate with five significant digits: 41.235, 0.024253, 1,234,600.
export const formatRate = (x, locale) => new Intl.NumberFormat(locale, { maximumSignificantDigits: 5 }).format(x);
