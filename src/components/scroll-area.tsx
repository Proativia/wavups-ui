'use client';

import { ScrollArea as ScrollAreaPrimitive } from '@cloudflare/kumo/primitives/scroll-area';
import type { ReactNode, Ref } from 'react';
import { cx } from './brand';

export interface ScrollAreaProps {
  children: ReactNode;
  className?: string;
  /** Ref do elemento que rola (scrollTop, scrollTo). */
  viewportRef?: Ref<HTMLDivElement>;
  viewportClassName?: string;
  'data-testid'?: string;
}

/**
 * Rolagem com a barra fina do design system (primitivo de ScrollArea do base-ui, o mesmo da Kumo) no lugar da barra
 * nativa do navegador: aparece ao passar o mouse ou rolar, em cima do conteúdo. A área ocupa o espaço que o pai der
 * (é um item flex em coluna); sem limite de altura, cresce com o conteúdo.
 */
export function ScrollArea({ children, className, viewportRef, viewportClassName, ...rest }: ScrollAreaProps) {
  return (
    <ScrollAreaPrimitive.Root className={cx('wv-scroll', className)} data-testid={rest['data-testid']}>
      <ScrollAreaPrimitive.Viewport ref={viewportRef} className={cx('wv-scroll__viewport', viewportClassName)}>
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar orientation="vertical" className="wv-scroll__bar">
        <ScrollAreaPrimitive.Thumb className="wv-scroll__thumb" />
      </ScrollAreaPrimitive.Scrollbar>
    </ScrollAreaPrimitive.Root>
  );
}
