// Procedural WebAudio: every sound is synthesized, no audio files.
// One job: gobbles, jumps, pickups, stomps, sizzles and jingles.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(gain || 0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, gain, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain || 0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(now);
  }

  // The turkey's signature gobble: three quick pitch wobbles.
  function gobble() {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    for (let i = 0; i < 3; i += 1) {
      setTimeout(() => tone(320 - i * 40, 0.09, 'square', 0.08, 180 - i * 20), i * 110);
    }
  }

  const api = {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.1, 620);
    },
    dash() {
      noise(0.18, 0.12, 2400);
    },
    pickup() {
      tone(660, 0.09, 'triangle', 0.12);
      setTimeout(() => tone(990, 0.12, 'triangle', 0.12), 70);
    },
    hurt() {
      tone(220, 0.25, 'sawtooth', 0.14, 90);
      noise(0.15, 0.1, 800);
    },
    stomp() {
      tone(90, 0.08, 'sine', 0.1, 55);
    },
    sizzle() {
      noise(0.5, 0.05, 3200);
    },
    spotted() {
      tone(180, 0.12, 'square', 0.1, 340);
      setTimeout(() => tone(340, 0.1, 'square', 0.08, 520), 110);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.13), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sawtooth', 0.09), i * 160));
    },
    click() {
      tone(520, 0.05, 'triangle', 0.08);
    },
    gobble,
    startMusic() {
      if (musicTimer || muted) return;
      // A jaunty little banjo-ish loop: C major pentatonic, bouncy eighths.
      const notes = [262, 294, 330, 392, 440, 392, 330, 294];
      musicTimer = setInterval(() => {
        if (muted) return;
        const f = notes[musicStep % notes.length];
        tone(f, 0.14, 'triangle', 0.045);
        if (musicStep % 4 === 0) tone(f / 2, 0.2, 'sine', 0.05);
        musicStep += 1;
      }, 210);
    },
    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
  return api;
}
