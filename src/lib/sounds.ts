import type { Season } from './season';

/**
 * Sons do mar (aprovados pelo PO em 2026-12-07, rodada 4). Na época de Natal, os de Natal (fim do arquivo).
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

/* ── Natal (aprovado pelo PO em 14/12/2026) ──────────────────────────────────────────────────────────────── */
// O que todo mundo reconhece como Natal: guizos do trenó, celesta, caixinha de música e sinos, com trechos curtos de
// canções em domínio público ("Jingle Bells", "Noite Feliz", "Carol of the Bells"). Diferente do mar, aqui há notas: é o
// que faz soar Natal. A prévia aprovada fica em wavups/analises/natal.html; os números aqui são os mesmos de lá.

const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, Bb5: 932.33, C6: 1046.5, E6: 1318.51, G6: 1567.98, G4: 392, A4: 440, E4: 329.63 } as const;
type Note = keyof typeof NOTE;

function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Guizo do trenó (modelo PhISEM): várias bolinhas batendo na casca; cada batida faz soar 2,5 / 5,3 / 6,5 kHz. */
function jingle(c: Ctx, o: Out, t: number, g = 0.25, n = 18, spread = 0.09, seed = 3) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    const k = Math.pow(r(), 1.6) * spread;
    const amp = g * (0.35 + r() * 0.65) * (1 - k / (spread * 1.4));
    for (const [f, q, w] of [[2500, 40, 1], [5300, 55, 0.7], [6500, 60, 0.55]] as const) {
      noise(c, o, { t: t + k, a: 0.0008, d: 0.05 + r() * 0.05, g: amp * w * 7, type: 'bandpass', f: f * (0.94 + r() * 0.12), q });
    }
    noise(c, o, { t: t + k, a: 0.0005, d: 0.006, g: amp * 0.8, type: 'highpass', f: 7000 });
  }
}

/** O ritmo do trenó: chacoalhar forte e fraco, como o trote das renas. */
function sleighRide(c: Ctx, o: Out, t: number, beats: number, g = 0.22, step = 0.16) {
  for (let i = 0; i < beats; i++) {
    const accent = i % 2 === 0;
    jingle(c, o, t + i * step, accent ? g : g * 0.6, accent ? 20 : 12, accent ? 0.08 : 0.05, i * 7 + 3);
  }
}

/** Celesta / glockenspiel: barra de metal, parciais 1 / 2,76 / 5,4. */
function celesta(c: Ctx, o: Out, t: number, f: number, g = 0.22, d = 0.9) {
  tone(c, o, { t, f, a: 0.002, d, g, lp: 9000 });
  tone(c, o, { t, f: f * 2.76, a: 0.001, d: d * 0.35, g: g * 0.28, lp: 12000 });
  tone(c, o, { t, f: f * 5.4, a: 0.001, d: d * 0.12, g: g * 0.12, lp: 14000 });
}

/** Caixinha de música: a lâmina do pente e o "tic" do pino. */
function musicBox(c: Ctx, o: Out, t: number, f: number, g = 0.2, d = 1.2) {
  noise(c, o, { t, a: 0.0005, d: 0.004, g: g * 0.25, type: 'highpass', f: 6000 });
  tone(c, o, { t, f, a: 0.002, d, g, lp: 8000 });
  tone(c, o, { t, f: f * 3, a: 0.001, d: d * 0.25, g: g * 0.12, lp: 12000 });
}

/** Sininho de mão (dos corais de sinos). */
function handbell(c: Ctx, o: Out, t: number, f = 1320, g = 0.26) {
  noise(c, o, { t, a: 0.001, d: 0.012, g: g * 0.35, type: 'highpass', f: 3000 });
  const parts: [number, number][] = [[1, 1], [2.01, 0.3], [2.76, 0.45], [4.1, 0.18], [5.4, 0.1]];
  parts.forEach(([r, a], i) => tone(c, o, { t, f: f * r, a: 0.002, d: 1.2 / (1 + i * 0.7), g: g * a * 0.5, lp: 12000 }));
}

