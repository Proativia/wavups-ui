'use client';

import { Check, Info, Warning, X } from '@phosphor-icons/react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Toaster, toast, type ToasterProps } from 'sonner';
import {
  DEFAULT_PREFS,
  PREFS_STORAGE_KEY,
  parsePrefs,
  shouldCelebrate,
  showsWave,
  type CelebrationLevel,
  type CelebrationSize,
  type ExperiencePrefs,
} from '../lib/prefs';
import { contourPaths, wavePath } from '../lib/shapes';
import { activeSeason, type Season } from '../lib/season';
import { playSound as playRaw, setChristmasVoice, setSoundSeason, type PlayOptions, type SoundId } from '../lib/sounds';

/* ── Avisos: o sonner com a cara da Carta náutica (os toast() que já existem mudam sozinhos) ─────────────── */

/** O ícone do aviso com um pouco de água balançando no fundo do círculo ("Nível da maré", 1.5.3). */
function TideIcon({ children }: { children: ReactNode }) {
  return (
    <>
      <svg className="wv-toast__water" viewBox="0 0 46 14" aria-hidden="true">
        <path d="M0 5Q5.75 1 11.5 5T23 5T34.5 5T46 5V14H0z" fill="currentColor" />
      </svg>
      {children}
    </>
  );
}

export function WaveToaster(props: ToasterProps) {
  return (
    <Toaster
      position="bottom-right"
      gap={10}
      visibleToasts={4}
      icons={{
        success: <TideIcon><Check weight="bold" /></TideIcon>,
        error: <TideIcon><X weight="bold" /></TideIcon>,
        warning: <TideIcon><Warning weight="bold" /></TideIcon>,
        info: <TideIcon><Info weight="bold" /></TideIcon>,
      }}
      {...props}
      toastOptions={{
        unstyled: true,
        ...props.toastOptions,
        classNames: {
          toast: 'wv-toast',
          title: 'wv-toast__title',
          description: 'wv-toast__description',
          actionButton: 'wv-toast__action',
          cancelButton: 'wv-toast__cancel',
          closeButton: 'wv-toast__close',
          ...props.toastOptions?.classNames,
        },
      }}
    />
  );
}

/* ── Preferências e comemorações ──────────────────────────────────────────────────────────────────────────── */

export interface CelebrateInput {
  /** "Negócio ganho", "Meta batida". Curto. */
  title: string;
  /** O fato concreto ("R$ 18.400 com Marina Lopes. A meta subiu."). */
  description?: string;
  /** "big" só para marcos (meta batida, primeira venda). As pessoas podem desligar as pequenas. */
  size?: CelebrationSize;
}

