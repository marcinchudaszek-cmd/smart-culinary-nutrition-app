// Podział instrukcji przepisu na kroki trybu gotowania i wyszukiwanie czasów („gotuj 45 minut”).

export interface StepTime {
  /** Tekst z instrukcji, np. „45 minut”, „1,5 godz.” */
  label: string;
  /** Czas do minutnika w sekundach (przy zakresie „10–15 minut” — górna wartość). */
  seconds: number;
}

/** Kroki z instrukcji: linie „1. …” (cały katalog), a gdy brak podziału — zdania grupowane po ~2. */
export function splitSteps(instructions: string): string[] {
  const text = (instructions || '').trim();
  if (!text) return [];
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) return lines.map((l) => l.replace(/^\d+[.)]\s*/, '').trim()).filter(Boolean);
  // Jeden akapit (przepisy własne / z internetu) — dzielimy na zdania i łączymy po dwa.
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const steps: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) steps.push(sentences.slice(i, i + 2).join(' '));
  return steps;
}

const TIME_RE = /(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(minut[a-zęy]*|min\.?|godzin[a-zęy]*|godz\.?|h\b)/gi;

/** Czasy wymienione w kroku (bez powtórzeń, maks. 3); pomija nierealne (< 1 min, > 12 godz.). */
export function findTimes(step: string): StepTime[] {
  const out: StepTime[] = [];
  for (const m of step.matchAll(TIME_RE)) {
    const hi = parseFloat((m[2] ?? m[1]).replace(',', '.'));
    const hours = /^(godz|h)/i.test(m[3]);
    const seconds = Math.round(hi * (hours ? 3600 : 60));
    if (seconds < 60 || seconds > 12 * 3600) continue;
    if (out.some((t) => t.seconds === seconds)) continue;
    out.push({ label: m[0].trim(), seconds });
    if (out.length === 3) break;
  }
  return out;
}
