/**
 * Sons do mar (aprovados pelo PO em 2026-12-07, rodada 4).
 *
 * Regra: cada som é só a coisa em si (água, golfinho, gaivota, sino de bronze, vento, buzina, sonar).
 * Nada de notas musicais por cima (sem brilho, arpejo ou acorde): é isso que deixa som com cara de IA.
 *
 * Tudo é sintetizado na hora com Web Audio, sem arquivo para baixar. A prévia que o PO ouviu fica em
 * wavups/analises/sons.html; os números aqui são os mesmos de lá.
 */

export type SoundId =
  | 'message'
  | 'sent'
  | 'lead'
  | 'reminder'
  | 'assigned'
  | 'info'
  | 'win'
  | 'overdue'
  | 'goal'
  | 'calm'
  | 'call'
  | 'aiAsk'
  | 'aiReply';

export interface SoundInfo {
  /** Nome que a pessoa vê (Configurações, prévia). */
  name: string;
  /** Quando toca. */
  when: string;
}

export const SOUNDS: Record<SoundId, SoundInfo> = {
  message: { name: 'Golfinho', when: 'Nova mensagem de cliente ou do chat interno. Na conversa aberta, a 60%.' },
  sent: { name: 'Bolhas', when: 'Mensagem enviada por você.' },
  lead: { name: 'Gaivota', when: 'Novo lead e novo cliente atendido.' },
  reminder: { name: 'Duas gaivotas', when: 'Lembretes e agendamentos.' },
  assigned: { name: 'Sino do navio', when: 'Algo passado para você e menção no chat.' },
  info: { name: 'Brisa', when: 'Comentário, automação executada, fatura criada.' },
  win: { name: 'Golfinho saltando', when: 'Fatura paga, negócio ganho, reserva confirmada.' },
  overdue: { name: 'Farol', when: 'Fatura vencida.' },
  goal: { name: 'Maré cheia', when: 'Meta batida e primeiras vezes.' },
  calm: { name: 'Mar calmo', when: 'Fila zerada, tudo em dia.' },
  call: { name: 'Buzina de barco', when: 'Ligação chegando (repete a cada 1,6 s enquanto toca).' },
  aiAsk: { name: 'Sonar', when: 'Pergunta ao assistente.' },
  aiReply: { name: 'Sonar de volta', when: 'Resposta do assistente.' },
};

export const SOUND_IDS = Object.keys(SOUNDS) as SoundId[];

/**
 * Tipo de notificação do CRM (enum NotificationType) para o som. Tipo que não está aqui toca "info".
 * Os outros produtos usam os mesmos sons pelo significado (Finance: fatura paga = win; Coworking: reserva = win).
 */
export const NOTIFICATION_SOUND: Record<string, SoundId> = {
  NEW_MESSAGE: 'message',
  INTERNAL_CHAT_MESSAGE: 'message',
  INTERNAL_CHAT_MENTION: 'assigned',
  NEW_LEAD: 'lead',
  NEW_CUSTOMER_SERVED: 'lead',
  NEW_SCHEDULING: 'reminder',
  SCHEDULING_REMINDER: 'reminder',
  TASK_REMINDER: 'reminder',
  DEAL_REMINDER: 'reminder',
  CUSTOM_REMINDER: 'reminder',
  LEAD_ASSIGNED: 'assigned',
  DEAL_ASSIGNED: 'assigned',
  TASK_ASSIGNED: 'assigned',
  TASK_COMMENT: 'info',
  AUTOMATION: 'info',
  INVOICE_CREATED: 'info',
  INVOICE_PAID: 'win',
  INVOICE_OVERDUE: 'overdue',
};

export function soundForNotification(type: string): SoundId {
  return NOTIFICATION_SOUND[type] ?? 'info';
}

/* ── Síntese ─────────────────────────────────────────────────────────────────────────────────────────────── */

type Ctx = BaseAudioContext;
type Out = AudioNode;

const noiseBuffers = new WeakMap<Ctx, AudioBuffer>();
function noiseBuffer(c: Ctx): AudioBuffer {
  let b = noiseBuffers.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBuffers.set(c, b);
  }
  return b;
}

