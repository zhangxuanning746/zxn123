// ===== Web Audio 合成音效 =====
const AudioSys = (() => {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.4;
      master.connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  function tone(freq, dur, { type = 'square', vol = 0.2, slide = 0, delay = 0 } = {}) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, { vol = 0.25, freq = 800, delay = 0 } = {}) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt); filt.connect(gain); gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  const SOUNDS = {
    shoot: () => tone(520, 0.12, { type: 'square', vol: 0.14, slide: -260 }),
    explode: () => { noise(0.35, { vol: 0.3, freq: 500 }); tone(120, 0.3, { type: 'sawtooth', vol: 0.18, slide: -80 }); },
    hit: () => noise(0.12, { vol: 0.18, freq: 900 }),
    pickup: () => { tone(700, 0.08, { type: 'triangle', vol: 0.2 }); tone(1050, 0.12, { type: 'triangle', vol: 0.2, delay: 0.06 }); },
    life: () => tone(500, 0.3, { type: 'triangle', vol: 0.22, slide: 400 }),
    shield: () => tone(300, 0.25, { type: 'sine', vol: 0.2, slide: 400 }),
    freeze: () => tone(900, 0.3, { type: 'sine', vol: 0.2, slide: -500 }),
    nuke: () => { noise(0.6, { vol: 0.35, freq: 300 }); tone(70, 0.6, { type: 'sawtooth', vol: 0.25, slide: -40 }); },
    gameover: () => tone(330, 0.5, { type: 'sawtooth', vol: 0.16, slide: -220 }),
    victory: () => [440, 550, 660, 880].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.2, delay: i * 0.12 })),
    alert: () => tone(880, 0.15, { type: 'square', vol: 0.14 }),
    grass: () => { noise(0.14, { vol: 0.14, freq: 1100 }); noise(0.1, { vol: 0.1, freq: 1600, delay: 0.07 }); },
    grassOut: () => { noise(0.1, { vol: 0.1, freq: 700 }); },
  };

  function play(name) { const fn = SOUNDS[name]; if (fn) { ensure(); resume(); fn(); } }
  function setEnabled(v) { enabled = v; if (!v && master) master.gain.value = 0; else if (v) { ensure(); master.gain.value = 0.4; } }
  function isEnabled() { return enabled; }

  return { play, setEnabled, isEnabled, resume, ensure };
})();