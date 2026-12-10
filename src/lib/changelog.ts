// Lista nowości pokazywana w okienku „Co nowego” po aktualizacji aplikacji.
// Przy każdym wydaniu dopisz wpis NA POCZĄTKU (wersja = versionName z android/app/build.gradle).
export interface ChangelogEntry {
  version: string;
  date: string;
  items: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '3.22.0',
    date: 'grudzień 2026',
    items: [
      'Wybierz, na ile porcji gotujesz — np. zupę na 2 zamiast 8; ilości składników przeliczą się i zaokrąglą (250 g, ½ szt)',
      'Przeliczone ilości widać też w trybie gotowania',
      'Dziennik: wybierz, ile porcji zjadłeś (½, 1, 1½, 2)',
    ],
  },
  {
    version: '3.21.0',
    date: 'grudzień 2026',
    items: [
      'Każdy z 476 przepisów ma teraz własne zdjęcie potrawy — także wszystkie potrawy wigilijne i świąteczne',
    ],
  },
  {
    version: '3.20.1',
    date: 'grudzień 2026',
    items: [
      'Uzupełnione listy składników w ponad 200 przepisach — wszystko, co pada w instrukcji (pietruszka, seler, natka, koperek, mąka do obtoczenia, ogórek, imbir i inne), jest teraz na liście i w liście zakupów',
      'Kalorie i makro przeliczone z dopisanymi składnikami',
    ],
  },
  {
    version: '3.20.0',
    date: 'grudzień 2026',
    items: [
      '19 nowych potraw wigilijnych: sos z suszonych grzybów, kulebiak, paszteciki do barszczu, żur wigilijny, siemieniotka, pierogi z kaszą i grzybami, szczupak po żydowsku, nowe śledzie i więcej',
      '16 nowych przepisów na Boże Narodzenie: pasztety (także z soczewicy), galantyna, polędwiczki w sosie śliwkowym, Wellington, seromakowiec, tiramisu piernikowe, trufle',
      'Wszystkie nowe przepisy z kaloriami i makro liczonymi ze składników',
    ],
  },
  {
    version: '3.19.0',
    date: 'listopad 2026',
    items: [
      'Tryb gotowania krok po kroku — duży tekst, przesuwanie palcem, ekran nie gaśnie',
      'Lista składników do odhaczenia przed gotowaniem',
      'Minutnik jednym dotknięciem przy czasie podanym w kroku przepisu',
    ],
  },
  {
    version: '3.18.0',
    date: 'listopad 2026',
    items: [
      'Powiadomienie o nowej wersji — aktualizację pobierzesz prosto z aplikacji',
      'Okienko „Co nowego” po każdej aktualizacji',
      'Poprawione ilości składników, kalorie i makro w części przepisów',
      'Usunięte zdublowane przepisy w katalogu',
    ],
  },
  {
    version: '3.17.0',
    date: 'listopad 2026',
    items: [
      'Prawdziwe zdjęcia potraw przy 178 przepisach (z Wikimedia Commons, z podpisem autora)',
    ],
  },
  {
    version: '3.16.0',
    date: 'listopad 2026',
    items: [
      'Menu wigilijne z listą zakupów i planem przygotowań',
      'Kopia zapasowa danych w Ustawieniach',
      'Edycja i cofanie wpisów w dzienniku, minutnik gotowania',
      'Makroskładniki we wszystkich przepisach',
    ],
  },
];

const KEY = 'kulinapp.lastSeenVersion';

function cmp(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

function read(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function markVersionSeen(version: string) {
  try { localStorage.setItem(KEY, version); } catch { /* bez pamięci */ }
}

/**
 * Wpisy do pokazania po aktualizacji. Pusta lista = nic nie pokazujemy.
 * Nowa instalacja (onboarding jeszcze nie przeszedł) tylko zapamiętuje wersję.
 * Użytkownik sprzed wersji 3.18.0 nie ma zapisanej wersji — pokazujemy mu dwa ostatnie wydania.
 */
export function pendingChangelog(current: string, existingUser: boolean): ChangelogEntry[] {
  const seen = read();
  if (seen === current) return [];
  if (!existingUser) {
    markVersionSeen(current);
    return [];
  }
  const upToCurrent = CHANGELOG.filter((e) => cmp(e.version, current) <= 0);
  if (!seen) return upToCurrent.slice(0, 2);
  return upToCurrent.filter((e) => cmp(e.version, seen) > 0).slice(0, 4);
}
