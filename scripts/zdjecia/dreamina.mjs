// Generuje brakujące zdjęcia przepisów w Dreaminie (Seedream 5.0 Flash, siatka 3×2 w 16:9, 2560×1440)
// i tnie je na zdjęcia przepisów (tnij-siatke.py → scripts/zdjecia/ai/<id>.jpg + wybor.json).
// Uruchom z katalogu projektu:  node scripts/zdjecia/dreamina.mjs plan     (zapisuje plan-dreamina.json)
//                               node scripts/zdjecia/dreamina.mjs run [N]  (N równoległych, domyślnie 3)
// Wznawialne: siatki z gotowym plikiem PNG są pomijane. Postęp w scripts/zdjecia/siatki/dreamina.log.
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
const run = promisify(execFile);

const CLI = 'C:/Users/Ezra/bin/dreamina-canvas.exe';
const PROJECT = '3ce195f9-33fd-4eef-b002-7638240aa836'; // płótno „KulinApp zdjęcia przepisów”
const DIR = 'scripts/zdjecia/siatki';
const PLAN = 'scripts/zdjecia/plan-dreamina.json';
const LOG = `${DIR}/dreamina.log`;
const HEAD = 'Kolaż 3 kolumny × 2 rzędy: sześć osobnych, autentycznych zdjęć domowych potraw, równe pola oddzielone cienką białą linią, bez żadnych napisów ani tekstu. Każde pole: naturalne zdjęcie jak zrobione telefonem w polskiej domowej kuchni, cała potrawa w kadrze, zwykły talerz, miska lub naczynie, drewniany stół albo lniany obrus, miękkie światło dzienne, realistyczne porcje, lekkie niedoskonałości.';

// Opisy ręczne dla nowych potraw świątecznych (lepsze niż automatyczne podpowiedzi ze składników).
const DESC = {
  wg33: 'gładka szarawo-kremowa zupa z siemienia lnianego z porcją kaszy jaglanej w głębokim talerzu',
  wg34: 'ciemna zupa z suszonych śliwek z małymi kluseczkami w misce',
  wg35: 'kulebiak drożdżowy pokrojony w grube plastry, widoczny farsz z kiszonej kapusty i grzybów',
  wg36: 'złote paszteciki z ciasta francuskiego obok filiżanki czerwonego barszczu',
  wg37: 'pierogi z kaszą gryczaną i grzybami ze zeszkloną cebulką na talerzu',
  wg38: 'słodkie pierogi z suszonymi śliwkami polane roztopionym masłem i posypane cukrem',
  wg39: 'plastry faszerowanego szczupaka z plasterkami marchewki w lekkiej galarecie na półmisku',
  wg40: 'filet z sandacza polany brązowym masłem z posiekanym jajkiem i koperkiem, z ziemniakami',
  wg41: 'pieczony płat łososia z plastrami cytryny i koperkiem na blasze',
  wg42: 'tatar ze śledzia z drobno posiekaną cebulą i ogórkiem kiszonym uformowany w krąg na talerzu',
  wg43: 'kawałki śledzi w sosie miodowo-musztardowym z ziarnami gorczycy i cebulką na talerzyku',
  wg44: 'śledzie w żółtym sosie curry z jabłkiem i rodzynkami w miseczce',
  wg45: 'czerwony kisiel żurawinowy w dwóch szklankach',
  bn17: 'pasztet drobiowy z suszoną żurawiną pokrojony w plastry na desce',
  bn18: 'wegetariański pasztet z soczewicy i grzybów w plastrach',
  bn19: 'plastry galantyny z kurczaka z marchewką, groszkiem i jajkiem w środku na półmisku',
  bn20: 'medaliony z polędwiczki wieprzowej w ciemnym sosie śliwkowym na talerzu',
  bn21: 'pieczona karkówka pokrojona w plastry z ząbkami czosnku',
  bn22: 'pieczona rolada boczkowa pokrojona w plastry z chrupiącą skórką na desce',
  bn23: 'cały pieczony kurczak faszerowany bułką i natką, kawałek farszu obok',
  bn24: 'polędwica wołowa Wellington w złotym cieście francuskim przekrojona, różowe mięso w środku',
  bn25: 'sałatka z tartego selera z orzechami włoskimi i rodzynkami w misce',
  bn26: 'warstwowa sałatka gyros w szklanej misie z widocznymi warstwami',
  bn27: 'kawałek seromakowca z warstwą maku i sernika polany czekoladą',
  bn28: 'tiramisu piernikowe w szklanym naczyniu oprószone kakao',
  bn29: 'kawałek ciasta piernikowego z warstwą jabłek',
  bn30: 'trufle czekoladowe obtoczone w kakao i posiekanych orzechach na talerzyku',
  bn31: 'kokosanki ułożone na talerzu',
  bn32: 'dwa kubki gorącej czekolady z bitą śmietaną i cynamonem',
};

function evalArray(src, marker) {
  const a = src.indexOf('[', src.indexOf('=', src.indexOf(marker)));
  return eval(src.slice(a, src.indexOf('\n];', a) + 2));
}

