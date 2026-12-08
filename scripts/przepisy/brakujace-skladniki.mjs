// Szuka składników wymienionych w instrukcji, których nie ma na liście składników przepisu.
// Uruchom z katalogu projektu: node scripts/przepisy/brakujace-skladniki.mjs [--json plik.json]
import fs from 'fs';

const evalArray = (src, marker) => {
  const a = src.indexOf('[', src.indexOf('=', src.indexOf(marker)));
  return eval(src.slice(a, src.indexOf('\n];', a) + 2));
};
const catalog = evalArray(fs.readFileSync('src/data/polishRecipes.ts', 'utf8'), 'export const POLISH_RECIPES');
const samples = evalArray(fs.readFileSync('src/store/useAppStore.ts', 'utf8'), 'const SAMPLE_RECIPES');

// [klucz, wzorzec w instrukcji, wzorzec na liście składników, przyprawa?]
// Przyprawa = pokryta pozycją „Przyprawy…” albo „do smaku”, jeśli taka jest na liście.
const VOCAB = [
  ['natka pietruszki', /\bnat(k|ce|ką|kę)\w*/i, /natk|pietruszk(a|i)? (natka|zielona)|zielona pietruszka|zieleni/i, false],
  ['pietruszka (korzeń)', /(?<!nat\w{1,4}\s)\bpietruszk\w*(?!\s+natk)/i, /pietruszk|włoszczyzn|warzywa na wywar/i, false],
  ['marchew', /\bmarch[wi]\w*|\bmarchew/i, /march|włoszczyzn|warzywa/i, false],
  ['seler', /\bseler\w*/i, /seler|włoszczyzn/i, false],
  ['por', /\bpor(em|u|a|y)?\b(?!\s+(?:dnia|roku))/i, /\bpor\b|pora|porem|włoszczyzn/i, false],
  ['cebula', /\bcebul\w*|\bszalot\w*/i, /cebul|szalot/i, false],
  ['czosnek', /\bczosn\w*|\bząb(ki|ek) czosnku/i, /czosn/i, false],
  ['ziemniaki', /\bziemniak\w*|\bkartof\w*/i, /ziemniak|kartof/i, false],
  ['jajka', /\bjaj(k|ek|ka|ko|kiem|kami|ami|a)\w*|\bżółtk\w*/i, /jaj|żółtk|białk/i, false],
  ['masło', /\bmasł\w*|\bmasel\w*/i, /masł|masło|masel|tłuszcz/i, false],
  ['olej / oliwa', /\bolej\w*|\boliw(a|ie|ą|y)\b|\boliwie\b/i, /olej|oliw|tłuszcz|smalec/i, false],
  ['mąka', /\bmą(k|ce|ką|kę)\w*/i, /mąk|maka/i, false],
  ['śmietana', /\bśmietan\w*/i, /śmietan|kremówk/i, false],
  ['mleko', /\bmle(k|ce|kiem)\w*/i, /mlek|mleko|mleczk/i, false],
  ['cukier', /\bcukr\w*|\bcukier\b/i, /cukier|cukr|słod|miód|syrop|ksylit|erytryt/i, false],
  ['miód', /\bmiod\w*|\bmiód\b/i, /miód|miod/i, false],
  ['cytryna', /\bcytryn\w*/i, /cytryn|limonk/i, false],
  ['koperek', /\bkop(er|r)\w*/i, /koper|kopr/i, false],
  ['szczypiorek', /\bszczypi\w*/i, /szczypi/i, false],
  ['bułka tarta', /\bbułk\w* tart\w*|\btartej bułce\b/i, /bułk\w* tart|panier/i, false],
  ['ryż', /\bry(ż|ż[uem])\w*/i, /ryż/i, false],
  ['groszek', /\bgroszek\w*|\bgroszk\w*/i, /groszek|groszk/i, false],
  ['ocet', /\boc(et|tu|tem)\b/i, /ocet|octu/i, false],
  ['musztarda', /\bmusztard\w*/i, /musztard/i, false],
  ['majonez', /\bmajonez\w*/i, /majonez/i, false],
  ['chrzan', /\bchrzan\w*/i, /chrzan/i, false],
  ['boczek', /\bboczek\w*|\bboczk\w*/i, /boczek|boczk|słonin/i, false],
  ['żelatyna', /\bżelatyn\w*/i, /żelatyn/i, false],
  ['drożdże', /\bdrożdż\w*/i, /drożdż/i, false],
  // przyprawy
  ['sól', /\bsol(ą|i)\b|\bsól\b|\bposól\w*|\bosolon\w*|\bsolą\b/i, /sól|soli|przypraw|do smaku/i, true],
  ['pieprz', /\bpieprz\w*|\bpopieprz\w*/i, /pieprz|przypraw|do smaku/i, true],
  ['majeranek', /\bmajeran\w*/i, /majeran|przypraw|do smaku/i, true],
  ['liść laurowy / ziele', /\bliś(ć|cie|ciem) laurow\w*|\bziel\w* angielsk\w*/i, /laurow|ziel|przypraw|do smaku/i, true],
];

