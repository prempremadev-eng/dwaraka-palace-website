/* every sound is made here by the computer: no recordings. It starts with the first touch (browsers do not allow it earlier). */
export function sound() {
  let A = null, out, want = true, noise, car, bike, sea, ground, far = 0, side = 1, beep = 0; try { want = localStorage.getItem('sattham') !== 'off'; } catch {}
  const buf = (sec, f) => { const n = Math.round(A.sampleRate * sec), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); f(d, n, A.sampleRate); return b; };
  // an engine is a row of small bangs; the loop is played faster when the vehicle is faster
  const bangs = (n, gap, tone, fall, hiss) => buf(n * gap, (d, N, sr) => { for (let k = 0; k < n; k++) { const s = Math.round(k * gap * sr), a = .82 + .18 * Math.sin(k * 2.4), w = tone * (1 + .05 * Math.sin(k * 1.7)); let lp = 0; for (let i = 0; i < fall * 6 * sr; i++) { const t = i / sr, e = Math.exp(-t / fall) * Math.min(1, t / .002); lp += ((Math.random() * 2 - 1) - lp) * .12; d[(s + i) % N] += a * e * (Math.sin(6.283 * w * t) * .7 + Math.sin(6.283 * w * 2.02 * t) * .45 + Math.sin(6.283 * w * 4.1 * t) * .32 + Math.sin(6.283 * w * 6.9 * t) * .16 + lp * hiss); } } });
  const loop = (b, cut) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); return { s, f, g }; };
  const hit = (type, freq, q, vol, len, when = 0) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime + when; s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2.4, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5, len + .05); };
  const note = (type, freq, vol, len, when = 0, cut = 2600) => { const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime + when; o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.setValueAtTime(vol, t + len - .05); g.gain.linearRampToValueAtTime(0, t + len); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + .02); return o; };
  function start() {
    if (A || !want) return; const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K(); out = A.createGain(); out.gain.value = .9; const c = A.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 6; out.connect(c).connect(A.destination); api.tap = c; api.ctx = A;
    noise = buf(2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }); car = loop(bangs(16, .034, 92, .013, .8), 900); bike = loop(bangs(6, .105, 98, .024, 1.3), 1700);
    sea = loop(buf(8, (d, N) => { let l = 0; for (let i = 0; i < N; i++) { l += ((Math.random() * 2 - 1) - l) * .09; const p = i / N; d[i] = l * (.35 + .65 * Math.pow(.5 - .5 * Math.cos(6.283 * p * 2), 2)) * 1.5; } for (let i = 0; i < 2000; i++) d[i] *= i / 2000, d[N - 1 - i] *= i / 2000; }), 1100); if (A.state === 'suspended') A.resume();
  }
  const horn = k => {
    if (!A) return; if (k === 'horse') {              // a neigh: a shaking note that jumps up and falls
      const o = A.createOscillator(), v = A.createOscillator(), vg = A.createGain(), f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(1180, t + .18); o.frequency.linearRampToValueAtTime(980, t + .6); o.frequency.exponentialRampToValueAtTime(330, t + 1.35); v.frequency.value = 13; vg.gain.setValueAtTime(20, t); vg.gain.linearRampToValueAtTime(120, t + .6); v.connect(vg).connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .08); g.gain.setValueAtTime(.3, t + .7); g.gain.linearRampToValueAtTime(0, t + 1.4); o.connect(f).connect(g).connect(out); for (const x of [o, v]) { x.start(t); x.stop(t + 1.45); } hit('bandpass', 700, 1, .25, .4, 1.4); return;
    }
    const L = k === 'car' ? [[0, .22], [.3, .5]] : [[0, .14], [.2, .3]]; for (const [w, l] of L) for (const q of k === 'car' ? [392, 494] : [520, 655]) note('sawtooth', q, .14, l, w);
  };
  const to = (p, v, s = .08) => p.setTargetAtTime(v, A.currentTime, s);
  const api = {
    get on() { return want; }, start, horn,
    toggle() { want = !want; try { localStorage.setItem('sattham', want ? 'on' : 'off'); } catch {} if (want) { start(); A && A.resume(); } else if (A) A.suspend(); return want; },
    door() { if (A) { hit('lowpass', 220, 1, .9, .16); hit('bandpass', 900, 2, .2, .07); } },
    sleep(b) { if (A) b ? A.suspend() : want && A.resume(); }, close() { if (A) { A.close(); A = null; } },
    // k: what he rides, v: speed in feet per second, where: hall, stone or soft
    tick(dt, k, v, where, y, back) {
      if (!A || A.state !== 'running') return; const a = Math.abs(v); ground = where; const hush = where === 'hall' ? .35 : 1;
      to(car.g.gain, k === 'car' ? .34 + a * .014 : 0, .15); to(car.s.playbackRate, .62 + a * .062, .25); to(car.f.frequency, 800 + a * 60); to(bike.g.gain, k === 'bike' ? .42 + a * .012 : 0, .12); to(bike.s.playbackRate, .85 + a * .1, .22); to(sea.g.gain, hush * Math.min(.8, .07 + .85 * Math.exp(-Math.max(0, 215 - y) / 75)), .4);
      if (back && k === 'car') { beep -= dt; if (beep <= 0) { beep = .75; note('sine', 1050, .1, .32, 0, 5000); } } else beep = 0;
      if (a < .4) { far = 0; return; } far += a * dt; const gap = k === 'horse' ? 4.1 : 2.57; if (k === 'car' || k === 'bike' || far < gap) return; far %= gap; side = -side;
      if (k === 'horse') { for (const w of [0, .045]) if (where === 'soft') hit('lowpass', 260, 1, .7, .1, w); else { hit('bandpass', (side > 0 ? 1150 : 860) - w * 2600, 7, 1.5, .075, w); hit('lowpass', 200, 1, .35, .07, w); } return; }
      if (where === 'hall') { hit('bandpass', side > 0 ? 1500 : 1320, 2.2, .3, .055); hit('lowpass', 170, 1, .5, .09); } else if (where === 'soft') { hit('lowpass', 620, .6, .28, .17); } else { hit('bandpass', side > 0 ? 760 : 660, 1.1, .34, .075); hit('lowpass', 160, 1, .5, .08); }
    }
  }; return api;
}