function makePlan() {
  const catalog = evalArray(fs.readFileSync('src/data/polishRecipes.ts', 'utf8'), 'export const POLISH_RECIPES');
  const byId = new Map(catalog.map((r) => [r.id, r]));
  const missing = JSON.parse(fs.readFileSync('scripts/zdjecia/brak.json', 'utf8')).map((x) => x[0]);
  const xmas = missing.filter((id) => /^(wg|bn)\d/.test(id));
  // Najpierw ręcznie opisane świąteczne, potem pozostałe świąteczne, potem reszta.
  const order = [...xmas.filter((id) => DESC[id]), ...xmas.filter((id) => !DESC[id]), ...missing.filter((id) => !/^(wg|bn)\d/.test(id))];
  const describe = (id) => {
    if (DESC[id]) return DESC[id];
    const r = byId.get(id);
    const main = [...r.ingredients].filter((i) => i.calories > 0 && !/przypraw|sól|pieprz|woda/i.test(i.name))
      .sort((a, b) => b.calories - a.calories).slice(0, 3).map((i) => i.name.replace(/\s*\(.*?\)/g, '').toLowerCase());
    return `${r.name}${main.length ? ` (${main.join(', ')})` : ''}`;
  };
  const plan = [];
  for (let i = 0; i < order.length; i += 6) {
    const ids = order.slice(i, i + 6);
    const d = ids.map(describe);
    while (d.length < 6) d.push('talerz domowych pierogów z cebulką'); // wypełniacz pustego pola (nie trafia do aplikacji)
    const prompt = `${HEAD} Górny rząd od lewej: 1. ${d[0]}, 2. ${d[1]}, 3. ${d[2]}; dolny rząd od lewej: 4. ${d[3]}, 5. ${d[4]}, 6. ${d[5]}.`;
    plan.push({ n: plan.length + 1, ids, prompt });
  }
  fs.writeFileSync(PLAN, JSON.stringify(plan, null, 1));
  console.log(`Plan: ${plan.length} siatek, ${order.length} przepisów (świąteczne: ${xmas.length}), ok. ${plan.length * 6} punktów`);
}

const log = (s) => { const line = `${new Date().toISOString().slice(11, 19)} ${s}`; fs.appendFileSync(LOG, line + '\n'); console.log(line); };
const json = (out) => JSON.parse(out.slice(out.indexOf('{')));

const pngOf = (g) => `${DIR}/dreamina-${String(g.n).padStart(2, '0')}.png`;

async function generate(g) {
  const png = pngOf(g);
  if (!fs.existsSync(png)) {
    const { stdout } = await run(CLI, ['node', 'create', 'image', '--project-id', PROJECT, '--mode', 't2i', '--model', 'seedream_5.0_flash',
      '--ratio', '16:9', '--resolution', '2K', '--count', '1', '--prompt', g.prompt, '--title', `Przepisy ${g.n}`,
      '--run', '--credit-ceiling', '6', '--non-interactive', '--format', 'json'], { maxBuffer: 1 << 24 });
    const submitId = (stdout.match(/"submitId":"([^"]+)"/) || [])[1];
    if (!submitId) throw new Error(`siatka ${g.n}: brak submitId — ${stdout.slice(0, 300)}`);
    const w = await run(CLI, ['operation', 'wait', submitId, '--project-id', PROJECT, '--format', 'json'], { maxBuffer: 1 << 24, timeout: 15 * 60e3 });
    const rid = (w.stdout.match(/"resourceId":"([^"]+)"/) || [])[1];
    if (!rid) throw new Error(`siatka ${g.n}: brak wyniku — ${w.stdout.slice(0, 300)}`);
    await run(CLI, ['resource', 'download', rid, '--project-id', PROJECT, '--output', png, '--format', 'json'], { maxBuffer: 1 << 24 });
  }
}

async function cut(g) {
  const ids = [...g.ids]; while (ids.length < 6) ids.push('-');
  await run('python', ['scripts/zdjecia/tnij-siatke.py', pngOf(g), ids.join(' ')], { env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  log(`siatka ${g.n} gotowa: ${g.ids.join(' ')}`);
}

async function runAll(par) {
  const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
  let next = 0, fails = 0, stop = false;
  // Generowanie równolegle; tnij-siatke.py zapisuje wybor.json, więc cięcie szeregowo (kolejka).
  let cutQueue = Promise.resolve();
  const worker = async () => {
    while (!stop && next < plan.length) {
      const g = plan[next++];
      try {
        await generate(g);
        cutQueue = cutQueue.then(() => cut(g));
        await cutQueue;
      } catch (e) {
        fails++; log(`BŁĄD siatka ${g.n}: ${e.message.slice(0, 400)}`);
        if (/credit|ceiling|insufficient|quota/i.test(e.message)) stop = true;
      }
    }
  };
  await Promise.all(Array.from({ length: par }, worker));
  log(`koniec: ${plan.length} siatek, błędów ${fails}`);
}

const [cmd, n] = process.argv.slice(2);
if (cmd === 'plan') makePlan();
else if (cmd === 'run') await runAll(Number(n) || 3);
else console.log('użycie: plan | run [N]');
