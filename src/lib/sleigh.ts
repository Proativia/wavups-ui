/**
 * Agenda do trenó do Natal (easter egg, PO 14/12/2026): raro e discreto. A primeira passagem é sorteada entre 3 e 8
 * minutos com a tela aberta; depois, ao menos 15 minutos entre uma e outra e no máximo 3 por dia por pessoa. O que já
 * passou hoje fica no navegador (localStorage), por produto.
 */

export const SLEIGH_FIRST_MIN_MS = 3 * 60_000;
export const SLEIGH_FIRST_MAX_MS = 8 * 60_000;
export const SLEIGH_GAP_MS = 15 * 60_000;
export const SLEIGH_MAX_PER_DAY = 3;

export interface SleighLog {
  /** Dia (AAAA-MM-DD, horário do aparelho) a que as passagens se referem. */
  day: string;
  /** Quantas vezes passou nesse dia. */
  count: number;
  /** Quando passou pela última vez (ms). */
  last: number;
}

export function sleighDay(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseSleighLog(raw: string | null | undefined, now: number): SleighLog {
  const empty: SleighLog = { day: sleighDay(now), count: 0, last: 0 };
  try {
    const data = JSON.parse(raw ?? '') as Partial<SleighLog>;
    if (data.day !== empty.day || typeof data.count !== 'number' || typeof data.last !== 'number') return empty;
    return { day: data.day, count: data.count, last: data.last };
  } catch {
    return empty;
  }
}

/**
 * Daqui a quantos ms o trenó deve passar, ou null se já passou as vezes do dia. `random` de 0 a 1 (Math.random)
 * sorteia a primeira passagem da tela aberta.
 */
export function nextSleighDelay(log: SleighLog, now: number, random: number): number | null {
  if (log.count >= SLEIGH_MAX_PER_DAY) return null;
  const first = SLEIGH_FIRST_MIN_MS + random * (SLEIGH_FIRST_MAX_MS - SLEIGH_FIRST_MIN_MS);
  const gapLeft = log.last ? log.last + SLEIGH_GAP_MS - now : 0;
  return Math.max(first, gapLeft);
}

export function recordSleigh(log: SleighLog, now: number): SleighLog {
  const day = sleighDay(now);
  return { day, count: (log.day === day ? log.count : 0) + 1, last: now };
}
