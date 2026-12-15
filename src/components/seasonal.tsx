'use client';

import { useEffect, useRef, useState, type SVGProps } from 'react';

import { nextSleighDelay, parseSleighLog, recordSleigh, SLEIGH_MAX_PER_DAY } from '../lib/sleigh';
import { playSleighPass } from '../lib/sounds';
import { useExperience } from './experience';

/**
 * Gorro de Papai Noel (Natal, PO 14/12/2026): copa vermelha caindo para a direita, barra e pompom brancos, no espaço
 * 0-100 de quem o usa (passa do topo: o svg precisa de overflow visível). O mesmo do símbolo do menu (SeasonalMark).
 */
export const SANTA_HAT = {
  crown: 'M14,14 C16,-8 40,-24 62,-22 C80,-20 92,-8 96,6 L88,8 C84,-2 76,-8 68,-6 C58,-4 58,8 60,14 Z',
  brim: { x: 8, y: 9, width: 58, height: 13, rx: 6.5 },
  pompom: { cx: 93, cy: 10, r: 7.5 },
};

/**
 * O gorro solto, para pôr sobre um avatar: posicione com CSS (`.wv-santa-hat` já é absoluto no canto de cima). Só
 * aparece no Natal (<html data-season="christmas">); no resto do ano o CSS esconde.
 */
export function SantaHat({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true" focusable="false" className={className ? `wv-santa-hat ${className}` : 'wv-santa-hat'} {...props}>
      <g transform="rotate(-18 40 10)">
        <path className="wv-santa-hat__crown" d={SANTA_HAT.crown} />
        <rect className="wv-santa-hat__fur" {...SANTA_HAT.brim} />
        <circle className="wv-santa-hat__fur" {...SANTA_HAT.pompom} />
      </g>
    </svg>
  );
}

/** Duração da travessia (s): a mesma da animação no CSS e do som. */
const SLEIGH_SECONDS = 5.6;
/** Sem tecla há este tempo: a pessoa não está digitando. */
const TYPING_QUIET_MS = 4000;
/** Digitando ou aba escondida na hora marcada: tenta de novo depois disto. */
const RETRY_MS = 20_000;

/**
 * O navegador só deixa tocar som depois que a pessoa interagiu com a página (clique, toque ou tecla) desde a última
 * carga; antes disso o trenó passaria mudo. Sem a API (navegadores antigos), supõe que pode.
 */
function audioUnlocked(): boolean {
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return activation ? activation.hasBeenActive : true;
}

export interface ChristmasSleighProps {
  /** Produto (separa a contagem do dia no navegador). */
  product: string;
  /** Faz o trenó passar logo ao montar, fora da contagem (teste: ?treno=agora). */
  force?: boolean;
  /** Gravação dos sinos do trenó que o produto serve (ex.: /sounds/treno.mp3); sem ela, guizos sintetizados. */
  soundUrl?: string;
  testId?: string;
}

/**
 * Easter egg do Natal: o Papai Noel passa de trenó no alto da tela, da direita para a esquerda, em ~5,6 s, com os
 * guizos e o "ho ho ho" (se os sons estiverem ligados). Raro (lib/sleigh: até 3 por dia, 15 min entre uma e outra),
 * nunca com a pessoa digitando ou com a aba escondida, e nunca sem movimento (Mar calmo, prefers-reduced-motion) ou
 * fora do Natal. Não bloqueia cliques. Monte dentro da tela que deve ter o easter egg.
 */
