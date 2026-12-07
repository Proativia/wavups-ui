'use client';

import { CaretDown, Check, MagnifyingGlass } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { buildRows, firstEnabled, nextEnabled, placePopover, type ListOption, type Placement } from '../lib/listbox';
import { typeahead } from '../lib/text';
import { cx } from './brand';

export interface SelectOption extends ListOption {
  /** Bolinha de cor, avatar ou símbolo à esquerda. */
  lead?: ReactNode;
}

export interface SelectProps {
  options: readonly SelectOption[];
  value: string | null | undefined;
  onValueChange: (value: string, option: SelectOption) => void;
  placeholder?: string;
  /** Campo de busca no topo. Padrão: liga sozinho com mais de 8 opções. */
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: (query: string) => ReactNode;
  /** Rótulo visível para leitor de tela quando não há <label> ligado por id. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean;
  id?: string;
  /** Envia o valor junto com um <form> comum. */
  name?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  /** Onde a lista é montada. Padrão: document.body. Dentro de um diálogo com foco preso, passe o elemento do diálogo. */
  portalContainer?: HTMLElement | null;
}

/**
 * Select da Carta náutica: lista própria (nunca a nativa), com grupos, descrição, bolinha/avatar, busca sem
 * acento e teclado completo (setas, Home/End, Enter, Esc, Tab e busca por digitação).
 */
