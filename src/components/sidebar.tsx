'use client';

import { CaretUpDown, MagnifyingGlass, SidebarSimple } from '@phosphor-icons/react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { Lockup, ProductMark, cx, type MarkVariant } from './brand';
import { ScrollArea } from './scroll-area';
import { Avatar, Kbd } from './signals';

/** Componente de link do produto (por exemplo, o Link do Next). Recebe href, className, children e aria-current. */
export interface LinkProps {
  href: string;
  className?: string;
  children?: ReactNode;
  'aria-current'?: 'page';
  onClick?: () => void;
  /** Nome do item quando a barra está recolhida (dica ao passar o mouse). */
  title?: string;
  'aria-label'?: string;
  'data-testid'?: string;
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
  /** data-testid do link (testes e2e do produto). */
  testId?: string;
  /** data-testid do contador (recebe também data-count). */
  countTestId?: string;
}

export interface NavGroup {
  id: string;
  /** Sem rótulo no primeiro grupo (o essencial do dia). */
  label?: string;
  items: NavItem[];
}

export interface AppSidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  product: MarkVariant;
  /**
   * @deprecated Padrão desde a 1.3.0: a conta e a troca de conta ficam no cabeçalho do produto, não no menu.
   * Sem `account` e sem `accountSlot`, a barra não mostra a linha da conta.
   */
  account?: { name: string; plan?: string; logoUrl?: string | null; onClick?: () => void };
  /** @deprecated Ver `account`. Substitui o botão da conta (por exemplo, o gatilho do seletor de contas do produto). */
  accountSlot?: ReactNode;
  /** @deprecated Padrão desde a 1.3.0: a busca fica no cabeçalho (`HeaderSearch`), nunca no menu. */
  onSearch?: () => void;
  searchShortcut?: string;
  groups: NavGroup[];
  /** id do item ativo. */
  currentId?: string;
  /** Rodapé: Configurações e, logo abaixo, Ajuda (padrão de todos os produtos). */
  footer?: NavItem[];
  /** @deprecated Padrão desde a 1.3.0: a pessoa (avatar e menu) fica no cabeçalho do produto, não no menu. */
  user?: { name: string; avatarUrl?: string | null; status?: string; presence?: 'online' | 'away' | 'offline' };
  /** @deprecated Ver `user`. Substitui a linha da pessoa no rodapé. */
  userSlot?: ReactNode;
  /** Botão dos apps (trocar de produto), à direita da marca; com a barra recolhida, logo abaixo dela. */
  appSwitcher?: ReactNode;
  /** Link da marca (a página inicial do produto). */
  homeHref?: string;
  link?: LinkComponent;
  onNavigate?: (item: NavItem) => void;
  /**
   * Barra recolhida em trilho de ícones (só no desktop). Com `onCollapsedChange`, o rodapé ganha o botão
   * "Recolher menu" e a barra assume a largura dela (248px aberta, 64px recolhida).
   */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * Telas pequenas (até 767px): a barra vira uma gaveta por cima da página. O produto abre pelo botão de menu do
   * cabeçalho; tocar fora, apertar Esc ou escolher um item fecha.
   */
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  className?: string;
}

function DefaultLink({ href, className, children, onClick, ...rest }: LinkProps) {
  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      aria-current={rest['aria-current']}
      title={rest.title}
      aria-label={rest['aria-label']}
      data-testid={rest['data-testid']}
    >
      {children}
    </a>
  );
}

