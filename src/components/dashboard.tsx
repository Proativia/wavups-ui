'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { dayLabel, greetingFor, greetingTitle } from '../lib/greeting';
import { formatWait, hourBars, rulerModel, seaState, waitLevel, type SeaState } from '../lib/sea';
import { contourPaths } from '../lib/shapes';
import { cx } from './brand';
import { ScrollArea } from './scroll-area';
import { Avatar, SeaChip } from './signals';

/* ── Cabeçalho de página ──────────────────────────────────────────────────────────────────────────────────── */

export interface PageHeaderProps {
  title: ReactNode;
  /** Uma frase sobre o que a página mostra ou o dia ("Domingo, 7 de dezembro · 3 pessoas esperando"). */
  subtitle?: ReactNode;
  /** Ações à direita (sino, botão primário). */
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <header className={cx('wv-ph', className)}>
      <div>
        <h1 className="wv-ph__title">{title}</h1>
        {subtitle ? <p className="wv-ph__subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="wv-ph__actions">{actions}</div> : null}
    </header>
  );
}

/* ── Cabeçalho do Seu dia ──────────────────────────────────────────────────────────────────────────────────── */

export interface DayHeaderProps {
  /**
   * Nome da pessoa (usa só o primeiro): "Bom dia, João". `undefined` = ainda carregando (mostra um espaço pulsando no
   * lugar do nome, para a saudação nunca aparecer sozinha e depois mudar).
   */
  name?: string | null;
  /** Fuso da saudação e da data (padrão: America/Sao_Paulo). */
  timeZone?: string;
  /** Complemento depois da data ("Espaço VIP"): "Segunda-feira, 7 de dezembro · Espaço VIP". */
  detail?: ReactNode;
  actions?: ReactNode;
  className?: string;
  /** data-testid do título (padrão: day-greeting). */
  titleTestId?: string;
}

/**
 * O título do Seu dia, igual em todos os produtos: "Bom dia, João" (boa madrugada, bom dia, boa tarde, boa noite) e a data
 * por extenso embaixo. A saudação é calculada uma vez na montagem e acompanha a hora a cada minuto.
 */
export function DayHeader({ name, timeZone, detail, actions, className, titleTestId = 'day-greeting' }: DayHeaderProps) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const date = dayLabel(now, timeZone);
  return (
    <PageHeader
      title={
        name === undefined ? (
          <span data-testid={titleTestId} data-loading="true" suppressHydrationWarning>
            {greetingFor(now, timeZone)}, <span className="wv-ph__name-loading" aria-hidden="true" />
          </span>
        ) : (
          <span data-testid={titleTestId} suppressHydrationWarning>
            {greetingTitle(name, now, timeZone)}
          </span>
        )
      }
      subtitle={
        <span suppressHydrationWarning>
          {date}
          {detail ? <> · {detail}</> : null}
        </span>
      }
      {...(actions ? { actions } : {})}
      {...(className ? { className } : {})}
    />
  );
}

/* ── Grade do Seu dia ─────────────────────────────────────────────────────────────────────────────────────── */

export interface DayGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** O cartão da esquerda (a fila: quem espera, o que vence). Ocupa a altura da coluna da direita e rola por dentro. */
  main: ReactNode;
  /** Os cartões da direita (hoje, meta do mês), empilhados e esticados para fechar a mesma altura da esquerda. */
  aside: ReactNode;
}

/**
 * Fila à esquerda e os cartões do dia à direita, com a mesma altura dos dois lados (sem sobra em branco embaixo).
 * Até 1023px vira uma coluna só, com a fila primeiro.
 */
export function DayGrid({ main, aside, className, ...rest }: DayGridProps) {
  return (
    <InDayGrid.Provider value={true}>
      <div className={cx('wv-day', className)} {...rest}>
        <div className="wv-day__main">{main}</div>
        <div className="wv-day__aside">{aside}</div>
      </div>
    </InDayGrid.Provider>
  );
}

/** Dentro da grade do Seu dia, o corpo dos cartões rola com a barra fina (o cabeçalho do cartão fica parado). */
const InDayGrid = createContext(false);

/* ── Cartão de seção ──────────────────────────────────────────────────────────────────────────────────────── */

export interface SectionCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  count?: ReactNode;
  /** Ação no canto do cabeçalho ("Ver todas"). */
  action?: ReactNode;
  /** O corpo rola por dentro com a barra fina (automático dentro do `DayGrid`). Precisa de altura limitada pelo pai. */
  scroll?: boolean;
}

