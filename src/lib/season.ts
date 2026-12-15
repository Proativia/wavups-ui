import type { ExperiencePrefs } from './prefs';

/** Tema dos sons e do símbolo: o mar o ano todo e o Natal na época (decisão do PO em 14/12/2026). */
export type Season = 'christmas';

/** Natal: de 1º de dezembro a 6 de janeiro (Dia de Reis), no horário do aparelho. Volta ao mar sozinho no dia 7. */
export function isChristmasSeason(now: Date = new Date()): boolean {
  const month = now.getMonth();
  return month === 11 || (month === 0 && now.getDate() <= 6);
}

/** A época que vale agora para a pessoa: só com o produto participando e a preferência "Clima de fim de ano" ligada. */
export function activeSeason(prefs: Pick<ExperiencePrefs, 'seasonal'>, enabled: boolean, now: Date = new Date()): Season | null {
  return enabled && prefs.seasonal && isChristmasSeason(now) ? 'christmas' : null;
}
