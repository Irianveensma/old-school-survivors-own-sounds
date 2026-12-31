// Sound maths of the recorder: no page, no buttons. FX.render(raw, rate, settings) gives the finished sound.
(() => {
const FX = window.FX = {};
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- settings: [id, label, min, max, step, start value, unit]
FX.KNOBS = [
  ["Voice", [
    ["pitch", "Pitch", -24, 24, 1, 0, "st"], ["speed", "Speed", 40, 250, 5, 100, "%"],
    ["thick", "Deep double", 0, 100, 5, 0, "%"], ["crowd", "Crowd", 0, 100, 5, 0, "%"]]],
  ["Tone", [
    ["bass", "Bass", -18, 18, 1, 0, "dB"], ["treble", "Treble", -18, 18, 1, 0, "dB"],
    ["muffle", "Muffle", 0, 100, 5, 0, "%"], ["punch", "Punch", 0, 100, 5, 0, "%"]]],
  ["Dirt", [
    ["drive", "Distortion", 0, 100, 5, 0, "%"], ["crush", "Old game chip", 0, 100, 5, 0, "%"],
    ["robot", "Robot", 0, 100, 5, 0, "%"], ["wobble", "Wobble", 0, 100, 5, 0, "%"]]],
  ["Space", [
    ["echo", "Echo", 0, 100, 5, 0, "%"], ["gap", "Echo gap", 40, 500, 10, 160, "ms"],
    ["room", "Reverb", 0, 100, 5, 0, "%"], ["size", "Room size", 5, 100, 5, 35, "%"]]],
  ["Extra layer", [
    ["amount", "Loudness", 0, 150, 5, 80, "%"], ["tune", "Layer pitch", -24, 24, 1, 0, "st"],
    ["length", "Layer length", 20, 300, 10, 100, "%"]]],
  ["Edges", [["fadein", "Fade in", 0, 100, 5, 0, "%"], ["fadeout", "Fade out", 0, 100, 5, 0, "%"]]],
];
FX.LAYERS = [["none", "No layer"], ["whoosh", "Whoosh"], ["slash", "Blade"], ["boom", "Boom"], ["fire", "Fire"], ["ice", "Breaking ice"], ["zap", "Lightning"], ["sparkle", "Magic sparkle"], ["clang", "Metal clang"], ["growl", "Growl"]];
const D = { a: 0, b: 1, rev: false, layer: "none", vol: 100 };
for (const [, L] of FX.KNOBS) for (const k of L) D[k[0]] = k[5];
FX.defaults = () => ({ ...D });
// only known settings, in range: also for files that come from outside
FX.tidy = q => {
  const p = FX.defaults(); if (!q || typeof q !== "object") return p;
  const num = (k, lo, hi) => { if (Number.isFinite(q[k])) p[k] = clamp(q[k], lo, hi); };
  for (const [, L] of FX.KNOBS) for (const k of L) num(k[0], k[2], k[3]);
  num("a", 0, 1); num("b", 0, 1); num("vol", 0, 200); if (p.b <= p.a) { p.a = 0; p.b = 1; }
  p.rev = q.rev === true; if (FX.LAYERS.some(l => l[0] === q.layer)) p.layer = q.layer; return p;
};
FX.PRESETS = [
  ["clean", "Clean", {}],
  ["fireball", "Fireball", { layer: "fire", amount: 90, pitch: -5, bass: 6, drive: 25, room: 20, size: 30, punch: 40 }],
  ["ice", "Ice", { layer: "ice", amount: 80, pitch: 7, treble: 8, bass: -8, room: 35, size: 45 }],
  ["thunder", "Thunder", { layer: "zap", amount: 85, pitch: -9, bass: 12, thick: 60, drive: 30, room: 45, size: 80, punch: 60 }],
  ["heavy", "Heavy hit", { layer: "boom", amount: 110, pitch: -7, speed: 120, bass: 8, punch: 80, fadeout: 25 }],
  ["shield", "Shield", { layer: "clang", amount: 95, pitch: -2, treble: 5, punch: 60, room: 20, size: 25 }],
  ["slash", "Blade", { layer: "slash", amount: 100, pitch: 5, speed: 140, bass: -6, treble: 5, punch: 30 }],
  ["whoosh", "Whoosh", { layer: "whoosh", amount: 110, speed: 130, muffle: 25, fadein: 35, fadeout: 45 }],
  ["portal", "Portal", { layer: "sparkle", amount: 60, rev: true, wobble: 45, echo: 45, gap: 120, room: 55, size: 80 }],
  ["holy", "Holy", { layer: "sparkle", amount: 80, pitch: 4, crowd: 50, treble: 5, room: 55, size: 75 }],
  ["ghost", "Ghost", { pitch: 3, wobble: 60, muffle: 30, rev: true, echo: 35, gap: 220, room: 75, size: 90, fadein: 25 }],
  ["giant", "Giant", { pitch: -10, speed: 80, thick: 70, bass: 9, room: 20, size: 40, punch: 40 }],
  ["demon", "Demon", { layer: "growl", amount: 60, pitch: -12, thick: 90, crowd: 35, drive: 35, bass: 6, room: 40, size: 65 }],
  ["goblin", "Goblin", { pitch: 9, speed: 120, treble: 4, bass: -6, drive: 10 }],
  ["robot", "Robot", { robot: 75, crush: 25, treble: 3, punch: 40 }],
  ["retro", "Old RuneScape", { crush: 60, muffle: 20, punch: 50, speed: 110 }],
];
FX.surprise = p => {
  const r = (a, b, s = 5) => Math.round((a + Math.random() * (b - a)) / s) * s, some = f => Math.random() < f;
  const q = { ...FX.defaults(), a: p.a, b: p.b, vol: p.vol };
  q.pitch = r(-14, 12, 1); q.speed = r(70, 170); q.rev = some(.2); q.bass = r(-6, 12, 1); q.treble = r(-6, 8, 1); q.punch = r(0, 70);
  q.layer = FX.LAYERS[1 + Math.floor(Math.random() * (FX.LAYERS.length - 1))][0]; q.amount = r(40, 110); q.tune = r(-8, 8, 1);
  for (const [k, f, hi] of [["thick", .4, 90], ["crowd", .3, 80], ["drive", .4, 55], ["crush", .25, 60], ["robot", .15, 80], ["wobble", .3, 70], ["echo", .35, 55], ["room", .6, 70]]) if (some(f)) q[k] = r(15, hi);
  q.gap = r(80, 300, 10); q.size = r(15, 90); return q;
};

// ---------- building blocks
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const peak = x => { let m = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } return m; };
const scaleTo = (x, to) => { const m = peak(x); if (m > 1e-5) { const k = to / m; for (let i = 0; i < x.length; i++) x[i] *= k; } return x; };
FX.peak = peak;
function resample(x, r) { // r > 1: shorter and higher
  if (Math.abs(r - 1) < 1e-4) return x;
  if (r > 1) { const y = new Float32Array(x.length), k = 1 - Math.exp(-Math.PI * .9 / r); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - a) * k; b += (a - b) * k; y[i] = b; } x = y; }
  const n = Math.max(1, Math.floor(x.length / r)), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i * r, j = t | 0, f = t - j; o[i] = x[j] * (1 - f) + (x[j + 1] ?? 0) * f; } return o;
}
function stretch(x, k, sr) { // longer or shorter at the same pitch: overlapping pieces, each moved to where it fits best
  if (Math.abs(k - 1) < .01) return x;
  const N = Math.round(sr * .04) & ~1, H = N / 2; if (x.length < N * 1.5) return resample(x, 1 / k);
  const S = Math.round(sr * .011), n = Math.max(1, Math.round(x.length * k)), o = new Float32Array(n + N), at = i => i >= 0 && i < x.length ? x[i] : 0;
  let prev = 0;
  for (let p = 0, f = true; p < n; p += H, f = false) {
    const c = Math.round(p / k); let best = c;
    if (!f) { let bs = -Infinity; for (let d = -S; d <= S; d += 4) { let s = 0, e = 1e-6; for (let i = 0; i < H; i += 6) { const v = at(c + d + i); s += v * at(prev + H + i); e += v * v; } s /= Math.sqrt(e); if (s > bs) { bs = s; best = c + d; } } }
    for (let i = 0; i < N; i++) o[p + i < o.length ? p + i : o.length - 1] += at(best + i) * (f && i < H ? 1 : .5 - .5 * Math.cos(TAU * i / N));
    prev = best;
  }
  return o.subarray(0, n);
}
const shift = (x, st, sr, speed = 1) => { const r = 2 ** (st / 12); return stretch(resample(x, r), r / speed, sr); };
const mix = (a, b, g, off = 0) => { if (b.length + off > a.length) { const c = new Float32Array(b.length + off); c.set(a); a = c; } for (let i = 0; i < b.length; i++) a[i + off] += b[i] * g; return a; };

