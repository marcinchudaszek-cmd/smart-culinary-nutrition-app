// Dopisuje do list składników to, co instrukcja wymienia, a czego na liście brakuje
// (wynik brakujace-skladniki.mjs po ręcznym przeglądzie: wykluczenia i zamiany poniżej).
// Przelicza totalCalories i makro (z bazy skladniki.mjs). Uruchom z katalogu projektu:
//   node scripts/przepisy/uzupelnij-skladniki.mjs braki.json [--zapisz]
import fs from 'fs';
import { DB } from './skladniki.mjs';

const [jsonPath] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ZAPISZ = process.argv.includes('--zapisz');
const braki = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

// Fałszywe alarmy z przeglądu (id:klucz): podpowiedź podania, zamiennik, „bez …”, inne znaczenie słowa.
const SKIP = new Set(['lc3:mąka', 'f42:mąka', 'bn32:mąka', 'sw4:drożdże', 'nk20:cytryna', 'bn2:ziemniaki', 'wg32:jajka',
  'wg5:olej / oliwa', 'nk18:ryż', 'custom-70:koperek', 'custom-81:koperek', 'db5:koperek', 'db19:koperek', 'sa11:ocet', 'db35:sól']);
// „Pietruszka” w tych przepisach to natka (do posypania / świeże zioło), nie korzeń.
const PARSLEY_LEAF = new Set(['db14', 'f13', 'm8', 'db18', 'kr8', 'sm3', 'gr13', 'nk12', 's19', 'p9', 'sm4', 'w4', 'w7']);

// klucz → [nazwa, ilość, gramy, klucz w bazie] (gramy 0 = bez kalorii)
const DEF = {
  'natka pietruszki': ['Natka pietruszki', 'pęczek', 15, 'natka'],
  'pietruszka (korzeń)': ['Pietruszka (korzeń)', '1 szt', 100, 'pietruszka'],
  seler: ['Seler (korzeń)', '1/4 szt', 120, 'seler'],
  por: ['Por', '1 szt', 150, 'por'],
  koperek: ['Koperek', 'pęczek', 15, 'koperek'],
  szczypiorek: ['Szczypiorek', 'pęczek', 15, 'szczypiorek'],
  cytryna: ['Cytryna (sok)', '1/2 szt', 50, 'cytryna'],
  ocet: ['Ocet', '1 łyżka', 15, 'ocet'],
  czosnek: ['Czosnek', '2 ząbki', 10, 'czosnek'],
  'mąka': ['Mąka pszenna (do obtoczenia)', '2 łyżki', 20, 'maka_pszenna'],
  cukier: ['Cukier', 'szczypta', 3, 'cukier'],
  musztarda: ['Musztarda', '1 łyżeczka', 10, 'musztarda'],
  'miód': ['Miód', '1 łyżeczka', 8, 'miod'],
  cebula: ['Cebula', '1 szt', 100, 'cebula'],
  groszek: ['Groszek mrożony', '100 g', 100, 'groszek'],
  mleko: ['Mleko', '50 ml', 50, 'mleko'],
  'ogórek': ['Ogórek', '1 szt', 150, 'ogorek'],
  'ogórek kiszony': ['Ogórek kiszony', '2 szt', 150, 'ogorek_kiszony'],
  imbir: ['Imbir świeży', '2 cm', 10, 'imbir'],
  papryka: ['Papryka', '1 szt', 150, 'papryka'],
  sezam: ['Sezam', '1 łyżka', 10, 'sezam'],
};
// Wyjątki dla konkretnych przepisów
const OVERRIDE = {
  'db8:mąka': ['Mąka kukurydziana (do zagęszczenia)', '1 łyżeczka', 5, 'maka_ziemniaczana'],
  'f33:cebula': ['Cebula dymka', '2 szt', 30, 'cebula'],
  'db30:cebula': ['Cebula dymka', '1 szt', 15, 'cebula'],
  'f39:cebula': ['Cebula czerwona', '1/2 szt', 50, 'cebula'],
  'nk23:czosnek': ['Czosnek granulowany', '1 łyżeczka', 0, null],
  'wg29:mleko': ['Mleko', 'odrobina (30 ml)', 30, 'mleko'],
  'p13:mleko': ['Mleko (do namoczenia)', '250 ml', 0, null],
  'sw11:mleko': ['Mleko (do namoczenia)', '250 ml', 0, null],
  'wg13:mleko': ['Mleko (do namoczenia)', '250 ml', 0, null],
  'custom-22:cytryna': ['Cytryna (na lukier)', '1/2 szt', 50, 'cytryna'],
  'custom-45:cytryna': ['Skórka z cytryny', '1 szt', 0, null],
  'db28:cytryna': ['Skórka z cytryny', '1/2 szt', 0, null],
  'f26:sezam': ['Olej sezamowy', '1 łyżka', 10, 'olej'],
};

const r1 = (x) => Math.round(x * 10) / 10;
const files = { katalog: 'src/data/polishRecipes.ts', 'przykładowe': 'src/store/useAppStore.ts' };
const srcs = Object.fromEntries(Object.entries(files).map(([k, p]) => [k, fs.readFileSync(p, 'utf8')]));
const log = [];

