import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { ChevronLeft, ChevronRight, X, Timer, Check, PartyPopper } from 'lucide-react';
import { splitSteps, findTimes } from '../lib/cookingSteps';
import { useCookingTimer, useTimerLeft, fmtTimer } from '../lib/cookingTimer';
import { useBackHandler } from '../lib/backButton';

interface Props {
  name: string;
  instructions: string;
  ingredients: { name: string; amount: string }[];
  /** Mnożnik porcji z widoku przepisu — ilości w kroku „Składniki” są już przeliczone. */
  scaleAmount: (amount: string) => string;
  onClose: () => void;
}

// Ekran nie gaśnie, dopóki tryb gotowania jest otwarty (wtyczka na Androidzie, Wake Lock API w przeglądarce).
function useKeepAwake() {
  useEffect(() => {
    let sentinel: { release: () => Promise<void> } | null = null;
    const native = Capacitor.isNativePlatform();
    if (native) void KeepAwake.keepAwake().catch(() => {});
    else {
      const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      wl?.request('screen').then((s) => { sentinel = s; }).catch(() => {});
    }
    return () => {
      if (native) void KeepAwake.allowSleep().catch(() => {});
      else void sentinel?.release().catch(() => {});
    };
  }, []);
}

/**
 * Tryb gotowania: pełny ekran, duży tekst, jeden krok naraz (najpierw lista składników do odhaczenia),
 * przyciski i przesuwanie palcem, minutnik jednym dotknięciem przy czasie z instrukcji, ekran nie gaśnie.
 */
export default function CookingMode({ name, instructions, ingredients, scaleAmount, onClose }: Props) {
  const steps = useMemo(() => splitSteps(instructions), [instructions]);
  const hasIngredients = ingredients.length > 0;
  const total = steps.length + (hasIngredients ? 1 : 0) + 1; // + ekran końcowy
  const [page, setPage] = useState(0);
  const [have, setHave] = useState<Set<number>>(new Set());
  const timer = useCookingTimer();
  const left = useTimerLeft();
  const touchX = useRef<number | null>(null);

  useKeepAwake();
  useBackHandler(true, onClose);

  const go = (d: number) => setPage((p) => Math.min(total - 1, Math.max(0, p + d)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total]);

  const stepIndex = page - (hasIngredients ? 1 : 0); // -1 = składniki
  const isIngredients = hasIngredients && page === 0;
  const isEnd = page === total - 1;
  const step = !isIngredients && !isEnd ? steps[stepIndex] : '';
  const times = step ? findTimes(step) : [];
  const running = timer.endAt !== null;
  const timerActive = running || timer.pausedLeft !== null || timer.done;

  const startTimer = (seconds: number) => {
    timer.setPreset(seconds, name);
    timer.start(name);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-white dark:bg-gray-900 flex flex-col max-w-lg mx-auto"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* Nagłówek */}
      <div className="pt-[calc(var(--sa-top)+12px)] px-4 pb-3 flex items-center gap-3 border-b border-gray-100 dark:border-gray-800">
        <button onClick={onClose} className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-700 dark:text-gray-200" aria-label="Zamknij tryb gotowania">
          <X size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-500">Tryb gotowania</p>
          <p className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">{name}</p>
        </div>
        <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 tabular-nums">
          {isIngredients ? 'Składniki' : isEnd ? 'Koniec' : `${stepIndex + 1}/${steps.length}`}
        </span>
      </div>
      <div className="h-1 bg-gray-100 dark:bg-gray-800">
        <div className="h-full bg-orange-500 transition-all duration-300" style={{ width: `${((page + 1) / total) * 100}%` }} />
      </div>

      {/* Treść */}
      <div key={page} className="flex-1 overflow-y-auto px-5 py-6 view-enter">
        {isIngredients && (
          <>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Przygotuj składniki</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Odhacz to, co masz już na blacie.</p>
            <ul className="space-y-2">
              {ingredients.map((ing, i) => {
                const on = have.has(i);
                return (
                  <li key={i}>
                    <button
                      onClick={() => setHave((s) => { const n = new Set(s); if (on) n.delete(i); else n.add(i); return n; })}
                      className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${on ? 'bg-green-50 dark:bg-green-900/30' : 'bg-gray-50 dark:bg-gray-800'}`}
                    >
                      <span className={`w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 dark:border-gray-600'}`}>
                        {on && <Check size={14} />}
                      </span>
                      <span className={`flex-1 text-lg ${on ? 'line-through text-gray-400' : 'text-gray-800 dark:text-gray-100'}`}>{ing.name}</span>
                      <span className="text-base text-gray-500 dark:text-gray-400">{scaleAmount(ing.amount)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {step && (
          <>
            <p className="text-sm font-bold uppercase tracking-wide text-orange-500 mb-3">Krok {stepIndex + 1}</p>
            <p className="text-[1.6rem] leading-snug font-medium text-gray-900 dark:text-white">{step}</p>
            {times.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {times.map((t) => (
                  <button
                    key={t.seconds}
                    onClick={() => startTimer(t.seconds)}
                    className="flex items-center gap-2 rounded-full bg-orange-500 active:scale-95 text-white font-semibold px-4 py-2.5 shadow-md shadow-orange-500/30"
                  >
                    <Timer size={18} /> Minutnik {t.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {isEnd && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3">
            <div className="w-20 h-20 rounded-full bg-orange-100 dark:bg-orange-500/20 text-orange-500 flex items-center justify-center">
              <PartyPopper size={40} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Smacznego!</h2>
            <p className="text-gray-500 dark:text-gray-400">„{name}” gotowe.</p>
            <button onClick={onClose} className="mt-4 rounded-2xl bg-orange-500 text-white font-semibold px-8 py-3">Zakończ</button>
          </div>
        )}
      </div>

      {/* Minutnik (wspólny z resztą aplikacji — dzwoni też przy wygaszonym ekranie) */}
      {timerActive && (
        <div className="mx-4 mb-2 flex items-center gap-3 rounded-2xl bg-gray-900 dark:bg-gray-800 text-white px-4 py-2.5">
          <Timer size={18} className={timer.done ? 'text-green-400' : 'text-orange-400'} />
          <span className="text-xl font-bold tabular-nums">{timer.done ? 'Gotowe!' : fmtTimer(left)}</span>
          <span className="flex-1" />
          {!timer.done && (
            <button onClick={() => (running ? timer.pause() : timer.start(name))} className="text-sm font-semibold px-3 py-1 rounded-full bg-white/15">
              {running ? 'Pauza' : 'Wznów'}
            </button>
          )}
          <button onClick={() => timer.reset()} className="text-sm font-semibold px-3 py-1 rounded-full bg-white/15">Wyłącz</button>
        </div>
      )}

      {/* Nawigacja */}
      <div className="px-4 pt-2 pb-[calc(var(--sa-bottom)+16px)] flex gap-3">
        <button
          onClick={() => go(-1)}
          disabled={page === 0}
          className="flex-1 flex items-center justify-center gap-1 rounded-2xl py-4 text-lg font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-40"
        >
          <ChevronLeft size={22} /> Wstecz
        </button>
        {!isEnd && (
          <button
            onClick={() => go(1)}
            className="flex-[1.4] flex items-center justify-center gap-1 rounded-2xl py-4 text-lg font-semibold bg-orange-500 active:bg-orange-600 text-white"
          >
            {page === total - 2 ? 'Gotowe' : 'Dalej'} <ChevronRight size={22} />
          </button>
        )}
      </div>
    </div>
  );
}