function envelope(g: GainNode, t: number, attack: number, peak: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

interface ToneOpts {
  t: number;
  f: number;
  to?: number;
  type?: OscillatorType;
  a?: number;
  d?: number;
  g?: number;
  lp?: number;
  glide?: number;
  vib?: number;
  vr?: number;
}

function tone(c: Ctx, o: Out, { t, f, to = f, type = 'sine', a = 0.006, d = 0.2, g = 0.3, lp = 3200, glide = 0.6, vib = 0, vr = 6 }: ToneOpts) {
  const s = c.createOscillator();
  const fl = c.createBiquadFilter();
  const e = c.createGain();
  s.type = type;
  s.frequency.setValueAtTime(f, t);
  if (to !== f) s.frequency.exponentialRampToValueAtTime(to, t + Math.max(0.01, d * glide));
  if (vib) {
    const l = c.createOscillator();
    const lg = c.createGain();
    l.frequency.value = vr;
    lg.gain.value = vib;
    l.connect(lg).connect(s.frequency);
    l.start(t);
    l.stop(t + a + d + 0.05);
  }
  fl.type = 'lowpass';
  fl.frequency.value = lp;
  envelope(e, t, a, g, d);
  s.connect(fl).connect(e).connect(o);
  s.start(t);
  s.stop(t + a + d + 0.05);
}

interface NoiseOpts {
  t: number;
  a?: number;
  d?: number;
  g?: number;
  type?: BiquadFilterType;
  f?: number;
  to?: number;
  q?: number;
}

function noise(c: Ctx, o: Out, { t, a = 0.05, d = 0.3, g = 0.3, type = 'lowpass', f = 800, to = f, q = 0.7 }: NoiseOpts) {
  const s = c.createBufferSource();
  const fl = c.createBiquadFilter();
  const e = c.createGain();
  s.buffer = noiseBuffer(c);
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  fl.frequency.exponentialRampToValueAtTime(to, t + a + d);
  envelope(e, t, a, g, d);
  s.connect(fl).connect(e).connect(o);
  s.start(t, Math.random() * 1.5);
  s.stop(t + a + d + 0.05);
}

/** Gaivota: um "kiô" curto, a voz passando por um filtro de banda. */
function gull(c: Ctx, o: Out, t: number, g = 0.3, f = 1500) {
  const s = c.createOscillator();
  const bp = c.createBiquadFilter();
  const lp = c.createBiquadFilter();
  const e = c.createGain();
  const l = c.createOscillator();
  const lg = c.createGain();
  s.type = 'sawtooth';
  s.frequency.setValueAtTime(f, t);
  s.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.05);
  s.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.24);
  l.frequency.value = 26;
  lg.gain.value = f * 0.03;
  l.connect(lg).connect(s.frequency);
  bp.type = 'bandpass';
  bp.frequency.value = f * 1.15;
  bp.Q.value = 2.5;
  lp.type = 'lowpass';
  lp.frequency.value = 3600;
  envelope(e, t, 0.02, g, 0.24);
  s.connect(bp).connect(lp).connect(e).connect(o);
  s.start(t);
  l.start(t);
  s.stop(t + 0.3);
  l.stop(t + 0.3);
}

/** Golfinho curto: dois cliques e um assobio que sobe e volta. */
function dolphin(c: Ctx, o: Out, t: number, g = 0.22) {
  for (const k of [0, 0.035, 0.065]) noise(c, o, { t: t + k, a: 0.001, d: 0.012, g: g * 0.6, type: 'bandpass', f: 4200, q: 2 });
  tone(c, o, { t: t + 0.1, f: 2300, to: 3700, a: 0.02, d: 0.26, g, lp: 6000, glide: 0.55, vib: 70, vr: 13 });
}

function bubbles(c: Ctx, o: Out, t: number, g = 0.28) {
  const steps: [number, number][] = [[0, 560], [0.05, 720], [0.09, 640], [0.14, 880], [0.19, 800]];
  steps.forEach(([k, f], i) => tone(c, o, { t: t + k, f, to: f * 1.9, a: 0.003, d: 0.055, g: g * (1 - i * 0.12), lp: 3000, glide: 0.5 }));
}

