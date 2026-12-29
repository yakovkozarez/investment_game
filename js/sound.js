// Звук без файлов: шум моря и короткие сигналы собираются прямо в браузере.
const Sound = (() => {
  const KEY = 'kapital-sound'; let on = true, ctx = null, sea = null;
  try { on = localStorage.getItem(KEY) !== '0'; } catch {}
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); sea = ctx.createGain(); sea.gain.value = 0; sea.connect(ctx.destination);
    // Мягкий «коричневый» шум, зацикленный на 12 секунд
    const n = ctx.sampleRate * 12, buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let v = 0; for (let i = 0; i < n; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.2; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000); }
    // Три волны с разным периодом: накатывают вразнобой и не звучат как петля
    [[.09, 420, .5], [.063, 900, .3], [.041, 260, .45]].forEach(([hz, cut, vol], k) => {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(), sweep = ctx.createGain();
      src.buffer = buf; src.loop = true; src.loopEnd = 12 - 4000 / ctx.sampleRate; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = vol * .55; lfo.frequency.value = hz; depth.gain.value = vol * .45; sweep.gain.value = cut * .6;
      lfo.connect(depth).connect(g.gain); lfo.connect(sweep).connect(f.frequency); src.connect(f).connect(g).connect(sea); src.start(0, k * 3); lfo.start();
    });
  }
  function apply() { if (!ctx) return; const live = on && !document.hidden; if (live) ctx.resume(); sea.gain.setTargetAtTime(live ? .5 : 0, ctx.currentTime, .4); if (!live) setTimeout(() => (!on || document.hidden) && ctx.suspend(), 1500); }
  // Браузер разрешает звук только после первого касания
  function wake() { if (!on) return; try { if (!ctx) build(); apply(); } catch { ctx = null; } }
  function note(hz, at, len, vol) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'sine'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); }
  const SET = { tap: [[660, 0, .07, .05]], buy: [[523, 0, .12, .07], [784, .07, .2, .07]], money: [[784, 0, .12, .06], [988, .08, .14, .06], [1319, .16, .3, .06]], no: [[220, 0, .18, .07]] };
  function play(k) { if (on && ctx && ctx.state === 'running') SET[k].forEach(n => note(...n)); }
  function toggle() { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} if (on) wake(); apply(); }
  document.addEventListener('visibilitychange', apply);
  return { wake, play, toggle, get on() { return on; } };
})();