/** Sino de igreja: hum grave, fundamental e parciais do bronze. */
function churchBell(c: Ctx, o: Out, t: number, g = 0.3, f = 392) {
  noise(c, o, { t, a: 0.002, d: 0.04, g: g * 0.4, f: 1200 });
  const parts: [number, number, number][] = [[0.5, 0.5, 2.6], [1, 0.8, 1.9], [1.19, 0.45, 1.5], [1.5, 0.3, 1.2], [2, 0.5, 1.1], [2.5, 0.2, 0.8], [3, 0.15, 0.6]];
  parts.forEach(([r, a, d]) => tone(c, o, { t, f: f * r, a: 0.003, d, g: g * a * 0.5, lp: 5000 }));
}

/** Brilho mágico: a varinha de condão das animações de Natal. */
function sparkle(c: Ctx, o: Out, t: number, notes: number[], g = 0.12, step = 0.045) {
  notes.forEach((f, i) => celesta(c, o, t + i * step, f, g * (1 - i * 0.06), 0.5));
}

type Melody = readonly (readonly [Note, number])[];
const JINGLE_BELLS: Melody = [['E5', 0], ['E5', 0.16], ['E5', 0.32]];
const JINGLE_BELLS_TWICE: Melody = [['E5', 0], ['E5', 0.16], ['E5', 0.32], ['E5', 0.64], ['E5', 0.8], ['E5', 0.96]];
const ALL_THE_WAY: Melody = [['E5', 0], ['G5', 0.16], ['C5', 0.32], ['D5', 0.52], ['E5', 0.68]];

function melody(c: Ctx, o: Out, t: number, notes: Melody, g: number, voice: (c: Ctx, o: Out, t: number, f: number, g: number) => void = celesta) {
  for (const [n, k] of notes) voice(c, o, t + k, NOTE[n], g);
}

const CHRISTMAS_SYNTH: Record<SoundId, Synth> = {
  message: (c, o, t) => {
    melody(c, o, t, JINGLE_BELLS, 0.2);
    jingle(c, o, t, 0.14, 14, 0.07, 4);
  },
  sent: (c, o, t) => jingle(c, o, t, 0.24, 22, 0.1, 9),
  lead: (c, o, t) => {
    celesta(c, o, t, NOTE.E5, 0.2);
    celesta(c, o, t + 0.16, NOTE.G5, 0.2);
    jingle(c, o, t + 0.16, 0.14, 14, 0.06, 5);
  },
  reminder: (c, o, t) => {
    melody(c, o, t, JINGLE_BELLS_TWICE, 0.18);
    sleighRide(c, o, t, 7, 0.12);
  },
  assigned: (c, o, t) => melody(c, o, t, [['Bb5', 0], ['A5', 0.17], ['Bb5', 0.34], ['G5', 0.51]], 0.26, (cc, oo, tt, f, g) => handbell(cc, oo, tt, f, g)),
  info: (c, o, t) => sparkle(c, o, t, [NOTE.G6, NOTE.E6, NOTE.C6, NOTE.G5], 0.1),
  win: (c, o, t) => {
    melody(c, o, t, ALL_THE_WAY, 0.2);
    sleighRide(c, o, t, 6, 0.13);
    jingle(c, o, t + 0.68, 0.22, 24, 0.12, 11);
  },
  overdue: (c, o, t) => {
    churchBell(c, o, t, 0.3, 196);
    churchBell(c, o, t + 0.7, 0.24, 165);
  },
  goal: (c, o, t) => {
    melody(c, o, t, JINGLE_BELLS_TWICE, 0.18);
    melody(c, o, t + 1.28, ALL_THE_WAY, 0.2);
    sleighRide(c, o, t, 13, 0.13);
    jingle(c, o, t + 1.96, 0.24, 26, 0.14, 13);
    sparkle(c, o, t + 2.3, [NOTE.C6, NOTE.E6, NOTE.G6], 0.07);
  },
  calm: (c, o, t) => melody(c, o, t, [['G4', 0], ['A4', 0.45], ['G4', 0.75], ['E4', 0.95]], 0.2, (cc, oo, tt, f, g) => musicBox(cc, oo, tt, f * 2, g, 1.4)),
  /** Um ciclo do trenó; o startRingtone repete a cada 1,6 s. */
  call: (c, o, t) => sleighRide(c, o, t, 6, 0.24, 0.13),
  aiAsk: (c, o, t) => sparkle(c, o, t, [NOTE.C6, NOTE.E6, NOTE.G6], 0.11),
  aiReply: (c, o, t) => sparkle(c, o, t, [NOTE.G6, NOTE.E6, NOTE.C6], 0.1),
};

