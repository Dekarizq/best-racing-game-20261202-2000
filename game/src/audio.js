// Procedural WebAudio sounds, no audio files: an engine hum that follows the car's speed, a
// beep for each countdown light, a thud for a bump and a chime for a lap. Everything is created
// lazily on the first user gesture, so the page stays silent until the player starts.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(frequency, duration, type, volume, when) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime + (when || 0));
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (when || 0) + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + (when || 0));
    osc.stop(ctx.currentTime + (when || 0) + duration + 0.05);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    engine(speedRatio, racing) {
      if (!ctx || muted) return;
      const target = racing ? 0.045 + speedRatio * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      engineOsc.frequency.setTargetAtTime(55 + speedRatio * 190, ctx.currentTime, 0.08);
    },
    count(final) {
      if (!ensure()) return;
      blip(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.1);
    },
    bump() {
      if (!ensure()) return;
      blip(110, 0.2, 'triangle', 0.2);
    },
    lap() {
      if (!ensure()) return;
      blip(660, 0.15, 'sine', 0.12);
      blip(880, 0.25, 'sine', 0.12, 0.12);
    },
    nitro() {
      if (!ensure()) return;
      blip(220, 0.4, 'sawtooth', 0.08);
      blip(440, 0.4, 'sawtooth', 0.06, 0.1);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
  };
}