for (const b of braki) {
  const keys = new Set();
  for (const m of b.missing) {
    let k = m.key;
    if (SKIP.has(`${b.id}:${k}`)) continue;
    if (k === 'pietruszka (korzeń)' && PARSLEY_LEAF.has(b.id)) k = 'natka pietruszki';
    keys.add(k);
  }
  if (!keys.size) continue;

  let src = srcs[b.src];
  const start = src.indexOf(`id: '${b.id}',`);
  if (start < 0) throw new Error('brak ' + b.id);
  const ingAt = src.indexOf('ingredients: [', start);
  const arrStart = ingAt + 'ingredients: '.length;
  let depth = 0, arrEnd = arrStart;
  for (let i = arrStart; i < src.length; i++) {
    if (src[i] === '[') depth++;
    else if (src[i] === ']') { depth--; if (!depth) { arrEnd = i + 1; break; } }
  }
  const arr = eval(src.slice(arrStart, arrEnd));
  const names = arr.map((i) => i.name.toLowerCase()).join(' | ');
  const add = [];
  let dP = 0, dC = 0, dF = 0;
  const spices = [];
  if (keys.has('sól')) spices.push('sól');
  if (keys.has('pieprz')) spices.push('pieprz');
  for (const k of keys) {
    if (k === 'sól' || k === 'pieprz') continue;
    const def = OVERRIDE[`${b.id}:${k}`] || DEF[k];
    if (!def) { log.push(`!! brak definicji ${k} (${b.id})`); continue; }
    const [name, amount, g, key] = def;
    if (names.includes(name.toLowerCase().split(' (')[0])) continue;
    const v = key ? DB[key] : null;
    if (key && !v) throw new Error('brak w bazie ' + key);
    const kcal = v ? Math.round((g * v[0]) / 100) : 0;
    if (v) { dP += (g * v[1]) / 100; dC += (g * v[2]) / 100; dF += (g * v[3]) / 100; }
    add.push({ name, amount, calories: kcal });
  }
  if (spices.length) {
    const label = spices.length === 2 ? 'Przyprawy (sól, pieprz)' : spices[0] === 'sól' ? 'Sól' : 'Pieprz';
    add.push({ name: label, amount: spices.length === 2 ? 'do smaku' : (spices[0] === 'sól' ? 'szczypta' : 'do smaku'), calories: 0 });
  }
  if (!add.length) continue;

  // Nowe pozycje przed końcowymi „Przyprawy…”, żeby przyprawy zostały na końcu listy.
  const tailIdx = arr.findIndex((i) => /^przypraw/i.test(i.name));
  const merged = tailIdx >= 0 ? [...arr.slice(0, tailIdx), ...add, ...arr.slice(tailIdx)] : [...arr, ...add];
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const item = (i) => `{ name: '${esc(i.name)}', amount: '${esc(i.amount)}', calories: ${i.calories} }`;
  const oldArr = src.slice(arrStart, arrEnd);
  let newArr;
  if (oldArr.includes('\n')) {
    const indent = (oldArr.match(/\n(\s*)\{/) || [, '      '])[1];
    const closeIndent = (oldArr.match(/\n(\s*)\]$/) || [, '    '])[1];
    newArr = `[\n${merged.map((i) => indent + item(i) + ',').join('\n')}\n${closeIndent}]`;
  } else newArr = `[${merged.map(item).join(', ')}]`;
  src = src.slice(0, arrStart) + newArr + src.slice(arrEnd);

  const addKcal = add.reduce((s, i) => s + i.calories, 0);
  const tAt = src.indexOf('totalCalories: ', arrStart);
  src = src.replace(new RegExp(`(^[\\s\\S]{${tAt}}totalCalories: )(\\d+)`), (_, pre, t) => pre + (Number(t) + addKcal));
  const nextId = src.indexOf("id: '", tAt);
  const mAt = src.indexOf('macros: {', tAt);
  if (mAt > 0 && (nextId < 0 || mAt < nextId) && (dP || dC || dF)) {
    const mEnd = src.indexOf('}', mAt);
    const mm = src.slice(mAt, mEnd + 1).match(/protein: ([\d.]+), carbs: ([\d.]+), fat: ([\d.]+)/);
    if (mm) src = src.slice(0, mAt) + `macros: { protein: ${r1(+mm[1] + dP)}, carbs: ${r1(+mm[2] + dC)}, fat: ${r1(+mm[3] + dF)} }` + src.slice(mEnd + 1);
  }
  srcs[b.src] = src;
  log.push(`${b.id.padEnd(10)} ${b.name.slice(0, 38).padEnd(38)} + ${add.map((i) => `${i.name} (${i.amount}${i.calories ? `, ${i.calories} kcal` : ''})`).join('; ')}`);
}
console.log(log.join('\n'));
console.log(`\nUzupełnione przepisy: ${log.filter((l) => !l.startsWith('!!')).length}`);
if (ZAPISZ) for (const [k, p] of Object.entries(files)) fs.writeFileSync(p, srcs[k]);