/** Trem de cliques de ecolocalização. */
function clicks(c: Ctx, o: Out, t: number, n = 6, g = 0.12) {
  let k = 0;
  for (let i = 0; i < n; i++) {
    noise(c, o, { t: t + k, a: 0.001, d: 0.006, g: g * (1 - i / (n * 1.6)), type: 'bandpass', f: 5200, q: 3 });
    k += 0.03 - i * 0.003;
  }
}

/** Assobio de golfinho seguindo um contorno de frequência (sobe, desce, sobe). */
function whistle(c: Ctx, o: Out, t: number, path: number[], dur: number, g: number, vib = 40, vr = 11) {
  const s = c.createOscillator();
  const h = c.createOscillator();
  const hg = c.createGain();
  const fl = c.createBiquadFilter();
  const e = c.createGain();
  const l = c.createOscillator();
  const lg = c.createGain();
  s.frequency.setValueCurveAtTime(new Float32Array(path), t, dur);
  h.frequency.setValueCurveAtTime(new Float32Array(path.map((f) => f * 2)), t, dur);
  hg.gain.value = 0.12;
  l.frequency.value = vr;
  lg.gain.value = vib;
  l.connect(lg);
  lg.connect(s.frequency);
  fl.type = 'lowpass';
  fl.frequency.value = 7000;
  e.gain.setValueAtTime(0.0001, t);
  e.gain.exponentialRampToValueAtTime(g, t + 0.03);
  e.gain.setValueAtTime(g, t + dur * 0.75);
  e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl);
  h.connect(hg).connect(fl);
  fl.connect(e).connect(o);
  for (const x of [s, h, l]) {
    x.start(t);
    x.stop(t + dur + 0.02);
  }
}

function splashOut(c: Ctx, o: Out, t: number, g = 0.25) {
  noise(c, o, { t, a: 0.03, d: 0.2, g, type: 'bandpass', f: 900, to: 2600, q: 0.9 });
}

function splashIn(c: Ctx, o: Out, t: number, g = 0.32) {
  noise(c, o, { t, a: 0.01, d: 0.35, g, f: 2500, to: 500 });
  bubbles(c, o, t + 0.1, g * 0.35);
}

/** Espuma: estalos curtos de água. Semente fixa para soar igual toda vez. */
function foam(c: Ctx, o: Out, t: number, d: number, g: number, density = 70) {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = Math.round(d * density);
  for (let i = 0; i < n; i++) {
    const k = rnd() * d;
    const fade = 1 - k / d;
    noise(c, o, { t: t + k, a: 0.002, d: 0.008 + rnd() * 0.02, g: g * fade * (0.4 + rnd() * 0.6), type: 'highpass', f: 2200 + rnd() * 2400, q: 0.7 });
  }
}

function wave(c: Ctx, o: Out, t: number, rise: number, size: number) {
  noise(c, o, { t, a: rise, d: 0.22, g: size, f: 250, to: 1800 });
  noise(c, o, { t: t + rise, a: 0.012, d: 0.5, g: size * 0.75, type: 'bandpass', f: 1300, to: 500, q: 0.5 });
  foam(c, o, t + rise + 0.04, 0.9, size * 0.22);
  noise(c, o, { t: t + rise + 0.25, a: 0.25, d: 0.9, g: size * 0.3, f: 900, to: 250 });
}

/** Água batendo de leve no casco. */
function lap(c: Ctx, o: Out, t: number, g = 0.25) {
  noise(c, o, { t, a: 0.06, d: 0.14, g, type: 'bandpass', f: 600, to: 900, q: 1.2 });
  noise(c, o, { t: t + 0.13, a: 0.02, d: 0.08, g: g * 0.45, type: 'bandpass', f: 1100, q: 2 });
}

/** Sino de bronze de navio: a batida do badalo e os parciais inarmônicos do bronze. */
function shipBell(c: Ctx, o: Out, t: number, g = 0.3, f = 620) {
  noise(c, o, { t, a: 0.002, d: 0.03, g: g * 0.5, f: 900 });
  tone(c, o, { t, f: 180, to: 140, type: 'triangle', a: 0.002, d: 0.05, g: g * 0.4, lp: 900 });
  const parts: [number, number][] = [[1, 1], [2.32, 0.6], [2.8, 0.45], [3.95, 0.3], [5.2, 0.2], [6.8, 0.1]];
  parts.forEach(([r, amp], i) => tone(c, o, { t, f: f * r, a: 0.003, d: 1.8 / (1 + i * 0.6), g: g * amp * 0.55, lp: 4000 }));
}