export function ChristmasSleigh({ product, force = false, soundUrl, testId = 'christmas-sleigh' }: ChristmasSleighProps) {
  const { season, motion, prefs } = useExperience();
  const [pass, setPass] = useState(0);
  const sounds = useRef(prefs.sounds);
  sounds.current = prefs.sounds;
  const active = season === 'christmas' && motion;

  useEffect(() => {
    if (!active) return;
    const key = `wv-sleigh:${product}`;
    let lastKey = 0;
    let timer = 0;
    const onKey = () => {
      lastKey = Date.now();
    };
    const read = (now: number) => {
      try {
        return parseSleighLog(window.localStorage.getItem(key), now);
      } catch {
        return parseSleighLog(null, now);
      }
    };
    const plan = (delay: number | null) => {
      if (delay !== null) timer = window.setTimeout(fly, delay);
    };
    const onFirstClick = () => {
      // Depois do clique a página já pode tocar: não confere de novo (um clique sintético não libera o áudio e travaria aqui)
      timer = window.setTimeout(() => fly(true, true), 300);
    };
    const fly = (forced = false, clicked = false) => {
      const now = Date.now();
      if (document.hidden || now - lastKey < TYPING_QUIET_MS) return plan(RETRY_MS);
      // Com os sons ligados, espera a página poder tocar: o teste (?treno=agora) passa no primeiro clique; o normal tenta depois
      if (sounds.current && !clicked && !audioUnlocked()) {
        if (!forced) return plan(RETRY_MS);
        window.addEventListener('pointerdown', onFirstClick, { once: true });
        return;
      }
      const log = read(now);
      if (!forced && log.count >= SLEIGH_MAX_PER_DAY) return;
      try {
        window.localStorage.setItem(key, JSON.stringify(recordSleigh(log, now)));
      } catch {
        /* sem localStorage: passa assim mesmo */
      }
      setPass((n) => n + 1);
      if (sounds.current) playSleighPass({ seconds: SLEIGH_SECONDS, url: soundUrl });
      plan(nextSleighDelay(read(Date.now()), Date.now(), Math.random()));
    };
    window.addEventListener('keydown', onKey, true);
    if (force) timer = window.setTimeout(() => fly(true), 400);
    else plan(nextSleighDelay(read(Date.now()), Date.now(), Math.random()));
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onFirstClick);
      window.clearTimeout(timer);
    };
  }, [active, product, force, soundUrl]);

  if (!active || pass === 0) return null;
  return (
    <div
      key={pass}
      className="wv-sleigh"
      data-testid={testId}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setPass(0);
      }}
    >
      <svg viewBox="-1 -1 92 29" overflow="visible">
          <path d="M4,11 Q16,15.5 25,12.5 Q38,15.5 55.5,14.2" stroke="#E8B10F" strokeWidth=".7" fill="none"/><g transform="translate(0,0)" ><g className="wv-sleigh__deer">
          <g stroke="#5E3A1A" strokeWidth="1.7" strokeLinecap="round" fill="none"><g className="wv-sleigh__legs-back"><path d="M20,19 L19,27.8"/><path d="M22.5,18.5 L24.5,27"/></g><g className="wv-sleigh__legs-front"><path d="M9,19 L7.5,27.5" /><path d="M11,19 L11.6,27.8"/></g></g>
          <path d="M23,15.5 Q27,13.8 26.6,17.4 Q25.6,16.4 24.2,17.6 Z" fill="#E9D3B4"/>
          <ellipse cx="16" cy="17.2" rx="9" ry="4.3" fill="#8B5A2B"/>
          <ellipse cx="15" cy="19.2" rx="5.5" ry="1.7" fill="#E9D3B4" opacity=".55"/>
          <g className="wv-sleigh__head"><path d="M9.5,16 Q7.5,12 7,9.4 L10.2,8.8 Q10.6,12 12.6,14.4 Z" fill="#8B5A2B"/>
          <ellipse cx="6.4" cy="8.6" rx="3.3" ry="2.5" fill="#8B5A2B" transform="rotate(-18 6.4 8.6)"/>
          <circle cx="3.3" cy="9.6" r="1.25" fill="#DC2626"/>
          <circle cx="6.6" cy="7.7" r=".55" fill="#1f1d2b"/>
          <path d="M8.6,6.6 Q9.8,5.6 10.4,6.8" fill="#8B5A2B" stroke="#5E3A1A" strokeWidth=".5"/>
          <g stroke="#C69C6D" strokeWidth="1.05" strokeLinecap="round" fill="none"><path d="M7.6,6.4 Q7.4,3 9.4,1"/><path d="M7.6,4.2 L5.6,2.6"/><path d="M8.6,2.4 L10.8,2.2"/><path d="M6.2,6.6 Q5,4.4 3.4,3.6"/><path d="M4.6,4.4 L4.2,2.8"/></g></g>
          </g></g><g transform="translate(25,0)" ><g className="wv-sleigh__deer wv-sleigh__deer--late">
          <g stroke="#5E3A1A" strokeWidth="1.7" strokeLinecap="round" fill="none"><g className="wv-sleigh__legs-back"><path d="M20,19 L19,27.8"/><path d="M22.5,18.5 L24.5,27"/></g><g className="wv-sleigh__legs-front"><path d="M9,19 L7.5,27.5" /><path d="M11,19 L11.6,27.8"/></g></g>
          <path d="M23,15.5 Q27,13.8 26.6,17.4 Q25.6,16.4 24.2,17.6 Z" fill="#E9D3B4"/>
          <ellipse cx="16" cy="17.2" rx="9" ry="4.3" fill="#8B5A2B"/>
          <ellipse cx="15" cy="19.2" rx="5.5" ry="1.7" fill="#E9D3B4" opacity=".55"/>
          <g className="wv-sleigh__head"><path d="M9.5,16 Q7.5,12 7,9.4 L10.2,8.8 Q10.6,12 12.6,14.4 Z" fill="#8B5A2B"/>
          <ellipse cx="6.4" cy="8.6" rx="3.3" ry="2.5" fill="#8B5A2B" transform="rotate(-18 6.4 8.6)"/>
          <circle cx="3.3" cy="9.6" r="0.9" fill="#5E3A1A"/>
          <circle cx="6.6" cy="7.7" r=".55" fill="#1f1d2b"/>
          <path d="M8.6,6.6 Q9.8,5.6 10.4,6.8" fill="#8B5A2B" stroke="#5E3A1A" strokeWidth=".5"/>
          <g stroke="#C69C6D" strokeWidth="1.05" strokeLinecap="round" fill="none"><path d="M7.6,6.4 Q7.4,3 9.4,1"/><path d="M7.6,4.2 L5.6,2.6"/><path d="M8.6,2.4 L10.8,2.2"/><path d="M6.2,6.6 Q5,4.4 3.4,3.6"/><path d="M4.6,4.4 L4.2,2.8"/></g></g>
          </g></g><path d="M74,15 Q72.5,9 76.5,6.5 Q78,5.6 79.6,6.8 Q83,9.6 81.5,15 Z" fill="#7C5C3B"/><path d="M75.6,7.6 Q77.8,8.8 80,7.4" stroke="#E8B10F" strokeWidth=".9" fill="none"/><rect x="76.4" y="10.4" width="3.6" height="3.4" rx=".6" fill="#16A34A"/><path d="M78.2,10.4 V13.8 M76.4,12.1 H80" stroke="#E8B10F" strokeWidth=".6"/><g className="wv-sleigh__santa">
          <path d="M60,15 Q60.5,8.5 66,8.5 Q71.5,8.5 72,15 Z" fill="#DC2626"/>
          <path d="M62,11.6 Q58,12.2 54.5,14.4" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
          <circle cx="54.2" cy="14.6" r="1.3" fill="#fff"/>
          <circle cx="66" cy="6.1" r="3.3" fill="#FAD7B5"/>
          <path d="M62.8,6.4 Q66,12.6 69.2,6.4 Q69.4,10.2 66,11 Q62.6,10.2 62.8,6.4 Z" fill="#fff"/>
          <path d="M62.4,4.6 Q62.8,-0.6 67.6,0 Q71.6,.6 73.4,4.6 L70.4,4.4 Q69,3 67,3.6 Z" fill="#DC2626"/>
          <rect x="62" y="3.8" width="8.2" height="2" rx="1" fill="#fff"/><circle cx="73.6" cy="4.8" r="1.35" fill="#fff"/>
          <circle cx="64.8" cy="5.9" r=".45" fill="#1f1d2b"/>
          </g><path d="M55,14 L80,14 Q85.5,14 85,8.4 L88.6,8.4 Q90,20.6 79,21.6 L58,21.6 Q54,21.6 55,14 Z" fill="#DC2626"/>
          <path d="M56.4,16.4 L80.6,16.4" stroke="#E8B10F" strokeWidth=".9"/>
          <path d="M86.4,8.4 Q87.2,13 85.6,16.6" stroke="#E8B10F" strokeWidth=".9" fill="none"/>
          <path d="M51,26 L82,26 Q88.5,26 89.4,21 Q89.8,18.6 87.6,18.6" stroke="#E8B10F" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
          <path d="M51,26 Q48.6,26 49.2,24" stroke="#E8B10F" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
          <path d="M60,21.6 L59,26 M78,21.6 L79,26" stroke="#E8B10F" strokeWidth="1.2"/>
      </svg>
    </div>
  );
}
