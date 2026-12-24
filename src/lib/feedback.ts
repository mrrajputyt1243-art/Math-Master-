let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type ToneKind = 'digit' | 'op' | 'equal' | 'clear' | 'error';

export function triggerFeedback(kind: ToneKind, soundOn: boolean, hapticOn: boolean): void {
  if (hapticOn && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      if (kind === 'equal') navigator.vibrate(18);
      else if (kind === 'error') navigator.vibrate([25, 40, 25]);
      else navigator.vibrate(8);
    } catch {
      // Ignore unsupported vibrate
    }
  }

  if (!soundOn) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    const freqMap: Record<ToneKind, number> = {
      digit: 520,
      op: 660,
      equal: 820,
      clear: 340,
      error: 210,
    };

    osc.type = kind === 'error' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(freqMap[kind], now);
    if (kind === 'equal') {
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.055);
    }

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'error' ? 0.14 : 0.05));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (kind === 'error' ? 0.15 : 0.06));
  } catch {
    // Ignore audio errors
  }
}