function horn(c: Ctx, o: Out, t: number, g = 0.2) {
  tone(c, o, { t, f: 150, type: 'sawtooth', a: 0.05, d: 0.3, g, lp: 650 });
  tone(c, o, { t, f: 300, type: 'triangle', a: 0.05, d: 0.28, g: g * 0.25, lp: 900 });
}

type Synth = (c: Ctx, o: Out, t: number) => void;

const SYNTH: Record<SoundId, Synth> = {
  message: (c, o, t) => dolphin(c, o, t, 0.2),
  sent: (c, o, t) => {
    const steps: [number, number][] = [[0, 340], [0.06, 460], [0.1, 400], [0.17, 560], [0.23, 500]];
    steps.forEach(([k, f], i) => tone(c, o, { t: t + k, f, to: f * 1.7, a: 0.002, d: 0.035, g: 0.22 * (1 - i * 0.12), lp: 1800, glide: 0.6 }));
    noise(c, o, { t, a: 0.03, d: 0.12, g: 0.08, f: 500, to: 300 });
  },
  lead: (c, o, t) => {
    noise(c, o, { t, a: 0.15, d: 0.4, g: 0.1, f: 500, to: 900 });
    gull(c, o, t + 0.05, 0.3, 1500);
  },
  reminder: (c, o, t) => {
    noise(c, o, { t, a: 0.2, d: 0.6, g: 0.1, f: 500, to: 900 });
    gull(c, o, t + 0.05, 0.28, 1500);
    gull(c, o, t + 0.36, 0.24, 1300);
  },
  assigned: (c, o, t) => {
    shipBell(c, o, t);
    shipBell(c, o, t + 0.32, 0.26);
  },
  info: (c, o, t) => {
    noise(c, o, { t, a: 0.18, d: 0.35, g: 0.26, type: 'bandpass', f: 1400, to: 700, q: 0.6 });
    noise(c, o, { t: t + 0.05, a: 0.12, d: 0.3, g: 0.07, type: 'highpass', f: 3500, to: 2500 });
  },
  win: (c, o, t) => {
    clicks(c, o, t);
    whistle(c, o, t + 0.12, [2600, 3400, 4300, 3600, 4800], 0.42, 0.09);
    splashOut(c, o, t + 0.5, 0.3);
    splashIn(c, o, t + 0.85, 0.4);
    foam(c, o, t + 0.9, 0.5, 0.08);
  },
  overdue: (c, o, t) => {
    tone(c, o, { t, f: 196, type: 'sawtooth', a: 0.12, d: 0.5, g: 0.22, lp: 420 });
    tone(c, o, { t: t + 0.45, f: 165, type: 'sawtooth', a: 0.12, d: 0.7, g: 0.2, lp: 380 });
    noise(c, o, { t, a: 0.2, d: 0.9, g: 0.06, f: 300, to: 200 });
  },
  goal: (c, o, t) => {
    wave(c, o, t, 0.35, 0.22);
    wave(c, o, t + 0.75, 0.4, 0.3);
    wave(c, o, t + 1.6, 0.5, 0.42);
    gull(c, o, t + 2.6, 0.08, 1700);
  },
  calm: (c, o, t) => {
    noise(c, o, { t, a: 0.1, d: 1.4, g: 0.3, f: 1400, to: 250 });
    foam(c, o, t + 0.05, 0.8, 0.06);
    lap(c, o, t + 1.3, 0.12);
  },
  /** Um ciclo: dois toques curtos e graves. O startRingtone repete a cada 1,6 s, como na prévia. */
  call: (c, o, t) => {
    horn(c, o, t);
    horn(c, o, t + 0.42, 0.18);
  },
  aiAsk: (c, o, t) => {
    noise(c, o, { t, a: 0.002, d: 0.03, g: 0.15, f: 300 });
    tone(c, o, { t, f: 1180, a: 0.003, d: 0.9, g: 0.3, lp: 3000 });
    tone(c, o, { t: t + 0.45, f: 1180, a: 0.01, d: 0.5, g: 0.07, lp: 1400 });
  },
  aiReply: (c, o, t) => {
    tone(c, o, { t, f: 1050, a: 0.01, d: 0.3, g: 0.08, lp: 1500 });
    tone(c, o, { t: t + 0.18, f: 1050, a: 0.004, d: 0.7, g: 0.28, lp: 2600 });
  },
};