// ---------- extra layers, made from nothing. d: seconds, m: pitch
const GEN = {
  whoosh(o, sr, m, R) { let l = 0, b = 0; const n = o.length; for (let i = 0; i < n; i++) { const u = i / n, e = Math.sin(Math.PI * u ** .8) ** 2, f = 2 * Math.sin(Math.PI * Math.min(.16, (300 + 1900 * e) * m / sr)); l += f * b; const h = R() * 2 - 1 - l - .5 * b; b += f * h; o[i] = b * e; } },
  slash(o, sr, m, R) { let l = 0, b = 0; const n = o.length; for (let i = 0; i < n; i++) { const u = i / n, t = i / sr, e = Math.min(1, u * 9) * (1 - u) ** 3, f = 2 * Math.sin(Math.PI * Math.min(.16, (6200 - 4200 * u) * m / sr)); l += f * b; const h = R() * 2 - 1 - l - .35 * b; b += f * h; o[i] = b * e + .22 * (1 - u) ** 5 * (Math.sin(TAU * 2790 * m * t) + Math.sin(TAU * 4130 * m * t)) * Math.min(1, u * 9); } },
  boom(o, sr, m, R) { let w = 0, l = 0; const n = o.length; for (let i = 0; i < n; i++) { const u = i / n, t = i / sr; w += TAU * (38 + 130 * Math.exp(-t * 22)) * m / sr; l += (R() * 2 - 1 - l) * .09; o[i] = Math.tanh(1.8 * Math.sin(w)) * (1 - u) ** 2.2 + l * 2.2 * Math.exp(-t * 16) + (R() * 2 - 1) * .5 * Math.exp(-t * 160); } },
  fire(o, sr, m, R) { let a = 0, b = 0, c = 0, cr = 0; const n = o.length, k = Math.min(.9, .11 * m); for (let i = 0; i < n; i++) { const u = i / n, t = i / sr; a += (R() * 2 - 1 - a) * k; b += (a - b) * k; c += (b - c) * .004; if (R() < 26 / sr) cr = .9 * R(); cr *= .9965; o[i] = ((b - c) * 4 * (.7 + .3 * Math.sin(TAU * 11 * t + 3 * Math.sin(TAU * 4 * t))) + cr * (R() * 2 - 1) * .7) * Math.min(1, u * 14) * (1 - u) ** 1.4; } },
  ice(o, sr, m, R) { const n = o.length, d = n / sr; for (let q = 0; q < 26; q++) { const s = Math.floor(R() ** 1.7 * n * .7), f = (1900 + R() * 5200) * m, g = .35 + R() * .65, k = 18 + R() * 40; if (f > sr * .45) continue; for (let i = s; i < n; i++) { const t = (i - s) / sr, e = Math.exp(-t * k); if (e < .001) break; o[i] += Math.sin(TAU * f * t) * e * g * .4; } } let p = 0; for (let i = 0; i < n; i++) { const w = R() * 2 - 1; o[i] = (o[i] + (w - p) * .55 * Math.exp(-i / sr * 30)) * Math.min(1, (1 - i / n) * 6); p = w; } },
  zap(o, sr, m, R) { let w = 0, j = 0, l = 0; const n = o.length; for (let i = 0; i < n; i++) { const u = i / n; if (i % 90 === 0) j = R(); w += (90 + 700 * j * (1 - u)) * m / sr; const s = 2 * (w % 1) - 1; l += ((R() * 2 - 1) - l) * .06; o[i] = (s * .5 * (j > .35 ? 1 : .15) + (R() * 2 - 1) * .5 * Math.exp(-u * 26)) * (1 - u) ** 2.4 + l * 3 * (1 - u) ** 1.5 * Math.min(1, u * 8); } },
  sparkle(o, sr, m, R) { const n = o.length, S = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27]; S.forEach((st, q) => { const s = Math.floor(n * .62 * q / S.length), f = 660 * m * 2 ** (st / 12); if (f > sr * .4) return; for (let i = s; i < n; i++) { const t = (i - s) / sr, e = Math.min(1, t * 300) * Math.exp(-t * 9); if (t > .02 && e < .002) break; o[i] += (Math.sin(TAU * f * t) + .4 * Math.sin(TAU * f * 2.01 * t)) * e * .4; } }); for (let i = 0; i < n; i++) o[i] *= Math.min(1, (1 - i / n) * 5); },
  clang(o, sr, m, R) { const n = o.length, d = n / sr, P = [[1, 1], [1.52, .7], [2.34, .8], [2.91, .5], [4.07, .55], [5.43, .35], [6.8, .25]]; for (const [r, g] of P) { const f = 410 * r * m; if (f > sr * .45) continue; const k = (3.2 + r) / d; for (let i = 0; i < n; i++) { const t = i / sr; o[i] += Math.sin(TAU * f * t) * g * Math.exp(-t * k) * .4; } } for (let i = 0; i < n; i++) o[i] = (o[i] + (R() * 2 - 1) * .8 * Math.exp(-i / sr * 190)) * Math.min(1, (1 - i / n) * 5); },
  growl(o, sr, m, R) { let w = 0, l = 0, l2 = 0, j = 0; const n = o.length; for (let i = 0; i < n; i++) { const u = i / n, t = i / sr; if (i % 400 === 0) j += (R() - .5) * .35 - j * .1; w += 62 * m * (1 + j * .3) / sr; const s = 2 * (w % 1) - 1 + (R() * 2 - 1) * .35; l += (s - l) * .1; l2 += (l - l2) * .16; o[i] = Math.tanh(l2 * 4) * (.55 + .45 * Math.sin(TAU * 27 * t + j * 4)) * Math.sin(Math.PI * Math.min(1, u * 1.02) ** .55); } },
};
FX.layer = (kind, sec, sr, st = 0) => { const o = new Float32Array(Math.max(64, Math.round(sec * sr))); GEN[kind]?.(o, sr, 2 ** (st / 12), rng(kind.length * 977 + 5)); return scaleTo(o, .9); };