interface ExperienceContextValue {
  prefs: ExperiencePrefs;
  setPrefs: (patch: Partial<ExperiencePrefs>) => void;
  /** Movimento liberado (sem Mar calmo e sem prefers-reduced-motion). */
  motion: boolean;
  celebrate: (input: CelebrateInput) => void;
  /** Toca um som do mar se a pessoa deixou "Sons" ligado. */
  playSound: (id: SoundId, options?: PlayOptions) => void;
  /** A época que vale agora ("christmas" no Natal) ou null. */
  season: Season | null;
  /** O produto participa do clima da época (mostra a chave em Configurações > Experiência). */
  seasonalEnabled: boolean;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export interface ExperienceProviderProps {
  children: ReactNode;
  /** Leva para Configurações > Experiência (o botão "Ajustar" do aviso da comemoração). */
  onAdjust?: () => void;
  /** Preferências salvas no servidor, se o produto guardar por usuário. Senão, ficam no navegador. */
  initialPrefs?: Partial<ExperiencePrefs>;
  /** Chamado quando a pessoa muda uma preferência (para salvar no servidor). */
  onPrefsChange?: (prefs: ExperiencePrefs) => void;
  /**
   * O produto participa do clima da época: no Natal (1º/12 a 6/1) os sons viram de Natal e cai neve no símbolo do menu,
   * a menos que a pessoa desligue "Clima de fim de ano". Padrão: não.
   */
  seasonal?: boolean;
  /** Endereço do "ho ho ho" que fecha a meta batida no Natal (ex.: /sounds/ho-ho-ho.mp3). */
  christmasVoiceUrl?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/**
 * Envolve o app: guarda as preferências de experiência, liga o Mar calmo no <html data-calm-sea> e
 * desenha a onda das comemorações na cor do produto. Coloque um <WaveToaster /> dentro dele.
 */
export function ExperienceProvider({ children, onAdjust, initialPrefs, onPrefsChange, seasonal = false, christmasVoiceUrl }: ExperienceProviderProps) {
  const [prefs, setPrefsState] = useState<ExperiencePrefs>({ ...DEFAULT_PREFS, ...initialPrefs });
  const [moment, setMoment] = useState<(CelebrateInput & { key: number }) | null>(null);
  const reduced = usePrefersReducedMotion();
  const timers = useRef<number[]>([]);
  const onChange = useRef(onPrefsChange);
  onChange.current = onPrefsChange;

  // Lê o que está salvo no navegador depois de montar (evita diferença com o HTML do servidor)
  useEffect(() => {
    if (initialPrefs) return;
    setPrefsState(parsePrefs(window.localStorage.getItem(PREFS_STORAGE_KEY)));
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFS_STORAGE_KEY) setPrefsState(parsePrefs(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [initialPrefs]);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.calmSea) root.setAttribute('data-calm-sea', '');
    else root.removeAttribute('data-calm-sea');
  }, [prefs.calmSea]);

  // A época depende do dia: calculada depois de montar, para o HTML do servidor não divergir
  const [season, setSeason] = useState<Season | null>(null);
  useEffect(() => {
    const next = activeSeason(prefs, seasonal);
    setSeason(next);
    setSoundSeason(next);
    const root = document.documentElement;
    if (next) root.setAttribute('data-season', next);
    else root.removeAttribute('data-season');
  }, [prefs, seasonal]);

  useEffect(() => {
    setChristmasVoice(christmasVoiceUrl ?? null);
    return () => setChristmasVoice(null);
  }, [christmasVoiceUrl]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const setPrefs = useCallback((patch: Partial<ExperiencePrefs>) => {
    setPrefsState((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* navegador sem armazenamento: vale só nesta aba */
      }
      onChange.current?.(next);
      return next;
    });
  }, []);

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const motion = showsWave(prefs, reduced);
  const motionRef = useRef(motion);
  motionRef.current = motion;

  const celebrate = useCallback(
    ({ title, description, size = 'small' }: CelebrateInput) => {
      const p = prefsRef.current;
      if (!shouldCelebrate(p, size)) return;
      if (p.sounds) playRaw(size === 'big' ? 'goal' : 'win');
      const notice = () =>
        toast.success(`${title}!`, {
          ...(description ? { description } : {}),
          duration: 7000,
          action: {
            label: 'Desativar comemorações',
            onClick: () => {
              setPrefs({ celebrations: 'none' });
              toast('Comemorações desativadas', { description: 'Você pode religar em Configurações, Experiência.' });
            },
          },
          ...(onAdjust ? { cancel: { label: 'Ajustar', onClick: onAdjust } } : {}),
        });
      if (!motionRef.current) {
        notice();
        return;
      }
      setMoment({ title, ...(description ? { description } : {}), size, key: Date.now() });
      timers.current.push(window.setTimeout(notice, 1900), window.setTimeout(() => setMoment(null), 2600));
    },
    [onAdjust, setPrefs],
  );

  const playSound = useCallback((id: SoundId, options?: PlayOptions) => {
    if (prefsRef.current.sounds) playRaw(id, options);
  }, []);

  const value = useMemo(
    () => ({ prefs, setPrefs, motion, celebrate, playSound, season, seasonalEnabled: seasonal }),
    [prefs, setPrefs, motion, celebrate, playSound, season, seasonal],
  );

  return (
    <ExperienceContext.Provider value={value}>
      {children}
      {moment ? <Moment key={moment.key} title={moment.title} {...(moment.description ? { description: moment.description } : {})} /> : null}
    </ExperienceContext.Provider>
  );
}

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error('useExperience precisa estar dentro de <ExperienceProvider>.');
  return ctx;
}

/** Atalho: const celebrate = useCelebrate(); celebrate({ title: 'Negócio ganho', description: '...' }). */
export function useCelebrate(): (input: CelebrateInput) => void {
  return useExperience().celebrate;
}

/** Atalho: const play = useSound(); play('message'). Respeita a preferência "Sons". */
export function useSound(): (id: SoundId, options?: PlayOptions) => void {
  return useExperience().playSound;
}