function check(r) {
  const ingText = r.ingredients.map((i) => `${i.name} ${i.amount}`).join(' | ').toLowerCase();
  const hasSpices = /przypraw|do smaku/.test(ingText);
  const text = (r.instructions || '').toLowerCase();
  const missing = [];
  for (const [key, inInstr, inList, spice] of VOCAB) {
    if (inList.test(ingText)) continue;
    if (spice && hasSpices) continue;
    // Każde wystąpienie osobno — wystarczy jedno „prawdziwe” użycie w przygotowaniu.
    const re = new RegExp(inInstr.source, 'gi');
    let hit = null;
    for (const m of text.matchAll(re)) {
      const word = m[0];
      const before = text.slice(Math.max(0, m.index - 28), m.index);
      const after = text.slice(m.index + word.length, m.index + word.length + 8);
      const sentStart = Math.max(text.lastIndexOf('.', m.index - 1), text.lastIndexOf('\n', m.index - 1), text.lastIndexOf(';', m.index - 1));
      const sentence = text.slice(sentStart + 1, m.index);
      if (/\b(bez|zamiast|nie dodawaj|nie używaj|zamiennik\w*)\s+(\S+\s+)?$/.test(before)) continue; // „bez masła”
      if (/\b(lub|albo|ewentualnie|opcjonalnie)\s+(\S+\s+){0,2}$/.test(before)) continue;      // „masła lub oleju”
      if (/^\s+(lub|albo)\b/.test(after)) continue;                                            // „ryż lub makaron”
      if (/na mąkę|drożdżow|\bpory\b|naciow/.test(text.slice(m.index - 3, m.index + word.length + 6))) continue;
      const garnish = ['natka pietruszki', 'koperek', 'szczypiorek', 'cytryna'].includes(key);
      if (!garnish && /podawaj|podaj |serwuj|do podania|pasuje|świetn|smakuje/.test(sentence)) continue; // dodatki do podania
      hit = m;
      break;
    }
    if (!hit) continue;
    missing.push({ key, context: text.slice(Math.max(0, hit.index - 30), hit.index + 30).replace(/\s+/g, ' ') });
  }
  return missing;
}

const out = [];
for (const [src, list] of [['katalog', catalog], ['przykładowe', samples]]) {
  for (const r of list) {
    const missing = check(r);
    if (missing.length) out.push({ src, id: r.id, name: r.name, missing });
  }
}
const byKey = {};
for (const o of out) for (const m of o.missing) byKey[m.key] = (byKey[m.key] || 0) + 1;
if (process.argv.includes('--json')) fs.writeFileSync(process.argv[process.argv.indexOf('--json') + 1], JSON.stringify(out, null, 1));
else for (const o of out) console.log(`${o.id.padEnd(6)} ${o.name.slice(0, 40).padEnd(40)} brak: ${o.missing.map((m) => m.key).join(', ')}`);
console.log(`\nPrzepisów z brakami: ${out.length} / ${catalog.length + samples.length}`);
console.log('Wg składnika:', Object.entries(byKey).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
