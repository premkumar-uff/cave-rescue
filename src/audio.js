(() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.12 }) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const vol = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(vol);
    vol.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const SFX = {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    step: () => tone({ freq: 110, endFreq: 70, duration: 0.05, type: "triangle", gain: 0.04 }),
    jump: () => tone({ freq: 220, endFreq: 380, duration: 0.11, type: "sine", gain: 0.09 }),
    rope: () => tone({ freq: 340, endFreq: 190, duration: 0.16, type: "triangle", gain: 0.12 }),
    drill: () => tone({ freq: 140, endFreq: 65, duration: 0.14, type: "sawtooth", gain: 0.1 }),
    medkit: () => {
      tone({ freq: 523, duration: 0.12, type: "sine", gain: 0.12 });
      setTimeout(() => tone({ freq: 659, duration: 0.14, type: "sine", gain: 0.12 }), 90);
      setTimeout(() => tone({ freq: 784, duration: 0.2, type: "sine", gain: 0.12 }), 180);
    },
    switchOn: () => tone({ freq: 280, endFreq: 520, duration: 0.12, type: "square", gain: 0.08 }),
    doorOpen: () => tone({ freq: 180, endFreq: 95, duration: 0.28, type: "sawtooth", gain: 0.08 }),
    hurt: () => tone({ freq: 190, endFreq: 75, duration: 0.22, type: "sawtooth", gain: 0.12 }),
    empty: () => tone({ freq: 160, endFreq: 120, duration: 0.1, type: "square", gain: 0.07 }),
    tick: () => tone({ freq: 880, duration: 0.05, type: "sine", gain: 0.05 }),
    win: () => {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone({ freq: f, duration: 0.22, type: "triangle", gain: 0.13 }), i * 110);
      });
    },
    lose: () => {
      [300, 250, 190, 130].forEach((f, i) => {
        setTimeout(() => tone({ freq: f, duration: 0.25, type: "sawtooth", gain: 0.1 }), i * 130);
      });
    },
  };

  window.CaveAudio = SFX;
})();