/** A onda que atravessa a tela na cor do produto, com o título no meio. */
function Moment({ title, description }: { title: string; description?: string }) {
  const crest = useMemo(() => wavePath(30, 14, 200, 1400, 62), []);
  const rings = useMemo(() => contourPaths(450, 380, 14, 0.6), []);
  return (
    <div className="wv-moment" aria-live="polite">
      <div className="wv-moment__sea">
        <svg className="wv-moment__crest" viewBox="0 0 1200 62" preserveAspectRatio="none" aria-hidden="true">
          <path d={crest} style={{ fill: 'var(--wv-c)' }} />
        </svg>
        <div className="wv-moment__body" />
        <svg className="wv-moment__contour" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="#fff">
          {rings.map((d) => (
            <path key={d.slice(0, 24)} d={d} />
          ))}
        </svg>
      </div>
      <div className="wv-moment__msg">
        <div className="wv-moment__title">{title}</div>
        {description ? <p className="wv-moment__text">{description}</p> : null}
      </div>
    </div>
  );
}

/* ── Configurações > Experiência ──────────────────────────────────────────────────────────────────────────── */

const LEVELS: { value: CelebrationLevel; label: string; hint: string }[] = [
  { value: 'all', label: 'Todas', hint: 'Negócio ganho, fatura paga, fila zerada e as metas.' },
  { value: 'big', label: 'Só as grandes', hint: 'Meta batida e marcos, como a primeira venda do mês.' },
  { value: 'none', label: 'Nenhuma', hint: 'Sem onda e sem aviso de comemoração.' },
];

/** O painel de Configurações > Experiência: comemorações, sons e Mar calmo. */
export function ExperiencePreferences({ title = 'Comemorações' }: { title?: string }) {
  const { prefs, setPrefs, celebrate, season, seasonalEnabled } = useExperience();
  return (
    <div className="wv-prefs">
      <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <legend className="wv-prefs__title">{title}</legend>
        {LEVELS.map((l) => (
          <label key={l.value} className="wv-opt">
            <input type="radio" name="wv-celebrations" value={l.value} checked={prefs.celebrations === l.value} onChange={() => setPrefs({ celebrations: l.value })} />
            <span className="wv-opt__label">{l.label}</span>
            <span className="wv-opt__hint">{l.hint}</span>
          </label>
        ))}
      </fieldset>
      <label className="wv-switch">
        <span>
          <span className="wv-switch__label">Sons</span>
          <span className="wv-switch__hint">
            {season === 'christmas'
              ? 'Sons de Natal nos avisos e nas comemorações: guizos do trenó, Jingle Bells, sininhos.'
              : 'Sons do mar nos avisos e nas comemorações: golfinho, gaivota, onda, sino do navio.'}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={prefs.sounds}
          onChange={(e) => {
            setPrefs({ sounds: e.target.checked });
            if (e.target.checked) playRaw('message');
          }}
        />
        <span className="wv-switch__track" aria-hidden="true" />
      </label>
      {seasonalEnabled ? (
        <label className="wv-switch">
          <span>
            <span className="wv-switch__label">Clima de fim de ano</span>
            <span className="wv-switch__hint">De 1º de dezembro a 6 de janeiro, sons de Natal, neve e gorro de Papai Noel no símbolo do menu e no seu avatar.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            data-testid="experience-seasonal"
            checked={prefs.seasonal}
            onChange={(e) => {
              setPrefs({ seasonal: e.target.checked });
              // A época muda no próximo efeito; o som de teste já sai no tema novo
              setSoundSeason(activeSeason({ seasonal: e.target.checked }, true));
              if (prefs.sounds) playRaw('message');
            }}
          />
          <span className="wv-switch__track" aria-hidden="true" />
        </label>
      ) : null}
      <label className="wv-switch">
        <span>
          <span className="wv-switch__label">Mar calmo</span>
          <span className="wv-switch__hint">Desliga as animações. As comemorações viram só o aviso.</span>
        </span>
        <input type="checkbox" role="switch" checked={prefs.calmSea} onChange={(e) => setPrefs({ calmSea: e.target.checked })} />
        <span className="wv-switch__track" aria-hidden="true" />
      </label>
      {prefs.celebrations !== 'none' ? (
        <div>
          <button
            type="button"
            className="wv-toast__action"
            style={{ background: 'var(--wv-ink)', marginTop: 4 }}
            onClick={() => celebrate({ title: 'Assim fica', description: 'Uma comemoração de teste.', size: 'big' })}
          >
            Ver como fica
          </button>
        </div>
      ) : null}
    </div>
  );
}
