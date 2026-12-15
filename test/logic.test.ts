import { describe, expect, it } from 'vitest';
import { PRODUCT_THEMES } from '../src/generated/brand';
import { nextSleighDelay, parseSleighLog, recordSleigh } from '../src/lib/sleigh';
import { buildRows, firstEnabled, nextEnabled, placePopover } from '../src/lib/listbox';
import { DEFAULT_PREFS, parsePrefs, shouldCelebrate, showsWave } from '../src/lib/prefs';
import { formatWait, hourBars, rulerModel, seaState, waitLevel } from '../src/lib/sea';
import { contourPaths, wavePath } from '../src/lib/shapes';
import { initials, matches, norm, typeahead } from '../src/lib/text';
import { dayLabel, firstNameOf, greetingFor, greetingTitle } from '../src/lib/greeting';
import {
  CHRISTMAS_SOUND_LENGTH,
  CHRISTMAS_SOUND_NAMES,
  CHRISTMAS_SOUND_TRIM,
  NOTIFICATION_SOUND,
  SOUND_IDS,
  SOUND_LENGTH,
  SOUND_TRIM,
  SOUNDS,
  playSound,
  soundForNotification,
  soundName,
  startRingtone,
} from '../src/lib/sounds';
import { activeSeason, isChristmasSeason } from '../src/lib/season';

describe('estado do mar', () => {
  it('zero é mar calmo, até 8 é marola, acima é agitado', () => {
    expect(seaState(0)).toBe('calm');
    expect(seaState(1)).toBe('swell');
    expect(seaState(8)).toBe('swell');
    expect(seaState(9)).toBe('rough');
    expect(seaState(Number.NaN)).toBe('calm');
    expect(seaState(-3)).toBe('calm');
  });
  it('aceita limite próprio por tela', () => {
    expect(seaState(4, { swellMax: 3 })).toBe('rough');
  });
  it('tempo de espera ganha cor depois de 15 e de 60 min', () => {
    expect(waitLevel(14)).toBe('calm');
    expect(waitLevel(15)).toBe('swell');
    expect(waitLevel(60)).toBe('rough');
  });
  it('formata a espera em português', () => {
    expect(formatWait(0.4)).toBe('agora');
    expect(formatWait(8)).toBe('8 min');
    expect(formatWait(60)).toBe('1 h');
    expect(formatWait(65)).toBe('1 h 05');
    expect(formatWait(60 * 24)).toBe('1 dia');
    expect(formatWait(60 * 24 * 3)).toBe('3 dias');
  });
});

describe('régua de sondagem', () => {
  const m = rulerModel(12, 530);
  it('vai de 0 a 20 com rótulo a cada 5 e "20+" no fim', () => {
    expect(m.ticks).toHaveLength(21);
    expect(m.ticks.filter((t) => t.label).map((t) => t.label)).toEqual(['0', '5', '10', '15', '20+']);
    expect(m.ticks[0]?.x).toBe(8);
    expect(m.ticks[20]?.x).toBe(530 - 22);
  });
  it('faixas encostam uma na outra: calmo 0–1, marola 1–9, agitado 9–20', () => {
    const [calm, swell, rough] = m.zones;
    expect(calm?.x2).toBe(swell?.x1);
    expect(swell?.x2).toBe(rough?.x1);
    expect(swell?.x2).toBeCloseTo(m.ticks[9]?.x ?? 0);
  });
  it('o marcador para no fim da escala, mas guarda o valor real', () => {
    const big = rulerModel(37, 530);
    expect(big.marker.x).toBe(530 - 22);
    expect(big.marker.value).toBe(37);
    expect(big.marker.clamped).toBe(true);
  });
  it('barras por hora: a maior até agora vale 1 e as futuras ficam zeradas', () => {
    const bars = hourBars([2, 8, 4, 9, 9], 2);
    expect(bars.map((b) => b.height)).toEqual([0.25, 1, 0.5, 0, 0]);
    expect(bars[2]?.now).toBe(true);
    expect(bars[3]?.future).toBe(true);
  });
});