/** Nomes dos sons de Natal (Configurações, prévia). Tocam nos mesmos momentos dos sons do mar. */
export const CHRISTMAS_SOUND_NAMES: Record<SoundId, string> = {
  message: 'Jingle bells',
  sent: 'Guizos',
  lead: 'Sininho e guizo',
  reminder: 'Jingle bells, jingle bells',
  assigned: 'Carol of the Bells',
  info: 'Brilho mágico',
  win: 'Jingle all the way',
  overdue: 'Sino da igreja',
  goal: 'Jingle Bells inteiro',
  calm: 'Noite Feliz',
  call: 'Trenó do Papai Noel',
  aiAsk: 'Brilho subindo',
  aiReply: 'Brilho descendo',
};

/** Ganho de cada som de Natal para o mesmo pico (0,24) dos sons do mar, medido na prévia aprovada. */
export const CHRISTMAS_SOUND_TRIM: Record<SoundId, number> = {
  message: 0.73, sent: 1.03, lead: 0.62, reminder: 0.77, assigned: 0.83, info: 1.38, win: 0.64,
  overdue: 0.81, goal: 0.55, calm: 0.96, call: 0.97, aiAsk: 1.3, aiReply: 1.38,
};

/** Duração de cada som de Natal, em segundos (com a cauda do eco). */
export const CHRISTMAS_SOUND_LENGTH: Record<SoundId, number> = {
  message: 1.4, sent: 1.1, lead: 1.4, reminder: 2.2, assigned: 2.2, info: 1.2, win: 2,
  overdue: 3.2, goal: 3.6, calm: 3, call: 1.4, aiAsk: 1.1, aiReply: 1.1,
};

/* ── Época atual ── */

let currentSeason: Season | null = null;

/** O ExperienceProvider avisa a época que vale para a pessoa (null = o mar). Todos os playSound seguem a escolha. */
export function setSoundSeason(season: Season | null): void {
  currentSeason = season;
}

export function soundSeason(): Season | null {
  return currentSeason;
}

/** O nome do som que toca agora (do mar ou de Natal). */
export function soundName(id: SoundId, season: Season | null = currentSeason): string {
  return season === 'christmas' ? CHRISTMAS_SOUND_NAMES[id] : SOUNDS[id].name;
}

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

/** Monta o som num contexto qualquer (ao vivo ou OfflineAudioContext, para testes e prévias). `season` escolhe o tema. */
export function renderSound(c: BaseAudioContext, dest: AudioNode, id: SoundId, at = 0, volume = 1, season: Season | null = null): void {
  const g = c.createGain();
  g.gain.value = volume;
  g.connect(dest);
  if (season === 'christmas') CHRISTMAS_SYNTH[id](c, room(c, g, CHRISTMAS_SOUND_TRIM[id]), at);
  else SYNTH[id](c, room(c, g, SOUND_TRIM[id]), at);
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
    renderSound(c, c.destination, id, c.currentTime + 0.03 + delay, volume, currentSeason);
    if (id === 'goal' && currentSeason === 'christmas') playChristmasVoice(c, c.currentTime + 0.03 + delay + VOICE_AFTER_GOAL, volume);
  } catch {
    /* sem áudio (aba sem permissão de som, navegador antigo): segue em silêncio */
  }
}

