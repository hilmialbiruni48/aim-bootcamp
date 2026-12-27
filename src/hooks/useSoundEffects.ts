import { useCallback, useRef } from 'react';

// Web Audio API synthesizer with streak pitch scaling and mobile resume support
export const useSoundEffects = (enabled: boolean) => {
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback(() => {
    if (!enabled) return null;
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }, [enabled]);

  // Call from user gesture so iOS/Safari unlocks audio before countdown finishes
  const unlockAudio = useCallback(() => {
    getCtx();
  }, [getCtx]);

  const playHitSound = useCallback(
    (streak = 1) => {
      const ctx = getCtx();
      if (!ctx) return;

      const t = ctx.currentTime;
      // Subtle Aim Lab-style crisp pop + rising harmonic with streak
      const semitones = Math.min(12, Math.floor((streak - 1) / 2));
      const pitchMult = Math.pow(2, semitones / 12);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 * pitchMult, t);
      osc.frequency.exponentialRampToValueAtTime(1040 * pitchMult, t + 0.045);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);

      // Tiny high-frequency glass snap for shatter feel
      const snap = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snap.type = 'sine';
      snap.frequency.setValueAtTime(1480 * pitchMult, t);
      snapGain.gain.setValueAtTime(0.08, t);
      snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      snap.connect(snapGain);
      snapGain.connect(ctx.destination);
      snap.start(t);
      snap.stop(t + 0.055);
    },
    [getCtx]
  );

  const playMissSound = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.085);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }, [getCtx]);

  const playCountdownTick = useCallback(
    (final = false) => {
      const ctx = getCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(final ? 880 : 440, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (final ? 0.22 : 0.1));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (final ? 0.24 : 0.11));
    },
    [getCtx]
  );

  const playEndSound = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.06);
      gain.gain.setValueAtTime(0.12, t + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + i * 0.06);
      osc.stop(t + i * 0.06 + 0.6);
    });
  }, [getCtx]);

  return {
    unlockAudio,
    playHitSound,
    playMissSound,
    playCountdownTick,
    playEndSound,
  };
};