/** O contador do item: dá um pulo curto quando sobe (a primeira contagem não anima). */
function NavCount({ count, testId }: { count: number; testId?: string }) {
  const previous = useRef(count);
  const [pops, setPops] = useState(0);
  useEffect(() => {
    if (count > previous.current) setPops((value) => value + 1);
    previous.current = count;
  }, [count]);
  return (
    <span
      key={pops}
      className="wv-sb__count"
      data-pop={pops > 0 || undefined}
      aria-label={`${count} pendentes`}
      data-testid={testId}
      data-count={count}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

/**
 * A barra lateral organizada: a marca com os apps, o essencial do dia, grupos, fixados e o rodapé (Configurações,
 * Ajuda e Recolher menu). Conta, busca e a pessoa ficam no cabeçalho do produto (padrão desde a 1.3.0).
 */
export function AppSidebar({
  product,
  account,
  accountSlot,
  onSearch,
  searchShortcut = 'Ctrl K',
  groups,
  currentId,
  footer,
  user,
  userSlot,
  appSwitcher,
  homeHref,
  link: Link = DefaultLink,
  onNavigate,
  collapsed = false,
  onCollapsedChange,
  mobileOpen = false,
  onMobileOpenChange,
  className,
  ...rest
}: AppSidebarProps) {
  const nav = useRef<HTMLElement>(null);
  const [hl, setHl] = useState<{ top: number; height: number } | null>(null);
  const collapsible = !!onCollapsedChange;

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
  }, [currentId, groups, collapsed]);

  // Gaveta aberta no celular: Esc fecha
  useEffect(() => {
    if (!mobileOpen || !onMobileOpenChange) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onMobileOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onMobileOpenChange]);

  const navigate = (item: NavItem) => {
    onNavigate?.(item);
    if (mobileOpen) onMobileOpenChange?.(false);
  };

  const renderItem = (item: NavItem) => {
    const current = item.id === currentId;
    return (
      <Link
        key={item.id}
        href={item.href}
        className="wv-sb__item"
        title={collapsed ? item.label : undefined}
        {...(current ? { 'aria-current': 'page' as const } : {})}
        {...(item.testId ? { 'data-testid': item.testId } : {})}
        onClick={() => navigate(item)}
      >
        {item.pinColor ? <span className="wv-sb__pin" style={{ background: item.pinColor }} aria-hidden="true" /> : item.icon}
        <span className="wv-sb__label">{item.label}</span>
        {item.count ? <NavCount count={item.count} {...(item.countTestId ? { testId: item.countTestId } : {})} /> : null}
      </Link>
    );
  };

  return (
    <>
      {onMobileOpenChange ? (
        <div className="wv-sb-scrim" data-open={mobileOpen || undefined} onClick={() => onMobileOpenChange(false)} aria-hidden="true" />
      ) : null}
      <aside
        className={cx('wv-sb', className)}
        aria-label="Menu principal"
        data-collapsible={collapsible || undefined}
        data-collapsed={collapsed || undefined}
        data-mobile-open={mobileOpen || undefined}
        {...rest}
      >
        <div className="wv-sb__head">
          {homeHref ? (
            <Link href={homeHref} className="wv-sb__brand" aria-label="Página inicial" data-testid="sidebar-logo">
              {collapsed ? <ProductMark product={product} size={26} /> : <Lockup product={product} />}
            </Link>
          ) : collapsed ? (
            <ProductMark product={product} size={26} />
          ) : (
            <Lockup product={product} />
          )}
          {appSwitcher ? <span className="wv-sb__apps">{appSwitcher}</span> : null}
        </div>
        {accountSlot ?? (account ? (
          <button type="button" className="wv-sb__account" onClick={account.onClick} title={collapsed ? account.name : undefined}>
            <span className="wv-sb__account-mark">
              {account.logoUrl ? <img src={account.logoUrl} alt="" /> : account.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="wv-sb__account-text">
              <span className="wv-sb__account-name">{account.name}</span>
              {account.plan ? <span className="wv-sb__account-plan">{account.plan}</span> : null}
            </span>
            <CaretUpDown aria-hidden="true" />
          </button>
        ) : null)}
        {onSearch ? (
          <button type="button" className="wv-sb__search" onClick={onSearch} title={collapsed ? 'Buscar ou ir para' : undefined} aria-label="Buscar ou ir para">
            <MagnifyingGlass aria-hidden="true" />
            <span className="wv-sb__label">Buscar ou ir para</span>
            <span className="wv-sb__kbd">
              <Kbd>{searchShortcut}</Kbd>
            </span>
          </button>
        ) : null}
        <ScrollArea className="wv-sb__scroll">
        <nav ref={nav} className="wv-sb__nav">
          {hl ? <span className="wv-sb__hl" style={{ transform: `translateY(${hl.top}px)`, height: hl.height }} aria-hidden="true" /> : null}
          {groups.map((g) => (
            <div key={g.id} role="group" aria-label={g.label} className="wv-sb__groupbox">
              {g.label ? <div className="wv-sb__group">{g.label}</div> : null}
              {g.items.map(renderItem)}
            </div>
          ))}
        </nav>
        </ScrollArea>
        {footer?.length || user || userSlot || collapsible ? (
          <div className="wv-sb__foot">
            {footer?.map(renderItem)}
            {userSlot ??
              (user ? (
                <div className="wv-sb__user" title={collapsed ? user.name : undefined}>
                  <Avatar name={user.name} src={user.avatarUrl ?? null} {...(user.presence ? { presence: user.presence } : {})} />
                  <span className="wv-sb__user-text">
                    <span className="wv-sb__user-name">{user.name}</span>
                    {user.status ? <span className="wv-sb__user-status">{user.status}</span> : null}
                  </span>
                </div>
              ) : null)}
            {collapsible ? (
              <button
                type="button"
                className="wv-sb__item wv-sb__toggle"
                onClick={() => onCollapsedChange?.(!collapsed)}
                aria-label={collapsed ? 'Expandir o menu' : 'Recolher o menu'}
                aria-expanded={!collapsed}
                title={collapsed ? 'Expandir o menu' : undefined}
                data-testid="sidebar-toggle"
              >
                <SidebarSimple aria-hidden="true" />
                <span className="wv-sb__label">Recolher menu</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </aside>
    </>
  );
}