/* ── "Ho ho ho" do Papai Noel (PO, 14/12/2026: versão A) ──
   Uma voz não sai sintetizada: é um arquivo pequeno que o produto serve. Só toca no fim da meta batida ("goal"),
   no Natal, e só é baixado na primeira vez que toca. */

let christmasVoiceUrl: string | null = null;
const voiceBuffers = new Map<string, Promise<{ buffer: AudioBuffer; gain: number } | null>>();

/** O endereço do "ho ho ho" (ex.: /sounds/ho-ho-ho.mp3). null desliga. */
export function setChristmasVoice(url: string | null): void {
  christmasVoiceUrl = url;
}

function loadVoice(c: AudioContext, url: string): Promise<{ buffer: AudioBuffer; gain: number } | null> {
  let pending = voiceBuffers.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(String(response.status)))))
      .then((bytes) => c.decodeAudioData(bytes))
      .then((buffer) => {
        let peak = 0;
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i] ?? 0));
        return { buffer, gain: peak ? 0.3 / peak : 1 };
      })
      .catch(() => null);
    voiceBuffers.set(url, pending);
  }
  return pending;
}

/** O "ho ho ho" entra 2,5 s depois do começo do "Jingle Bells" inteiro. */
const VOICE_AFTER_GOAL = 2.5;

function playChristmasVoice(c: AudioContext, at: number, volume: number): void {
  const url = christmasVoiceUrl;
  if (!url) return;
  void loadVoice(c, url).then((voice) => {
    if (!voice) return;
    const source = c.createBufferSource();
    const gain = c.createGain();
    source.buffer = voice.buffer;
    gain.gain.value = voice.gain * volume;
    source.connect(gain).connect(c.destination);
    source.start(Math.max(c.currentTime, at));
  });
}

/**
 * Passagem do trenó (easter egg do Natal, PO 14/12/2026): os sinos do trenó com brilho mágico durante a travessia
 * (`seconds`), indo da direita para a esquerda junto com o trenó, e o "ho ho ho" no meio. Com `url` toca a gravação
 * escolhida pelo PO (versão 1, ElevenLabs); sem ela, os guizos sintetizados. Não confere a preferência "Sons": quem
 * chama confere.
 */
export function playSleighPass({ volume = 1, seconds = 5.6, url }: { volume?: number; seconds?: number; url?: string | null } = {}): void {
  try {
    const c = liveContext();
    if (!c) return;
    const t = c.currentTime + 0.05;
    const pan = c.createStereoPanner();
    pan.pan.setValueAtTime(0.7, t);
    pan.pan.linearRampToValueAtTime(-0.7, t + seconds);
    pan.connect(c.destination);
    if (url) {
      void loadVoice(c, url).then((bells) => {
        if (!bells) return;
        const source = c.createBufferSource();
        const gain = c.createGain();
        source.buffer = bells.buffer;
        gain.gain.value = bells.gain * volume;
        source.connect(gain).connect(pan);
        source.start(Math.max(c.currentTime, t));
      });
    } else {
      const out = c.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(volume, t + 0.7);
      out.gain.setValueAtTime(volume, t + seconds - 1.4);
      out.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      out.connect(pan);
      sleighRide(c, out, t, Math.round(seconds / 0.16), 0.2);
    }
    playChristmasVoice(c, t + seconds * 0.36, volume);
  } catch {
    /* sem áudio: o trenó passa em silêncio */
  }
}

/** Toque de ligação: a buzina a cada 1,6 s até chamar a função devolvida. */
export function startRingtone({ volume = 1, every = 1.6 }: { volume?: number; every?: number } = {}): () => void {
  if (typeof window === 'undefined') return () => undefined;
  playSound('call', { volume });
  const timer = window.setInterval(() => playSound('call', { volume }), every * 1000);
  return () => window.clearInterval(timer);
}
