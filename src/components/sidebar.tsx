'use client';

import { CaretUpDown, MagnifyingGlass } from '@phosphor-icons/react';
import { useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Lockup, cx, type MarkVariant } from './brand';
import { Avatar, Kbd } from './signals';

/** Componente de link do produto (por exemplo, o Link do Next). Recebe href, className, children e aria-current. */
export interface LinkProps {
  href: string;
  className?: string;
  children?: ReactNode;
  'aria-current'?: 'page';
  onClick?: () => void;
}
export type LinkComponent = ComponentType<LinkProps>;

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
  /** Só quando há algo a fazer (conversas esperando, faturas vencidas). Zero não aparece. */
  count?: number;
  /** Cor do marcador, para itens fixados (funis, caixas, contas). */
  pinColor?: string;
}

export interface NavGroup {
  id: string;
  /** Sem rótulo no primeiro grupo (o essencial do dia). */
  label?: string;
  items: NavItem[];
}

export interface AppSidebarProps {
  product: MarkVariant;
  account: { name: string; plan?: string; logoUrl?: string | null; onClick?: () => void };
  /** Abre a busca global ("Buscar ou ir para"). */
  onSearch?: () => void;
  searchShortcut?: string;
  groups: NavGroup[];
  /** id do item ativo. */
  currentId?: string;
  footer?: NavItem[];
  user?: { name: string; avatarUrl?: string | null; status?: string; presence?: 'online' | 'away' | 'offline' };
  /** Botão dos apps (trocar de produto), à direita da marca. */
  appSwitcher?: ReactNode;
  link?: LinkComponent;
  onNavigate?: (item: NavItem) => void;
  className?: string;
}

function DefaultLink({ href, className, children, onClick, ...rest }: LinkProps) {
  return (
    <a href={href} className={className} onClick={onClick} aria-current={rest['aria-current']}>
      {children}
    </a>
  );
}

/** A barra lateral organizada: conta, busca, o essencial do dia, grupos, fixados e o rodapé com a pessoa. */
export function AppSidebar({
  product,
  account,
  onSearch,
  searchShortcut = 'Ctrl K',
  groups,
  currentId,
  footer,
  user,
  appSwitcher,
  link: Link = DefaultLink,
  onNavigate,
  className,
}: AppSidebarProps) {
  const nav = useRef<HTMLElement>(null);
  const [hl, setHl] = useState<{ top: number; height: number } | null>(null);

  // O destaque desliza até o item ativo (no Mar calmo, a transição some pelo CSS)
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const place = () => {
      const active = el.querySelector<HTMLElement>('[aria-current="page"]');
      setHl(active ? { top: active.offsetTop, height: active.offsetHeight } : null);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [currentId, groups]);

  const renderItem = (item: NavItem) => {
    const current = item.id === currentId;
    return (
      <Link
        key={item.id}
        href={item.href}
        className="wv-sb__item"
        {...(current ? { 'aria-current': 'page' as const } : {})}
        {...(onNavigate ? { onClick: () => onNavigate(item) } : {})}
      >
        {item.pinColor ? <span className="wv-sb__pin" style={{ background: item.pinColor }} aria-hidden="true" /> : item.icon}
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
        {item.count ? (
          <span className="wv-sb__count" aria-label={`${item.count} pendentes`}>
            {item.count > 99 ? '99+' : item.count}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <aside className={cx('wv-sb', className)} aria-label="Menu principal">
      <div className="wv-sb__head">
        <Lockup product={product} />
        {appSwitcher}
      </div>
      <button type="button" className="wv-sb__account" onClick={account.onClick}>
        <span className="wv-sb__account-mark">{account.logoUrl ? <img src={account.logoUrl} alt="" /> : account.name.slice(0, 1).toUpperCase()}</span>
        <span style={{ minWidth: 0 }}>
          <span className="wv-sb__account-name">{account.name}</span>
          {account.plan ? <span className="wv-sb__account-plan">{account.plan}</span> : null}
        </span>
        <CaretUpDown aria-hidden="true" />
      </button>
      {onSearch ? (
        <button type="button" className="wv-sb__search" onClick={onSearch}>
          <MagnifyingGlass aria-hidden="true" />
          <span>Buscar ou ir para</span>
          <Kbd>{searchShortcut}</Kbd>
        </button>
      ) : null}
      <nav ref={nav} className="wv-sb__nav">
        {hl ? <span className="wv-sb__hl" style={{ transform: `translateY(${hl.top}px)`, height: hl.height }} aria-hidden="true" /> : null}
        {groups.map((g) => (
          <div key={g.id} role="group" aria-label={g.label}>
            {g.label ? <div className="wv-sb__group">{g.label}</div> : null}
            {g.items.map(renderItem)}
          </div>
        ))}
      </nav>
      {footer?.length || user ? (
        <div className="wv-sb__foot">
          {footer?.map(renderItem)}
          {user ? (
            <div className="wv-sb__user">
              <Avatar name={user.name} src={user.avatarUrl ?? null} {...(user.presence ? { presence: user.presence } : {})} />
              <span style={{ minWidth: 0 }}>
                <span className="wv-sb__user-name">{user.name}</span>
                {user.status ? <span className="wv-sb__user-status">{user.status}</span> : null}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