export function Select({
  options,
  value,
  onValueChange,
  placeholder = 'Selecione',
  searchable,
  searchPlaceholder = 'Buscar',
  emptyText = (q) => (
    <>
      Nada encontrado para <b>{q}</b>
    </>
  ),
  id,
  name,
  disabled,
  size = 'md',
  className,
  portalContainer,
  ...aria
}: SelectProps) {
  const auto = useId().replace(/:/g, '');
  const triggerId = id ?? `wv-sel-${auto}`;
  const listId = `${triggerId}-list`;
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [place, setPlace] = useState<Placement | null>(null);
  const typed = useRef({ text: '', at: 0 });
  const withSearch = searchable ?? options.length > 8;

  const selected = options.find((o) => o.value === value);
  const { rows, visible } = useMemo(() => buildRows(options, withSearch ? query : ''), [options, query, withSearch]);
  const hasLead = options.some((o) => o.lead !== undefined);

  const reposition = useCallback(() => {
    const el = trigger.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPlace(placePopover(r, { width: window.innerWidth, height: window.innerHeight }));
  }, []);

  const openList = useCallback(() => {
    if (disabled) return;
    setQuery('');
    const sel = options.findIndex((o) => o.value === value);
    setActive(sel >= 0 ? sel : firstEnabled(options));
    reposition();
    setOpen(true);
  }, [disabled, options, value, reposition]);

  const close = useCallback((focusTrigger: boolean) => {
    setOpen(false);
    if (focusTrigger) trigger.current?.focus();
  }, []);

  const pick = (i: number) => {
    const o = visible[i];
    if (!o || o.disabled) return;
    onValueChange(o.value, o);
    close(true);
  };

  // Foco vai para a busca (ou para a lista) ao abrir
  useLayoutEffect(() => {
    if (!open) return;
    (withSearch ? search.current : list.current)?.focus({ preventScroll: true });
  }, [open, withSearch]);

  // A opção ativa fica sempre à vista
  useEffect(() => {
    if (!open || active < 0) return;
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  // Fecha ao clicar fora; acompanha rolagem e redimensionamento
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (trigger.current?.contains(t) || list.current?.parentElement?.contains(t)) return;
      close(false);
    };
    const onMove = () => reposition();
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, reposition]);

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActive((i) => (i < 0 ? firstEnabled(visible) : nextEnabled(visible, i, 1)));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => (i < 0 ? firstEnabled(visible, true) : nextEnabled(visible, i, -1)));
        break;
      case 'Home':
        if (withSearch && e.target === search.current) break;
        e.preventDefault();
        setActive(firstEnabled(visible));
        break;
      case 'End':
        if (withSearch && e.target === search.current) break;
        e.preventDefault();
        setActive(firstEnabled(visible, true));
        break;
      case 'Enter':
        e.preventDefault();
        pick(active);
        break;
      case 'Escape':
        // Não deixa o Esc fechar o painel lateral ou o diálogo onde o select está
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case 'Tab':
        close(false);
        break;
      default:
        if (!withSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const now = Date.now();
          typed.current = { text: now - typed.current.at > 700 ? e.key : typed.current.text + e.key, at: now };
          const i = typeahead(
            visible.map((o) => o.label),
            typed.current.text,
            typed.current.text.length > 1 ? active - 1 : active,
          );
          if (i >= 0) setActive(i);
        }
    }
  };

  const activeId = active >= 0 && visible[active] ? `${listId}-o${active}` : undefined;

  return (
    <>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        className={cx('wv-select', className)}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={aria['aria-label']}
        aria-labelledby={aria['aria-labelledby'] ? `${aria['aria-labelledby']} ${triggerId}` : undefined}
        aria-invalid={aria['aria-invalid'] || undefined}
        data-size={size === 'sm' ? 'sm' : undefined}
        disabled={disabled}
        onClick={() => (open ? close(true) : openList())}
        onKeyDown={onTriggerKey}
      >
        <span className="wv-select__value">
          {selected ? (
            <>
              {selected.lead}
              <span className="wv-select__text">{selected.label}</span>
            </>
          ) : (
            <span className="wv-select__text wv-select__placeholder">{placeholder}</span>
          )}
        </span>
        <CaretDown className="wv-select__caret" aria-hidden="true" />
      </button>
      {name ? <input type="hidden" name={name} value={value ?? ''} /> : null}
      {open && place && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="wv-pop"
              data-side={place.side}
              style={{ top: place.top, left: place.left, width: place.width, maxHeight: place.maxHeight }}
              onKeyDown={onListKey}
            >
              {withSearch ? (
                <label className="wv-pop__search">
                  <MagnifyingGlass aria-hidden="true" />
                  <input
                    ref={search}
                    type="text"
                    value={query}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    aria-controls={listId}
                    aria-activedescendant={activeId}
                    autoComplete="off"
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                  />
                </label>
              ) : null}
              <ul
                ref={list}
                id={listId}
                className="wv-pop__list"
                role="listbox"
                tabIndex={-1}
                aria-labelledby={triggerId}
                aria-activedescendant={withSearch ? undefined : activeId}
              >
                {rows.length === 0 ? <li className="wv-pop__empty">{emptyText(query)}</li> : null}
                {rows.map((row) =>
                  row.kind === 'group' ? (
                    <li key={`g-${row.label}`} className="wv-pop__group" role="presentation">
                      {row.label}
                    </li>
                  ) : (
                    <li
                      key={row.option.value}
                      id={`${listId}-o${row.index}`}
                      data-index={row.index}
                      className="wv-pop__opt"
                      role="option"
                      aria-selected={row.option.value === value}
                      aria-disabled={row.option.disabled || undefined}
                      data-active={row.index === active || undefined}
                      data-no-lead={hasLead ? undefined : true}
                      onPointerMove={() => setActive(row.index)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(row.index)}
                    >
                      {hasLead ? <span className="wv-pop__lead">{row.option.lead}</span> : null}
                      <span style={{ minWidth: 0 }}>
                        {row.option.label}
                        {row.option.description ? <small>{row.option.description}</small> : null}
                      </span>
                      <Check className="wv-pop__check" weight="bold" aria-hidden="true" />
                    </li>
                  ),
                )}
              </ul>
            </div>,
            portalContainer ?? document.body,
          )
        : null}
    </>
  );
}

/** Bolinha de cor para opções de etapa ou funil. */
export function OptionDot({ color }: { color: string }) {
  return <span className="wv-dot" style={{ background: color }} aria-hidden="true" />;
}
