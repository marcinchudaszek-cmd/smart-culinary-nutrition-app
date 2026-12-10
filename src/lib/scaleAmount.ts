// Przeliczanie ilości składnika na inną liczbę porcji, z zaokrągleniem „jak w kuchni”:
// gramy i mililitry do pełnych 5/10 (powyżej 1000 → kg / l), sztuki i łyżki do ćwiartek (½, ¼, ¾).
// Ilości bez liczby („do smaku”, „szczypta”, „pęczek”) zostają bez zmian.

const FRACTIONS: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

function parseNum(s: string): number {
  const t = s.replace(',', '.').trim();
  if (t.includes('/')) {
    const [a, b] = t.split('/').map(Number);
    return b ? a / b : NaN;
  }
  return Number(t);
}

/** Liczba „po ludzku”: ćwiartki ułamkami (1½, ¾), reszta z przecinkiem. */
function fmtCount(v: number): string {
  const q = Math.max(0.25, Math.round(v * 4) / 4);
  const whole = Math.floor(q);
  const frac = Math.round((q - whole) * 100) / 100;
  if (!frac) return String(whole);
  return (whole ? String(whole) : '') + FRACTIONS[frac];
}

function fmtDecimal(v: number): string {
  return (Math.round(v * 10) / 10).toString().replace('.', ',');
}

/** Gramy / mililitry: rozsądne zaokrąglenie i zamiana na kg / l przy dużych ilościach. */
function fmtMass(v: number, unit: string): string {
  const u = unit.toLowerCase();
  const big = u === 'g' ? 'kg' : u === 'ml' ? 'l' : null;
  if (big && v >= 1000) return `${fmtDecimal(v / 1000)} ${big}`;
  let r: number;
  if (v < 10) r = Math.round(v * 2) / 2;
  else if (v < 250) r = Math.round(v / 5) * 5;
  else r = Math.round(v / 10) * 10;
  return `${fmtDecimal(Math.max(r, 0.5))} ${unit}`;
}

const NUM = String.raw`(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)`;
const RE = new RegExp(String.raw`^\s*${NUM}(?:\s*[–-]\s*${NUM})?\s*(kg|g|ml|l|dag)?(?![a-ząćęłńóśźż])(.*)$`, 'i');

export function scaleAmount(amount: string, factor: number): string {
  if (!amount || Math.abs(factor - 1) < 1e-9) return amount;
  const m = amount.match(RE);
  if (!m) {
    // „pęczek”, „1 główka” bez liczby itp.: przy większej liczbie porcji dopisz krotność; „do smaku” bez zmian
    if (factor >= 1.5 && !/do smaku|szczypt|opcjonaln|odrobin/i.test(amount)) return `${amount} ×${fmtCount(factor)}`;
    return amount;
  }
  const [, a, b, unitRaw, rest] = m;
  const lo = parseNum(a) * factor;
  const hi = b ? parseNum(b) * factor : null;
  if (!isFinite(lo)) return amount;
  let unit = unitRaw ?? '';
  let mul = 1;
  if (unit.toLowerCase() === 'kg') { unit = 'g'; mul = 1000; }
  else if (unit.toLowerCase() === 'l') { unit = 'ml'; mul = 1000; }
  else if (unit.toLowerCase() === 'dag') { unit = 'g'; mul = 10; }
  if (unit) {
    const one = fmtMass(lo * mul, unit);
    if (hi === null) return one + rest;
    return `${fmtMass(lo * mul, unit).split(' ')[0]}–${fmtMass(hi * mul, unit)}${rest}`;
  }
  // sztuki, łyżki, ząbki, plastry, szklanki…
  const txt = hi === null ? fmtCount(lo) : `${fmtCount(lo)}–${fmtCount(hi)}`;
  return `${txt}${rest.startsWith(' ') || !rest ? '' : ' '}${rest}`;
}