describe('busca e teclado do select', () => {
  const options = [
    { value: 'a', label: 'Negociação', group: 'Vendas' },
    { value: 'b', label: 'Proposta', group: 'Vendas', disabled: true },
    { value: 'c', label: 'Ganho', group: 'Fechamento', description: 'Pagamento confirmado' },
    { value: 'd', label: 'Perdido', group: 'Fechamento' },
  ];
  it('busca ignora acento e maiúsculas, e olha a descrição', () => {
    expect(norm('  NegociAÇÃO ')).toBe('negociacao');
    expect(matches('negociacao', 'Negociação')).toBe(true);
    expect(buildRows(options, 'pagamento').visible.map((o) => o.value)).toEqual(['c']);
  });
  it('põe o nome do grupo antes da primeira opção de cada grupo', () => {
    const { rows } = buildRows(options, '');
    expect(rows.map((r) => (r.kind === 'group' ? `#${r.label}` : r.option.value))).toEqual(['#Vendas', 'a', 'b', '#Fechamento', 'c', 'd']);
  });
  it('setas pulam opções desabilitadas e param nas pontas', () => {
    expect(nextEnabled(options, 0, 1)).toBe(2);
    expect(nextEnabled(options, 3, 1)).toBe(3);
    expect(nextEnabled(options, 2, -1)).toBe(0);
    expect(firstEnabled(options, true)).toBe(3);
  });
  it('busca por digitação continua depois da opção atual', () => {
    const labels = ['Ana', 'Bruno', 'Alice', 'Beatriz'];
    expect(typeahead(labels, 'a', 0)).toBe(2);
    expect(typeahead(labels, 'b', 2)).toBe(3);
    expect(typeahead(labels, 'z', 0)).toBe(-1);
  });
  it('abre para cima quando falta espaço embaixo', () => {
    const vp = { width: 1200, height: 800 };
    expect(placePopover({ top: 100, bottom: 140, left: 20, width: 300 }, vp).side).toBe('bottom');
    const up = placePopover({ top: 700, bottom: 740, left: 20, width: 300 }, vp);
    expect(up.side).toBe('top');
    expect(up.top + up.maxHeight).toBe(700 - 6);
  });
  it('não sai da tela pela direita e respeita a largura mínima', () => {
    const p = placePopover({ top: 100, bottom: 140, left: 1150, width: 80 }, { width: 1200, height: 800 });
    expect(p.width).toBe(220);
    expect(p.left + p.width).toBeLessThanOrEqual(1200 - 8);
  });
});

describe('preferências de experiência', () => {
  it('lê o que está salvo e ignora lixo', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{quebrado')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"celebrations":"big","sounds":false,"calmSea":"sim"}')).toEqual({ celebrations: 'big', sounds: false, calmSea: false, seasonal: true });
    expect(parsePrefs('{"seasonal":false}').seasonal).toBe(false);
  });
  it('"só as grandes" esconde as pequenas; "nenhuma" esconde tudo', () => {
    expect(shouldCelebrate({ ...DEFAULT_PREFS, celebrations: 'big' }, 'small')).toBe(false);
    expect(shouldCelebrate({ ...DEFAULT_PREFS, celebrations: 'big' }, 'big')).toBe(true);
    expect(shouldCelebrate({ ...DEFAULT_PREFS, celebrations: 'none' }, 'big')).toBe(false);
  });
  it('Mar calmo e movimento reduzido tiram a onda, não o aviso', () => {
    expect(showsWave({ ...DEFAULT_PREFS, calmSea: true }, false)).toBe(false);
    expect(showsWave(DEFAULT_PREFS, true)).toBe(false);
    expect(showsWave(DEFAULT_PREFS, false)).toBe(true);
  });
});

