// Saudação do Seu dia, igual em todos os produtos: "Bom dia, João" com a data por extenso embaixo.

const TIME_ZONE = 'America/Sao_Paulo';

/** Hora (0 a 23) no fuso informado. */
function hourIn(date: Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(date));
}

/** "Boa madrugada" (0h às 4h59), "Bom dia" (5h às 11h59), "Boa tarde" (12h às 17h59) ou "Boa noite" (18h em diante). */
export function greetingFor(date: Date, timeZone: string = TIME_ZONE): string {
  const hour = hourIn(date, timeZone);
  if (hour < 5) return 'Boa madrugada';
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Primeiro nome ("João Pedro Souza" → "João"); vazio quando não há nome. */
export function firstNameOf(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/** "Bom dia, João" (ou só "Bom dia" sem nome). */
export function greetingTitle(name: string | null | undefined, date: Date, timeZone: string = TIME_ZONE): string {
  const first = firstNameOf(name);
  const greeting = greetingFor(date, timeZone);
  return first ? `${greeting}, ${first}` : greeting;
}

/** "Segunda-feira, 7 de dezembro". */
export function dayLabel(date: Date, timeZone: string = TIME_ZONE): string {
  const text = new Intl.DateTimeFormat('pt-BR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
