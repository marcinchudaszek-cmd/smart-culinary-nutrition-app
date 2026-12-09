# Zdjęcia przepisów — GOTOWE (9.12.2026)

Wszystkie 476 przepisów mają zdjęcia (wersja 3.21.0): 171 Wikimedia Commons, 24 Canva, 281 Dreamina.
**Nowe przepisy:** `node scripts/zdjecia/brak.mjs` → `node scripts/zdjecia/dreamina.mjs plan` → `run 3` (Seedream 5.0 Flash, 6 pkt za siatkę 6 zdjęć, konto Dreamina VIP, płótno w skrypcie) → `python scripts/zdjecia/publikuj.py` → push strony i aplikacji.
Canva ma bardzo mały limit kredytów AI — nie używać do większych partii.

---
Historia:

# Zdjęcia przepisów — stan prac (26.11.2026)

Cel: wszystkie przepisy (441 od 3.18.0 — usunięte duplikaty kr2, sm2, gr4) z autentycznymi zdjęciami (Commons + AI z Canvy), hostowane na
beagleapps.pl/apps/kulinapp/zdjecia/<id>.webp, z podpisami autorów w aplikacji.

## Zrobione
- `wybor.json`: 177 zdjęć (wydane w 3.17.0, 27.11; bez usuniętego sm2) — 171 z Wikimedia Commons (przejrzane ręcznie), 7 z AI (`ai/*.jpg`).
- `brak.json` (`node scripts/zdjecia/brak.mjs`): 299 przepisów bez zdjęcia (od 3.20.0: +35 świątecznych) — do wygenerowania w Canvie.
- Aplikacja: `src/data/photoCredits.ts` + podpis w `RecipeDetailView.tsx` (wydane w 3.17.0).
- **Reszta (299) po odnowieniu kredytów AI w Canvie** — potem `publikuj.py`, nowa wersja, push aplikacji i strony.

## Jak generować (sprawdzone)
1. `generate-image`, `aspectRatio: LANDSCAPE_16_9`, kolaż 3 kolumny × 2 rzędy (6 potraw, kolejność wierszami).
   Szablon promptu: zob. siatkę 1 w historii — „Kolaż 3 kolumny × 2 rzędy: sześć osobnych, autentycznych
   zdjęć domowych potraw… jak zrobione telefonem w polskiej domowej kuchni… Górny rząd od lewej: 1…, dolny…”.
2. `create-design`, `format: "Presentation (16:9)"`, `references: [mediaId]`, brief „wyłącznie załączony obraz
   na całą stronę, bez tekstu”.
3. `export-design` jpg **bez width/height** (z parametrem rozmiaru Canva zwraca „Not allowed to access design”)
   → 1920×1080, pole 640×540.
4. `python scripts/zdjecia/tnij-siatke.py siatka.jpg "id1 … id6"` (`-` pomija pole).
5. Gdy komplet: `python scripts/zdjecia/publikuj.py` → webp na stronie, podmiana `thumbnail`, podpisy.
   Potem podgląd, wersja 3.17.0 (79), AAB, push aplikacji i strony.

8.12.2026: Canva odblokowana na chwilę — siatki 2 i 3 wycięte (s2 s4 s6 s7 s8 m1, m2 m3 w1 w6 de2 de5),
potem znów limit po 3 generacjach. Kredyty wracają rzadko i jest ich mało: zaczynaj od siatek świątecznych.
Już wygenerowane, czekają na create-design (eksport):
- W1 = media `MAHdKimT2fw` → wg27 wg28 wg29 wg30 wg31 wg32
- W2 = media `MAHdKiq6IkY` → wg33 wg34 wg35 wg36 wg37 wg38
Do wygenerowania w pierwszej kolejności: W3 (wg39–wg44), W4 (wg45, bn17–bn21), W5 (bn22–bn27), W6 (bn28–bn32 + z13);
prompty w historii rozmowy z 8.12 (opis każdej potrawy w polu siatki).
Grupy po 6: `node -e "const b=require('./scripts/zdjecia/brak.json');for(let i=0;i<b.length;i+=6)console.log(b.slice(i,i+6).map(x=>x[0]+':'+x[1]).join(' | '))"`