describe('marca', () => {
  it('cada produto tem a corrente completa (cor, tinta, hover, claro, tons)', () => {
    for (const id of ['crm', 'mail', 'finance', 'coworking'] as const) {
      const t = PRODUCT_THEMES[id];
      for (const v of [t.color, t.ink, t.hover, t.light, t.paper, t.mist, t.strong]) expect(v).toMatch(/^#[0-9A-F]{6}$/i);
    }
    expect(PRODUCT_THEMES.crm.ink).toBe('#6D28D9');
    expect(PRODUCT_THEMES.coworking.color).toBe('#10B981');
  });
  it('iniciais e desenhos', () => {
    expect(initials('Ana Ribeiro')).toBe('AR');
    expect(initials('joão')).toBe('JO');
    expect(initials('  ')).toBe('?');
    expect(contourPaths(0, 0, 3)).toHaveLength(3);
    expect(wavePath(10, 4, 50, 100, 40)).toBe('M0 10 q12.5 -4 25 0 t25 0 q12.5 -4 25 0 t25 0 V40 H0Z');
  });
});

describe('sons do mar', () => {
  // enum NotificationType do CRM (prisma8/contract.prisma) em 2026-12-07
  const CRM_TYPES = [
    'NEW_SCHEDULING', 'SCHEDULING_REMINDER', 'TASK_REMINDER', 'DEAL_REMINDER', 'CUSTOM_REMINDER', 'NEW_MESSAGE',
    'NEW_CUSTOMER_SERVED', 'NEW_LEAD', 'AUTOMATION', 'INTERNAL_CHAT_MESSAGE', 'INTERNAL_CHAT_MENTION', 'LEAD_ASSIGNED',
    'DEAL_ASSIGNED', 'TASK_ASSIGNED', 'INVOICE_PAID', 'INVOICE_OVERDUE', 'TASK_COMMENT', 'INVOICE_CREATED',
  ];
  it('todo tipo de notificação do CRM tem um som', () => {
    for (const t of CRM_TYPES) expect(NOTIFICATION_SOUND[t], t).toBeDefined();
    expect(soundForNotification('NEW_LEAD')).toBe('lead');
    expect(soundForNotification('INVOICE_PAID')).toBe('win');
    expect(soundForNotification('TIPO_NOVO')).toBe('info');
  });
  it('os 13 sons aprovados têm nome, ganho e duração', () => {
    expect(SOUND_IDS).toHaveLength(13);
    for (const id of SOUND_IDS) {
      expect(SOUNDS[id].name.length).toBeGreaterThan(0);
      expect(SOUND_TRIM[id]).toBeGreaterThan(0.4);
      expect(SOUND_TRIM[id]).toBeLessThan(1.5);
      expect(SOUND_LENGTH[id]).toBeGreaterThan(0.5);
    }
  });
  it('no servidor não toca e não quebra', () => {
    expect(() => playSound('message')).not.toThrow();
    const stop = startRingtone();
    expect(() => stop()).not.toThrow();
  });
});

describe('saudação do Seu dia', () => {
  // Horários em Brasília (UTC-3)
  const at = (hh: number, mm = 0) => new Date(Date.UTC(2026, 11, 7, hh + 3, mm));
  it('madrugada até 4h59, dia até 11h59, tarde até 17h59, noite depois', () => {
    expect(greetingFor(at(0))).toBe('Boa madrugada');
    expect(greetingFor(at(4, 59))).toBe('Boa madrugada');
    expect(greetingFor(at(5))).toBe('Bom dia');
    expect(greetingFor(at(11, 59))).toBe('Bom dia');
    expect(greetingFor(at(12))).toBe('Boa tarde');
    expect(greetingFor(at(17, 59))).toBe('Boa tarde');
    expect(greetingFor(at(18))).toBe('Boa noite');
    expect(greetingFor(at(20, 59))).toBe('Boa noite');
  });
  it('primeiro nome e título', () => {
    expect(firstNameOf('  João Pedro Souza ')).toBe('João');
    expect(firstNameOf(null)).toBe('');
    expect(greetingTitle('Ana Lima', at(9))).toBe('Bom dia, Ana');
    expect(greetingTitle('', at(9))).toBe('Bom dia');
  });
  it('data por extenso com inicial maiúscula', () => {
    expect(dayLabel(at(9))).toBe('Segunda-feira, 7 de dezembro');
  });
});

describe('clima de fim de ano (Natal)', () => {
  it('vale de 1º de dezembro a 6 de janeiro', () => {
    expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 11, 25))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 6, 23, 59))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 7))).toBe(false);
  });
  it('só com o produto participando e a pessoa com a chave ligada', () => {
    const christmas = new Date(2026, 11, 14);
    expect(activeSeason({ seasonal: true }, true, christmas)).toBe('christmas');
    expect(activeSeason({ seasonal: false }, true, christmas)).toBeNull();
    expect(activeSeason({ seasonal: true }, false, christmas)).toBeNull();
    expect(activeSeason({ seasonal: true }, true, new Date(2026, 6, 1))).toBeNull();
  });
  it('todo som tem a versão de Natal, com ganho e duração', () => {
    for (const id of SOUND_IDS) {
      expect(CHRISTMAS_SOUND_NAMES[id]).toBeTruthy();
      expect(CHRISTMAS_SOUND_TRIM[id]).toBeGreaterThan(0.4);
      expect(CHRISTMAS_SOUND_TRIM[id]).toBeLessThan(1.5);
      expect(CHRISTMAS_SOUND_LENGTH[id]).toBeGreaterThan(0.9);
    }
    expect(soundName('message', 'christmas')).toBe('Jingle bells');
    expect(soundName('message', null)).toBe(SOUNDS.message.name);
  });
});

describe('agenda do trenó do Natal', () => {
  const t0 = new Date(2026, 11, 20, 10, 0).getTime();
  it('a primeira passagem fica entre 3 e 8 minutos', () => {
    const log = parseSleighLog(null, t0);
    expect(nextSleighDelay(log, t0, 0)).toBe(3 * 60_000);
    expect(nextSleighDelay(log, t0, 1)).toBe(8 * 60_000);
  });
  it('respeita 15 minutos desde a última e para depois de 3 no dia', () => {
    let log = recordSleigh(parseSleighLog(null, t0), t0);
    expect(nextSleighDelay(log, t0 + 60_000, 0)).toBe(14 * 60_000);
    log = recordSleigh(recordSleigh(log, t0 + 20 * 60_000), t0 + 40 * 60_000);
    expect(log.count).toBe(3);
    expect(nextSleighDelay(log, t0 + 60 * 60_000, 0.5)).toBeNull();
  });
  it('zera no dia seguinte e ignora registro estragado', () => {
    const log = recordSleigh(parseSleighLog(null, t0), t0);
    const tomorrow = t0 + 24 * 3600_000;
    expect(parseSleighLog(JSON.stringify(log), tomorrow).count).toBe(0);
    expect(parseSleighLog('{nada', t0).count).toBe(0);
    expect(parseSleighLog(JSON.stringify(log), t0 + 1000).count).toBe(1);
  });
});
