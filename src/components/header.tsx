'use client';

import { MagnifyingGlass } from '@phosphor-icons/react';
import type { ButtonHTMLAttributes } from 'react';
import { cx } from './brand';
import { Kbd } from './signals';

export interface HeaderSearchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type' | 'onClick'> {
  /** Texto do campo ("Buscar leads, negócios, tarefas..."). */
  placeholder?: string;
  /** Atalho mostrado à direita (o produto registra o atalho). */
  shortcut?: string;
  /** Abre a busca do produto. */
  onOpen: () => void;
}

/**
 * O campo de busca do cabeçalho, igual em todos os produtos: fica no centro do cabeçalho, nunca no menu lateral.
 * No celular encolhe para o ícone.
 */
export function HeaderSearch({ placeholder = 'Buscar', shortcut = 'Ctrl K', onOpen, className, ...rest }: HeaderSearchProps) {
  return (
    <button type="button" className={cx('wv-hsearch', className)} onClick={onOpen} aria-label={placeholder} {...rest}>
      <MagnifyingGlass aria-hidden="true" />
      <span className="wv-hsearch__text">{placeholder}</span>
      {shortcut ? (
        <span className="wv-hsearch__kbd">
          <Kbd>{shortcut}</Kbd>
        </span>
      ) : null}
    </button>
  );
}