export function SectionCard({ title, count, action, scroll, children, className, ...rest }: SectionCardProps) {
  const inGrid = useContext(InDayGrid);
  const scrolls = scroll ?? inGrid;
  return (
    <section className={cx('wv-card', className)} {...rest}>
      {title || action ? (
        <div className="wv-card__head">
          <h2 className="wv-card__title">
            {title}
            {count !== undefined ? <span className="wv-card__count">{count}</span> : null}
          </h2>
          {action}
        </div>
      ) : null}
      {scrolls ? <ScrollArea className="wv-card__body">{children}</ScrollArea> : children}
    </section>
  );
}

/* ── Régua de sondagem ────────────────────────────────────────────────────────────────────────────────────── */

const ZONE_FILL: Record<SeaState, [string, number]> = {
  calm: ['#15803D', 0.55],
  swell: ['#C2410C', 0.45],
  rough: ['#B91C1C', 0.4],
};
const ZONE_INK: Record<SeaState, string> = { calm: '#15803D', swell: '#9A3412', rough: '#B91C1C' };

export interface SoundingRulerProps {
  value: number;
  max?: number;
  swellMax?: number;
  className?: string;
}

/** A régua de sondagem da maré: 0 a 20+, faixas Calmo, Marola, Agitado e o marcador na cor do produto. */
export function SoundingRuler({ value, max = 20, swellMax, className }: SoundingRulerProps) {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const model = useMemo(() => (width ? rulerModel(value, width, { max, ...(swellMax !== undefined ? { swellMax } : {}) }) : null), [value, width, max, swellMax]);
  const y0 = 40;
  const compact = width < 520;
  return (
    <div ref={host} className={cx('wv-ruler', className)} role="img" aria-label={`Régua do mar: ${value} de ${max}`}>
      {model ? (
        <svg viewBox={`0 0 ${width} 74`} aria-hidden="true">
          {model.zones.map((z) => (
            <rect key={z.state} x={z.x1} y={y0 - 6} width={Math.max(0, z.x2 - z.x1)} height="6" fill={ZONE_FILL[z.state][0]} opacity={ZONE_FILL[z.state][1]} />
          ))}
          <line x1={model.ticks[0]?.x} y1={y0} x2={model.ticks[model.ticks.length - 1]?.x} y2={y0} stroke="#0B1F3A" strokeWidth="1.5" />
          {model.ticks
            .filter((t) => !compact || t.major)
            .map((t) => (
              <g key={t.value}>
                <line x1={t.x} y1={y0} x2={t.x} y2={y0 + (t.major ? 10 : 5)} stroke="#0B1F3A" strokeWidth="1" />
                {t.label ? (
                  <text x={t.x} y={y0 + 24} textAnchor="middle" fontSize="12" fill="#5A6B85">
                    {t.label}
                  </text>
                ) : null}
              </g>
            ))}
          {model.zones.map((z, i) => (
            <text
              key={z.state}
              x={i === 0 ? z.x1 : (z.x1 + z.x2) / 2}
              y={y0 - 14}
              textAnchor={i === 0 ? 'start' : 'middle'}
              fontSize="12"
              fontWeight="600"
              fill={ZONE_INK[z.state]}
            >
              {z.label}
            </text>
          ))}
          <path d={`M${model.marker.x} ${y0 + 2} l-7 12 h14z`} style={{ fill: 'var(--wv-ci)' }} />
          <line x1={model.marker.x} y1={y0 - 26} x2={model.marker.x} y2={y0} style={{ stroke: 'var(--wv-ci)' }} strokeWidth="2" />
        </svg>
      ) : null}
    </div>
  );
}

/* ── Movimento por hora ───────────────────────────────────────────────────────────────────────────────────── */

export interface HourBarsProps {
  /** Rótulo ("Conversas por hora"). */
  label: ReactNode;
  /** Resumo à direita ("pico às 10h"). */
  summary?: ReactNode;
  /** As horas mostradas, por exemplo [8, 9, ..., 18]. */
  hours: number[];
  /** Valores até a hora atual (o restante aparece como hora futura). */
  values: number[];
  /** O que cada barra conta, para o título ("conversas"). */
  unit?: string;
}