// ---------- the whole chain. raw: Float32Array, or null for a sound that is only a layer
FX.render = async (raw, sr, p) => {
  let x; const has = !!raw?.length;
  if (has) {
    x = raw.slice(Math.floor(p.a * raw.length), Math.max(Math.floor(p.a * raw.length) + 32, Math.floor(p.b * raw.length)));
    let dc = 0; for (const v of x) dc += v; dc /= x.length || 1; for (let i = 0; i < x.length; i++) x[i] -= dc;
    const e = Math.min(x.length >> 1, Math.round(sr * .004)); for (let i = 0; i < e; i++) { x[i] *= i / e; x[x.length - 1 - i] *= i / e; }
    scaleTo(x, .9); if (p.rev) x.reverse();
    x = Float32Array.from(shift(x, p.pitch, sr, p.speed / 100)); const base = x;
    if (p.thick) x = mix(Float32Array.from(x), shift(base, -12, sr), p.thick / 100);
    if (p.crowd) for (const [st, d, g] of [[-1.1, .021, .6], [.8, .034, .6], [-4, .05, .4], [3.4, .043, .35]]) x = mix(x === base ? Float32Array.from(x) : x, shift(base, st, sr), g * p.crowd / 100, Math.round(d * sr));
    scaleTo(x, .8);
  } else x = new Float32Array(Math.round(sr * .7 / (p.speed / 100)));
  if (p.crush) { // fewer steps and fewer samples, like a 2004 sound card
    const c = p.crush / 100, every = 1 + c * sr / 6500, lv = 2 ** (8 - 5 * c); let h = 0, q = 0; const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) { if (++q >= every) { q -= every; h = Math.round(x[i] * lv) / lv; } y[i] = h; } x = y;
  }
  const lay = p.layer !== "none" && p.amount > 0 ? FX.layer(p.layer, clamp(Math.max(.25, x.length / sr) * p.length / 100, .12, 8), sr, p.tune + (has ? 0 : p.pitch)) : null;
  if (lay && p.rev && !has) lay.reverse();
  const body = Math.max(x.length, lay?.length ?? 0) / sr, tail = Math.max(p.echo ? p.gap / 1000 * (2 + p.echo / 14) : 0, p.room ? .3 + p.size / 100 * 2.4 : 0, .03);
  const A = new OfflineAudioContext(1, Math.ceil((body + tail) * sr), sr), src = d => { const b = A.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); const s = A.createBufferSource(); s.buffer = b; s.start(); return s; }, gain = v => { const g = A.createGain(); g.gain.value = v; return g; };
  const filt = (t, f, g = 0) => { const q = A.createBiquadFilter(); q.type = t; q.frequency.value = Math.min(f, sr * .45); q.gain.value = g; return q; };
  let n = src(x); const to = q => { n.connect(q); n = q; };
  if (p.drive) { const w = A.createWaveShaper(), c = new Float32Array(1025), k = 1 + (p.drive / 100) ** 1.6 * 34; for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k) / Math.tanh(k); w.curve = c; w.oversample = "2x"; to(w); to(gain(1 - p.drive / 300)); }
  if (p.robot) { const r = p.robot / 100, dry = gain(1 - r * .85), wet = gain(0), out = gain(1), o = A.createOscillator(), og = gain(r * 1.3); o.type = "square"; o.frequency.value = 58; o.connect(og).connect(wet.gain); o.start(); n.connect(dry).connect(out); n.connect(wet).connect(out); n = out; }
  if (p.wobble) { const d = A.createDelay(.1), o = A.createOscillator(), g = gain(p.wobble / 100 * .0045); d.delayTime.value = .006; o.frequency.value = 6.2; o.connect(g).connect(d.delayTime); o.start(); to(d); }
  const bus = gain(1); n.connect(bus); if (lay) src(lay).connect(gain(p.amount / 100 * .8)).connect(bus); n = bus;
  if (p.bass) to(filt("lowshelf", 190, p.bass)); if (p.treble) to(filt("highshelf", 3200, p.treble));
  if (p.muffle) { const f = 14000 * (420 / 14000) ** (p.muffle / 100); to(filt("lowpass", f)); to(filt("lowpass", f)); }
  if (p.punch) { const c = A.createDynamicsCompressor(), k = p.punch / 100; c.threshold.value = -10 - 26 * k; c.ratio.value = 2 + 8 * k; c.attack.value = .012; c.release.value = .09; to(c); }
  const out = gain(1); n.connect(out);
  if (p.echo) { const d = A.createDelay(1), f = gain(p.echo / 100 * .72), l = filt("lowpass", 3800); d.delayTime.value = p.gap / 1000; n.connect(gain(p.echo / 100 * .85)).connect(d); d.connect(l).connect(f).connect(d); d.connect(out); }
  if (p.room) { const s = .15 + p.size / 100 * 2.2, L = Math.ceil(s * sr), b = A.createBuffer(1, L, sr), h = b.getChannelData(0), R = rng(42); let q = 0; for (let i = 0; i < L; i++) { const u = i / L; q += (R() * 2 - 1 - q) * (.75 - .55 * u); h[i] = q * (1 - u) ** 2 * Math.exp(-3.5 * u); } const c = A.createConvolver(); c.buffer = b; n.connect(c).connect(gain(p.room / 100 * 1.2)).connect(out); }
  out.connect(A.destination);
  let y = (await A.startRendering()).getChannelData(0); const m = peak(y); if (m < 1e-5) return new Float32Array(64);
  let end = y.length; while (end > 64 && Math.abs(y[end - 1]) < m * .004) end--; y = scaleTo(y.slice(0, end), .92);
  const fi = Math.max(.002, p.fadein / 100 * y.length / sr) * sr, fo = Math.max(.008, p.fadeout / 100 * y.length / sr) * sr;
  for (let i = 0; i < y.length; i++) { const j = y.length - 1 - i; if (i < fi) y[i] *= i / fi; if (j < fo) y[i] *= (j / fo) ** 1.5; }
  return scaleTo(y, .92);
};
// where the sound starts and stops in a recording, as parts of its length
FX.autotrim = (x, sr) => {
  const w = Math.round(sr * .01), E = []; for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let j = i; j < i + w; j++) s += x[j] * x[j]; E.push(Math.sqrt(s / w)); }
  if (E.length < 4) return [0, 1]; const top = Math.max(...E), floor = [...E].sort((a, b) => a - b)[Math.floor(E.length * .15)], th = Math.max(top * .05, Math.min(floor * 2.5, top * .3));
  let a = E.findIndex(v => v > th), b = E.length - 1; while (b > a && E[b] <= th) b--; if (a < 0) return [0, 1];
  return [clamp((a * w - sr * .015) / x.length, 0, 1), clamp(((b + 1) * w + sr * .06) / x.length, 0, 1)];
};

// ---------- files
FX.wav = (x, sr) => { const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b), s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }; s(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, x.length * 2, true); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, clamp(x[i], -1, 1) * 32767, true); return b; };
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
FX.zip = files => { // [[name, Uint8Array]], stored without packing
  const E = new TextEncoder(), parts = [], dir = []; let at = 0;
  for (const [name, d] of files) { const n = E.encode(name), c = crc(d), h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 0x21, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(14, 0x21, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, at, true); parts.push(h, n, d); dir.push(e, n); at += 30 + n.length + d.length; }
  const size = dir.reduce((a, q) => a + q.byteLength, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
  return new Blob([...parts, ...dir, z], { type: "application/zip" });
};
FX.unzip = async buf => {
  const v = new DataView(buf), u = new Uint8Array(buf), T = new TextDecoder(), out = {}; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error("not a zip");
  let o = v.getUint32(e + 16, true); for (let i = v.getUint16(e + 10, true); i--;) { const how = v.getUint16(o + 10, true), len = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), at = v.getUint32(o + 42, true), name = T.decode(u.subarray(o + 46, o + 46 + nl)); o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true); const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true); let d = u.slice(s, s + len); if (how === 8) d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()); else if (how) continue; out[name] = d; }
  return out;
};
})();
