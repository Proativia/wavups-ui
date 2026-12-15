'use client';

import { CaretDown, CaretUpDown, MagnifyingGlass, SidebarSimple } from '@phosphor-icons/react';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { Lockup, SeasonalMark, cx, type MarkVariant } from './brand';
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
  /**
   * Sub-itens (por exemplo, os 5 principais funis ou projetos). Com eles o item vira um botão que abre e fecha a
   * lista, que termina com o link "Todos" (para `href`). Com a barra recolhida, volta a ser um link para `href`.
   */
  children?: NavItem[];
  /** Texto do link do fim da sub-lista. Padrão: "Todos". */
  allLabel?: string;
  /** data-testid do link "Todos". */
  allTestId?: string;
  /** data-testid da sub-lista. */
  subTestId?: string;
  /** Texto quando não há sub-itens (por exemplo, "Carregando…" ou "Nenhum funil ainda"). */
  emptyLabel?: string;
  /** Começa aberto. Padrão: aberto quando um sub-item ou o "Todos" é o item ativo. */
  defaultOpen?: boolean;
  /**
   * Aberto ou fechado, controlado pelo produto (junto com `onItemToggle` do `AppSidebar`): por exemplo, abrir só o produto
   * da tela atual e lembrar a escolha. Sem ele, a barra guarda o estado sozinha.
   */
  open?: boolean;
  /**
   * Sem o link "Todos" no fim da sub-lista (padrão: com). Para itens que são um produto inteiro (Marketing, Finance,
   * Mail no CRM): o clique só abre a lista, e a pessoa escolhe a tela.
   */
  showAll?: boolean;
  /** Num sub-item: título da seção que começa nele (por exemplo, "Pastas"). Aparece antes do primeiro item da seção. */
  section?: string;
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
  /** Clique no item com sub-lista (abre ou fecha). Com `open` no item, é o produto quem guarda o estado. */
  onItemToggle?: (item: NavItem, open: boolean) => void;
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
  onItemToggle,
  collapsed = false,
  onCollapsedChange,
  mobileOpen = false,
  onMobileOpenChange,
  className,
  ...rest
}: AppSidebarProps) {
  const nav = useRef<HTMLElement>(null);
  const [hl, setHl] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  // Itens com sub-lista abertos ou fechados pela pessoa (sem escolha, vale o padrão de cada item)
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const collapsible = !!onCollapsedChange;

  // O destaque desliza até o item ativo (no Mar calmo, a transição some pelo CSS)
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const place = () => {
      // O pai de uma sub-lista fechada com o item ativo dentro; senão o link ativo fora de lista fechada
      const active =
        el.querySelector<HTMLElement>('[data-sb-current]') ??
        Array.from(el.querySelectorAll<HTMLElement>('[aria-current="page"]')).find((node) => !node.closest('[inert]')) ??
        null;
      // Posição e largura do item: os sub-itens têm recuo, e o realce não pode cobrir a linha da sub-lista
      setHl(active ? { top: active.offsetTop, left: active.offsetLeft, width: active.offsetWidth, height: active.offsetHeight } : null);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [currentId, groups, collapsed, openIds]);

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

  const renderLink = (item: NavItem, options: { className?: string } = {}) => {
    const current = item.id === currentId;
    return (
      <Link
        key={item.id}
        href={item.href}
        className={cx('wv-sb__item', options.className)}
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

  const renderItem = (item: NavItem) => {
    // Recolhida no desktop, o item com sub-lista é só o link da lista (a sub-lista não cabe no trilho)
    if (!item.children || (collapsed && !mobileOpen)) return renderLink(item);
    const children = item.children;
    const activeInside = item.id === currentId || children.some((child) => child.id === currentId);
    const open = item.open ?? openIds[item.id] ?? item.defaultOpen ?? activeInside;
    const subId = `wv-sb-sub-${item.id.replace(/[^\w-]/g, '-')}`;
    const all: NavItem = { id: item.id, label: item.allLabel ?? 'Todos', href: item.href, ...(item.allTestId ? { testId: item.allTestId } : {}) };
    const toggle = () => {
      if (item.open === undefined) setOpenIds((prev) => ({ ...prev, [item.id]: !open }));
      onItemToggle?.(item, !open);
    };
    return (
      <div key={item.id} className="wv-sb__expand" data-open={open || undefined}>
        <button
          type="button"
          className="wv-sb__item wv-sb__parent"
          aria-expanded={open}
          aria-controls={subId}
          onClick={toggle}
          {...(!open && activeInside ? { 'data-sb-current': '' } : {})}
          {...(item.testId ? { 'data-testid': item.testId } : {})}
        >
          {item.pinColor ? <span className="wv-sb__pin" style={{ background: item.pinColor }} aria-hidden="true" /> : item.icon}
          <span className="wv-sb__label">{item.label}</span>
          {item.count ? <NavCount count={item.count} {...(item.countTestId ? { testId: item.countTestId } : {})} /> : null}
          <CaretDown className="wv-sb__caret" aria-hidden="true" />
        </button>
        <div id={subId} className="wv-sb__sub" inert={!open} {...(item.subTestId ? { 'data-testid': item.subTestId } : {})}>
          <div className="wv-sb__sub-inner">
            {children.length === 0 && item.emptyLabel ? <span className="wv-sb__sub-empty">{item.emptyLabel}</span> : null}
            {children.map((child, index) => {
              const link = renderLink(child, { className: 'wv-sb__subitem' });
              // Título de seção antes do primeiro item dela (Pastas, Organizar…)
              if (!child.section || child.section === children[index - 1]?.section) return link;
              return (
                <Fragment key={child.id}>
                  <span className="wv-sb__subsection">{child.section}</span>
                  {link}
                </Fragment>
              );
            })}
            {item.showAll === false ? null : renderLink(all, { className: 'wv-sb__subitem wv-sb__all' })}
          </div>
        </div>
      </div>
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
              {collapsed ? <SeasonalMark product={product} size={26} /> : <Lockup product={product} mark={<SeasonalMark product={product} size={26} />} />}
            </Link>
          ) : collapsed ? (
            <SeasonalMark product={product} size={26} />
          ) : (
            <Lockup product={product} mark={<SeasonalMark product={product} size={26} />} />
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
          {hl ? <span className="wv-sb__hl" style={{ transform: `translate(${hl.left}px, ${hl.top}px)`, width: hl.width, right: 'auto', height: hl.height }} aria-hidden="true" /> : null}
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
            {footer?.map((item) => renderLink(item))}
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