export function HourBars({ label, summary, hours, values, unit = '' }: HourBarsProps) {
  const nowIndex = values.length - 1;
  const padded = hours.map((_, i) => values[i] ?? 0);
  const bars = hourBars(padded, nowIndex);
  return (
    <div className="wv-hours">
      <div className="wv-hours__head">
        <span>{label}</span>
        {summary ? <span>{summary}</span> : null}
      </div>
      <div className="wv-hours__bars">
        {bars.map((b, i) => (
          <div
            key={hours[i]}
            className="wv-hours__bar"
            data-now={b.now || undefined}
            data-future={b.future || undefined}
            style={{ height: `${Math.max(6, b.height * 100)}%` }}
            title={b.future ? undefined : `${hours[i]}h: ${padded[i]}${unit ? ` ${unit}` : ''}`}
          />
        ))}
      </div>
      <div className="wv-hours__labels" aria-hidden="true">
        {hours.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
    </div>
  );
}

/* ── A maré do dia ────────────────────────────────────────────────────────────────────────────────────────── */

export interface TideBandProps {
  /** Quantas pendências pedem gente agora (o número grande). Define o estado do mar. */
  count: number;
  /** O que o número conta ("pessoas esperando resposta"). */
  label: ReactNode;
  /** Uma frase de contexto ("A mais antiga espera há 42 min. A IA respondeu 31 hoje."). */
  detail?: ReactNode;
  /** Ações (o botão primário leva direto à fila). */
  actions?: ReactNode;
  /** Lado direito, normalmente <HourBars />. */
  aside?: ReactNode;
  /** Texto do sinal; padrão: o nome do estado do mar. */
  chipLabel?: ReactNode;
  swellMax?: number;
  /** Esconde a régua de sondagem. */
  hideRuler?: boolean;
  className?: string;
}

/** A faixa principal do "Seu dia": o estado do mar, o número que importa, a próxima ação e a régua. */
export function TideBand({ count, label, detail, actions, aside, chipLabel, swellMax, hideRuler, className }: TideBandProps) {
  const state = seaState(count, swellMax !== undefined ? { swellMax } : {});
  const contours = useMemo(() => contourPaths(760, 40, 9, 0.62), []);
  return (
    <section className={cx('wv-tide', className)} aria-label="Maré do dia" data-state={state}>
      <svg className="wv-tide__contour" viewBox="0 0 900 260" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" fill="none" stroke="#0B1F3A" strokeOpacity="0.08">
        {contours.map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
      </svg>
      <div className="wv-tide__main">
        <SeaChip state={state}>{chipLabel}</SeaChip>
        <div className="wv-tide__big">
          <span className="wv-tide__count">{count}</span>
          <span className="wv-tide__label">{label}</span>
        </div>
        {detail ? <p className="wv-tide__detail">{detail}</p> : null}
        {actions ? <div className="wv-tide__actions">{actions}</div> : null}
      </div>
      {aside ? <div className="wv-tide__side">{aside}</div> : null}
      {hideRuler ? null : <SoundingRuler value={count} {...(swellMax !== undefined ? { swellMax } : {})} />}
    </section>
  );
}

/* ── Fila: quem espera ────────────────────────────────────────────────────────────────────────────────────── */

export interface QueueItemData {
  id: string;
  name: string;
  avatarUrl?: string | null;
  /** Ícone do canal (WhatsApp, e-mail...). */
  channelIcon?: ReactNode;
  /** A última mensagem ou o motivo da espera. */
  preview: ReactNode;
  /** Minutos de espera. Define a cor do tempo. */
  waitingMinutes?: number;
  /** Texto livre no lugar do tempo ("vence hoje"). */
  meta?: ReactNode;
  /** Etiqueta embaixo do tempo (etapa, valor). */
  tag?: ReactNode;
}

export interface QueueListProps {
  items: QueueItemData[];
  onOpen?: (item: QueueItemData) => void;
  /** Ações que aparecem no hover e no foco (Responder, Resolver). Use botões com aria-label. */
  renderActions?: (item: QueueItemData) => ReactNode;
  /** Mostrado quando a fila está vazia (normalmente <EmptyState />). */
  empty?: ReactNode;
  waitThresholds?: { swellAfter?: number; roughAfter?: number };
  className?: string;
}

/** A fila de quem espera, mais antigo primeiro. Enter ou clique abre; as ações aparecem no hover e no foco. */
export function QueueList({ items, onOpen, renderActions, empty, waitThresholds, className }: QueueListProps) {
  if (items.length === 0) return <>{empty ?? null}</>;
  const onKey = (e: KeyboardEvent<HTMLLIElement>, item: QueueItemData) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen?.(item);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const sib = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
      (sib as HTMLElement | null)?.focus();
    }
  };
  return (
    <ul className={cx('wv-queue', className)}>
      {items.map((item) => {
        const level = item.waitingMinutes !== undefined ? waitLevel(item.waitingMinutes, waitThresholds) : undefined;
        return (
          <li
            key={item.id}
            className="wv-qi"
            tabIndex={onOpen ? 0 : -1}
            data-clickable={onOpen ? true : undefined}
            onClick={onOpen ? () => onOpen(item) : undefined}
            onKeyDown={onOpen ? (e) => onKey(e, item) : undefined}
          >
            <Avatar name={item.name} src={item.avatarUrl ?? null} />
            <div style={{ minWidth: 0 }}>
              <div className="wv-qi__name">
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                {item.channelIcon}
              </div>
              <div className="wv-qi__preview">{item.preview}</div>
            </div>
            <div className="wv-qi__meta">
              {item.meta ?? (item.waitingMinutes !== undefined ? (
                <span className="wv-qi__wait" data-level={level !== 'calm' ? level : undefined}>
                  {formatWait(item.waitingMinutes)}
                </span>
              ) : null)}
              {item.tag}
            </div>
            {renderActions ? (
              <div className="wv-qi__actions" onClick={(e) => e.stopPropagation()}>
                {renderActions(item)}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/* ── Linha do dia ─────────────────────────────────────────────────────────────────────────────────────────── */

export interface TimelineEntry {
  id: string;
  /** "09:30". Ordene antes de passar. */
  time: string;
  title: ReactNode;
  detail?: ReactNode;
  done?: boolean;
}

export interface DayTimelineProps {
  entries: TimelineEntry[];
  /** Hora atual "HH:mm": a linha do agora entra no lugar certo. Omita para não mostrar. */
  now?: string;
  empty?: ReactNode;
  className?: string;
}

/** O que está marcado para hoje, com a linha tracejada do "agora". */
export function DayTimeline({ entries, now, empty, className }: DayTimelineProps) {
  if (entries.length === 0) return <>{empty ?? null}</>;
  const nowAt = now ? entries.findIndex((e) => e.time > now) : -2;
  const nowLine = now ? (
    <li key="now" className="wv-tl__now" aria-label={`Agora, ${now}`}>
      {now}
    </li>
  ) : null;
  return (
    <ol className={cx('wv-tl', className)}>
      {entries.map((e, i) => (
        <FragmentWithNow key={e.id} showNow={i === nowAt} nowLine={nowLine}>
          <li className="wv-tl__item" data-done={e.done || undefined}>
            <span className="wv-tl__time">{e.time}</span>
            <span>
              <span className="wv-tl__title">{e.title}</span>
              {e.detail ? <span className="wv-tl__detail">{e.detail}</span> : null}
            </span>
          </li>
        </FragmentWithNow>
      ))}
      {nowAt === -1 ? nowLine : null}
    </ol>
  );
}

function FragmentWithNow({ showNow, nowLine, children }: { showNow: boolean; nowLine: ReactNode; children: ReactNode }) {
  return (
    <>
      {showNow ? nowLine : null}
      {children}
    </>
  );
}

/* ── Números do período ───────────────────────────────────────────────────────────────────────────────────── */

export interface Figure {
  id: string;
  label: ReactNode;
  value: ReactNode;
  /** Comparação ou contexto ("+12% sobre novembro"). */
  hint?: ReactNode;
}

/** Linha de números regrada, como a legenda de uma carta (sem cartões soltos). */
export function FigureRow({ figures, className }: { figures: Figure[]; className?: string }) {
  return (
    <dl className={cx('wv-figs', className)} style={{ margin: 0 }}>
      {figures.map((f) => (
        <div key={f.id} className="wv-fig">
          <dt className="wv-fig__label">{f.label}</dt>
          <dd className="wv-fig__value" style={{ margin: 0 }}>
            {f.value}
          </dd>
          {f.hint ? <dd className="wv-fig__hint" style={{ margin: 0 }}>{f.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/* ── Meta ─────────────────────────────────────────────────────────────────────────────────────────────────── */

export interface GoalMeterProps {
  label: ReactNode;
  /** 0 a 1 (passa de 1 quando a meta é superada; a barra para em 100%). */
  progress: number;
  /** "R$ 84.300 de R$ 120.000". */
  valueText: ReactNode;
  /** O que falta, em linguagem simples ("Faltam R$ 35.700 em 24 dias úteis."). */
  hint?: ReactNode;
}

/** O tubo da meta, com marcas a cada 10% (a escala da carta). */
export function GoalMeter({ label, progress, valueText, hint }: GoalMeterProps) {
  const pct = Math.round(Math.min(Math.max(progress, 0), 1) * 100);
  return (
    <div className="wv-goal">
      <span className="wv-goal__label">{label}</span>
      <span className="wv-goal__value">{valueText}</span>
      <div className="wv-goal__bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={typeof label === 'string' ? label : 'Meta'}>
        <div className="wv-goal__fill" style={{ width: `${pct}%` }} />
      </div>
      {hint ? <p className="wv-goal__hint">{hint}</p> : null}
    </div>
  );
}