/** Ganho de cada som para que todos tenham o mesmo pico (0,24), medido na prévia aprovada. */
export const SOUND_TRIM: Record<SoundId, number> = {
  message: 1.14,
  sent: 1.17,
  lead: 1.19,
  reminder: 1.28,
  assigned: 0.65,
  info: 1.23,
  win: 0.72,
  overdue: 1.28,
  goal: 0.9,
  calm: 1.1,
  call: 1.26,
  aiAsk: 0.72,
  aiReply: 0.79,
};

/** Duração de cada som, em segundos (com a cauda do eco). */
export const SOUND_LENGTH: Record<SoundId, number> = {
  message: 1.2,
  sent: 1.2,
  lead: 1.2,
  reminder: 1.2,
  assigned: 2.2,
  info: 1.2,
  win: 1.8,
  overdue: 1.4,
  goal: 3.6,
  calm: 2,
  call: 1.2,
  aiAsk: 1.4,
  aiReply: 1.2,
};

/** Um pouco de ambiente (eco curto), igual à prévia. */
const impulses = new WeakMap<Ctx, AudioBuffer>();
function room(c: Ctx, dest: AudioNode, trim: number): GainNode {
  let impulse = impulses.get(c);
  if (!impulse) {
    const n = Math.floor(c.sampleRate * 1.4);
    impulse = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    }
    impulses.set(c, impulse);
  }
  const dry = c.createGain();
  const wet = c.createGain();
  const verb = c.createConvolver();
  verb.buffer = impulse;
  dry.gain.value = trim;
  wet.gain.value = 0.16;
  dry.connect(dest);
  dry.connect(verb).connect(wet).connect(dest);
  return dry;
}

/** Monta o som num contexto qualquer (ao vivo ou OfflineAudioContext, para testes e prévias). */
export function renderSound(c: BaseAudioContext, dest: AudioNode, id: SoundId, at = 0, volume = 1): void {
  const g = c.createGain();
  g.gain.value = volume;
  g.connect(dest);
  SYNTH[id](c, room(c, g, SOUND_TRIM[id]), at);
}

/* ── Tocar ───────────────────────────────────────────────────────────────────────────────────────────────── */

let live: AudioContext | null = null;

function liveContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!live) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    live = new Ctor();
  }
  if (live.state === 'suspended') void live.resume().catch(() => undefined);
  return live;
}

export interface PlayOptions {
  /** 0 a 1. A mensagem na conversa aberta usa 0,6. */
  volume?: number;
  /** Atraso em segundos. */
  delay?: number;
}

/**
 * Toca um som do mar. Não respeita a preferência "Sons" sozinho: dentro do app use o `playSound` do
 * `useExperience()` (ou `useSound()`), que já confere. No servidor ou sem áudio, não faz nada.
 */
export function playSound(id: SoundId, { volume = 1, delay = 0 }: PlayOptions = {}): void {
  try {
    const c = liveContext();
    if (!c) return;
    renderSound(c, c.destination, id, c.currentTime + 0.03 + delay, volume);
  } catch {
    /* sem áudio (aba sem permissão de som, navegador antigo): segue em silêncio */
  }
}

/** Toque de ligação: a buzina a cada 1,6 s até chamar a função devolvida. */
export function startRingtone({ volume = 1, every = 1.6 }: { volume?: number; every?: number } = {}): () => void {
  if (typeof window === 'undefined') return () => undefined;
  playSound('call', { volume });
  const timer = window.setInterval(() => playSound('call', { volume }), every * 1000);
  return () => window.clearInterval(timer);
}
