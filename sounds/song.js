// The music maker without its page: what a song is, the instruments, and SONG.render(song) for the finished loop.
// A song: bpm, swing, root, scale, parts (8 bars of 16 steps), order (which part when), tracks (sound, loudness, off), takes (recordings on top).
// A part: d = 6 drum rows of 16 steps; b, m, c = notes [row, first step, length] for bass, melody and chords. Rows are steps of the scale, 0 is the lowest.
(() => {
const S = window.SONG = {}, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
S.STEPS = 16; S.PARTS = "ABCDEFGH"; S.MAXBARS = 32;
S.SCALES = { minor: ["Sad (minor)", [0, 2, 3, 5, 7, 8, 10]], major: ["Happy (major)", [0, 2, 4, 5, 7, 9, 11]], dorian: ["Medieval (dorian)", [0, 2, 3, 5, 7, 9, 10]], harmonic: ["Evil (harmonic minor)", [0, 2, 3, 5, 7, 8, 11]], desert: ["Desert (phrygian)", [0, 1, 4, 5, 7, 8, 10]] };
S.NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
S.DRUMS = ["Kick", "Snare", "Hat", "Tambourine", "Clap", "Tom"];
S.TRACKS = {
  d: { n: "Drums", rows: 6, inst: { tavern: "Tavern", battle: "Battle", chip: "Old game" } },
  b: { n: "Bass", rows: 8, base: 36, inst: { deep: "Deep", pluck: "Plucked", buzz: "Buzz" } },
  c: { n: "Chords", rows: 7, base: 48, inst: { strings: "Strings", harp: "Harp", organ: "Organ", choir: "Choir" } },
  m: { n: "Melody", rows: 12, base: 60, inst: { flute: "Flute", lute: "Lute", bell: "Bells", horn: "Horn", organ: "Organ", choir: "Choir", chip: "Old game" } },
};
S.EFFECTS = { clean: ["No effect", {}], hall: ["Church hall", { room: 55, size: 75 }], echo: ["Echo", { echo: 50, gap: 300, room: 15 }], crowd: ["Tavern choir", { crowd: 100, room: 25, size: 35 }], giant: ["Giant", { pitch: -8, thick: 50, bass: 6, room: 20 }], goblin: ["Goblin", { pitch: 8 }], robot: ["Robot", { robot: 75, crush: 20 }], radio: ["Old game", { crush: 55, muffle: 15 }] };
const part = () => ({ d: Array.from({ length: 6 }, () => Array(16).fill(0)), b: [], m: [], c: [] });
S.part = part;
S.empty = () => ({ v: 1, name: "New song", bpm: 110, swing: 0, root: 9, scale: "dorian", hall: 25, parts: Array.from({ length: 8 }, part), order: [0], tracks: { d: { inst: "tavern", vol: 80, off: false }, b: { inst: "pluck", vol: 80, off: false }, c: { inst: "strings", vol: 55, off: false }, m: { inst: "lute", vol: 80, off: false } }, takes: [] });
S.filled = p => p.d.some(r => r.some(v => v)) || p.b.length + p.m.length + p.c.length > 0;
// only what a song can hold: also for files that come from outside
S.tidy = q => {
  const s = S.empty(); if (!q || typeof q !== "object") return s; const num = (v, lo, hi, d) => Number.isFinite(v) ? clamp(v, lo, hi) : d, int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
  s.name = String(q.name ?? s.name).slice(0, 40); s.bpm = int(q.bpm, 50, 200, 110); s.swing = num(q.swing, 0, 60, 0); s.root = int(q.root, 0, 11, 9); s.hall = num(q.hall, 0, 100, 25); if (Object.hasOwn(S.SCALES, q.scale)) s.scale = q.scale;
  for (const k in S.TRACKS) { const t = q.tracks?.[k]; if (t) { if (Object.hasOwn(S.TRACKS[k].inst, t.inst)) s.tracks[k].inst = t.inst; s.tracks[k].vol = num(t.vol, 0, 150, 80); s.tracks[k].off = t.off === true; } }
  if (Array.isArray(q.parts)) q.parts.slice(0, 8).forEach((p, i) => { const o = s.parts[i]; o.d.forEach((r, y) => r.forEach((_, x) => { r[x] = p?.d?.[y]?.[x] ? 1 : 0; })); for (const k of "bmc") if (Array.isArray(p?.[k])) o[k] = p[k].slice(0, 200).filter(n => Array.isArray(n) && n.every(Number.isInteger) && n[0] >= 0 && n[0] < S.TRACKS[k].rows && n[1] >= 0 && n[1] < 16 && n[2] > 0).map(n => [n[0], n[1], Math.min(n[2], 16 - n[1])]); });
  if (Array.isArray(q.order)) { const o = q.order.filter(v => Number.isInteger(v) && v >= 0 && v < 8).slice(0, S.MAXBARS); if (o.length) s.order = o; } return s;
};
S.step = s => 60 / s.bpm / 4; S.bar = s => S.step(s) * 16; S.length = s => S.bar(s) * s.order.length;
S.midi = (s, k, row) => { const L = S.SCALES[s.scale][1]; return S.TRACKS[k].base + s.root - (s.root > 7 ? 12 : 0) + 12 * Math.floor(row / 7) + L[row % 7]; };
S.label = (s, k, row) => k === "d" ? S.DRUMS[row] : S.NOTES[S.midi(s, k, row) % 12];
const hz = m => 440 * 2 ** ((m - 69) / 12);

// ---------- sounds made once and kept
const kept = new Map(), keep = (k, f) => { let b = kept.get(k); if (!b) kept.set(k, b = f()); return b; };
const buffer = (x, sr) => { const b = new AudioBuffer({ length: x.length, numberOfChannels: 1, sampleRate: sr }); b.copyToChannel(x, 0); return b; };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const top = (x, g) => { let m = 1e-6; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= g / m; return x; };
const pluck = (m, soft, sr) => keep(`p${m},${soft},${sr}`, () => { // a string: a burst of noise that goes round and loses its edge
  const f = hz(m), N = sr / f - .5, n = Math.floor(N), fr = N - n, len = Math.round(sr * clamp(2.6 - (m - 40) * .02, 1, 2.6)), x = new Float32Array(len), R = rng(m * 31 + 7), D = new Float32Array(n + 2), loss = .5 ** (1 / (f * clamp(1.1 - (m - 40) * .012, .3, 1.1))); let l = 0;
  for (let i = 0; i < D.length; i++) { l += (R() * 2 - 1 - l) * soft; D[i] = l; } let p = 0, last = 0; const L = D.length; for (let i = 0; i < len; i++) { const a = D[(p + L - n) % L], b = D[(p + L - n - 1) % L], v = a * (1 - fr) + b * fr; x[i] = i < n ? D[i] : v; D[p] = (i < n ? D[i % L] : (v + last) * .5 * loss); last = v; p = (p + 1) % L; }
  for (let i = 0; i < 600; i++) x[len - 1 - i] *= i / 600; return buffer(top(x, .9), sr); });
const drum = (kit, row, sr) => keep(`d${kit},${row},${sr}`, () => {
  const big = kit === "battle", chip = kit === "chip", R = rng(row * 97 + 3), dur = [big ? .75 : .38, big ? .42 : .24, .07, .22, .24, big ? .8 : .4][row], x = new Float32Array(Math.round(dur * sr)); let w = 0, l = 0, h = 0;
  for (let i = 0; i < x.length; i++) { const t = i / sr, u = i / x.length, n = R() * 2 - 1; l += (n - l) * .18; h = n - l; let v = 0;
    if (row === 0) { w += TAU * ((big ? 42 : 48) + 110 * Math.exp(-t * 32)) / sr; v = Math.tanh(1.6 * Math.sin(w)) * (1 - u) ** 2 + l * Math.exp(-t * 90) * 1.3; }
    if (row === 1) { w += TAU * (big ? 150 : 190) / sr; v = Math.sin(w) * .5 * Math.exp(-t * 22) + (big ? l * 1.6 + h * .4 : h * .75 + l * .5) * Math.exp(-t * (big ? 11 : 19)); }
    if (row === 2) v = h * Math.exp(-t * 75);
    if (row === 3) v = (h * .5 + (Math.sin(TAU * 6700 * t) + Math.sin(TAU * 8230 * t) + Math.sin(TAU * 9410 * t)) * .22) * (Math.exp(-t * 26) + .5 * Math.exp(-Math.abs(t - .045) * 90));
    if (row === 4) v = (l * .8 + h * .5) * (t < .03 ? (t * 100 % 1 < .5 ? 1 : .25) : Math.exp(-(t - .03) * 24));
    if (row === 5) { w += TAU * ((big ? 70 : 105) + 60 * Math.exp(-t * 18)) / sr; v = Math.sin(w) * (1 - u) ** 2.2 + l * .5 * Math.exp(-t * 60); }
    x[i] = v * Math.min(1, (1 - u) * 20); }
  if (chip) { let q = 0; for (let i = 0; i < x.length; i++) { if (i % Math.round(sr / 9000) === 0) q = Math.round(x[i] * 7) / 7; x[i] = q; } } return buffer(top(x, [.95, .75, .38, .4, .6, .85][row]), sr); });
const hall = sr => keep("h" + sr, () => { const n = Math.round(sr * 1.9), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), R = rng(11 + c); let q = 0; for (let i = 0; i < n; i++) { const u = i / n; q += (R() * 2 - 1 - q) * (.7 - .5 * u); d[i] = q * Math.exp(-5.2 * u) * (1 - u) * .34; } } return b; });

// ---------- instruments: overtones [times the pitch, wave, loudness], attack, loudness while held, release, low-pass, vibrato
const VOICE = {
  flute: { p: [[1, "sine", 1], [2, "sine", .3], [3, "sine", .08]], a: .045, s: .85, r: .12, vib: 5, g: .34 },
  horn: { p: [[1, "sawtooth", .7], [1.004, "sawtooth", .5]], a: .05, s: .8, r: .12, lp: 5, g: .3 },
  organ: { p: [[1, "sine", 1], [2, "sine", .6], [3, "sine", .35], [4, "sine", .3], [8, "sine", .12]], a: .012, s: 1, r: .07, g: .2 },
  strings: { p: [[.996, "sawtooth", .6], [1, "sawtooth", .6], [1.005, "sawtooth", .6]], a: .12, s: .9, r: .3, lp: 4, g: .17 },
  choir: { p: [[.995, "sawtooth", .6], [1.004, "sawtooth", .6], [2.003, "sine", .3]], a: .14, s: .9, r: .32, lp: 2.6, vib: 4.6, g: .27 },
  chip: { p: [[1, "square", 1]], a: .003, s: .55, r: .03, g: .15 },
  deep: { p: [[1, "sine", 1], [2, "triangle", .35], [3, "sine", .1]], a: .01, s: .8, r: .09, g: .55 },
  buzz: { p: [[1, "sawtooth", .8], [1.006, "square", .3]], a: .006, s: .7, r: .07, lp: 7, g: .34 },
};
function voice(A, out, inst, m, t, dur, v) {
  const sr = A.sampleRate, g = A.createGain(); g.connect(out);
  if (inst === "lute" || inst === "harp" || inst === "pluck") { const s = A.createBufferSource(); s.buffer = pluck(m, inst === "lute" ? .75 : inst === "harp" ? .4 : .3, sr); const e = t + Math.max(dur, .12) + (inst === "harp" ? .9 : .22); g.gain.setValueAtTime(v * (inst === "pluck" ? .75 : .55), t); g.gain.setTargetAtTime(0, e - .12, .05); s.connect(g); s.start(t); s.stop(e + .2); return; }
  if (inst === "bell") { for (const [r, l, k] of [[1, 1, 1.1], [2.76, .4, .55], [5.4, .2, .25]]) { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = Math.min(hz(m) * r, sr * .45); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(l, t + .003); q.gain.exponentialRampToValueAtTime(.001, t + k * 1.5); o.connect(q).connect(g); o.start(t); o.stop(t + k * 1.5); } g.gain.value = v * .27; return; }
  const q = VOICE[inst], f = hz(m), e = t + Math.max(dur - .01, .04), end = e + q.r * 3; let to = g;
  if (q.lp) { const l = A.createBiquadFilter(); l.type = "lowpass"; l.Q.value = .8; const c = Math.min(f * q.lp, 9000); l.frequency.setValueAtTime(c * 1.6, t); l.frequency.setTargetAtTime(c, t, .12); l.connect(g); to = l; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * q.g, t + Math.min(q.a, dur * .6)); g.gain.setTargetAtTime(v * q.g * q.s, t + Math.min(q.a, dur * .6), .12); g.gain.setTargetAtTime(0, e, q.r * .5);
  let vb = null; if (q.vib) { const o = A.createOscillator(); vb = A.createGain(); o.frequency.value = q.vib; vb.gain.setValueAtTime(0, t); vb.gain.linearRampToValueAtTime(f * .006, t + .35); o.connect(vb); o.start(t); o.stop(end); }
  for (const [r, w, l] of q.p) { const o = A.createOscillator(); o.type = w; o.frequency.value = f * r; vb?.connect(o.frequency); if (l === 1) o.connect(to); else { const x = A.createGain(); x.gain.value = l; o.connect(x).connect(to); } o.start(t); o.stop(end); }
}

// ---------- the mixing desk, for playing live and for the finished file
S.desk = (A, s, dest = A.destination) => {
  const out = A.createGain(), c = A.createDynamicsCompressor(), wet = A.createConvolver(), D = { out, tr: {}, set(s) { for (const k in D.tr) { D.tr[k].g.gain.value = s.tracks[k]?.off ? 0 : (s.tracks[k]?.vol ?? 100) / 100; D.tr[k].w.gain.value = D.tr[k].k * s.hall / 100; } } };
  c.threshold.value = -16; c.ratio.value = 4; c.attack.value = .008; c.release.value = .16; wet.buffer = hall(A.sampleRate); out.connect(c).connect(dest); wet.connect(out);
  for (const [k, pan, send] of [["d", 0, .25], ["b", 0, .08], ["c", -.28, 1], ["m", .22, .9], ["t", 0, .5]]) { const g = A.createGain(), p = A.createStereoPanner(), w = A.createGain(); p.pan.value = pan; g.connect(p).connect(out); p.connect(w).connect(wet); D.tr[k] = { g, w, k: send }; } D.set(s); return D;
};
S.hit = (A, D, s, row, t) => { const b = A.createBufferSource(); b.buffer = drum(s.tracks.d.inst, row, A.sampleRate); b.connect(D.tr.d.g); b.start(t); };
S.note = (A, D, s, k, row, t, dur) => { const i = s.tracks[k].inst; if (k === "c") [0, 2, 4].forEach((d, n) => voice(A, D.tr.c.g, i, S.midi(s, "c", row + d), t + (i === "harp" ? n * .035 : 0), dur, .62)); else voice(A, D.tr[k].g, i, S.midi(s, k, row), t, dur, .9); };
// all that starts on one step
S.play = (A, D, s, p, x, t) => { const st = S.step(s), at = t + (x % 2 ? st * s.swing / 100 : 0); p.d.forEach((r, y) => { if (r[x]) S.hit(A, D, s, y, at); }); for (const k of "bcm") for (const n of p[k]) if (n[1] === x) S.note(A, D, s, k, n[0], at, n[2] * st); };
// a recording. b: its AudioBuffer (effect done), t: when its bar starts, now: the earliest moment that can still sound
S.take = (A, D, k, b, t, now) => { const src = A.createBufferSource(), g = A.createGain(); src.buffer = b; g.gain.value = k.off ? 0 : k.vol / 100; src.connect(g).connect(D.tr.t.g); const at = t + k.ms / 1000, late = Math.max(0, now - at); if (late < b.duration) src.start(Math.max(at, now), late); return src; };
S.voiced = async k => { const key = k.fx; if (k.buf?.key === key) return k.buf.b; const x = await FX.render(k.raw, k.sr, { ...FX.defaults(), ...S.EFFECTS[k.fx][1] }), b = buffer(x, k.sr); k.buf = { key, b }; return b; };
// the finished loop: what still rings after the end is laid over the start, so it goes round without a seam
S.render = async (s, sr = 44100) => {
  const bar = S.bar(s), n = Math.round(S.length(s) * sr), A = new OfflineAudioContext(2, n + Math.round(sr * 3), sr), D = S.desk(A, s), st = S.step(s), bufs = await Promise.all(s.takes.map(S.voiced));
  s.order.forEach((q, i) => { for (let x = 0; x < 16; x++) S.play(A, D, s, s.parts[q], x, i * bar + x * st); }); s.takes.forEach((k, i) => { if (k.bar < s.order.length) S.take(A, D, k, bufs[i], k.bar * bar, 0); });
  const b = await A.startRendering(), ch = [0, 1].map(c => { const d = b.getChannelData(c), o = d.slice(0, n); for (let i = n; i < d.length; i++) o[(i - n) % n] += d[i]; return o; });
  let e = 0; for (const c of ch) for (let i = 0; i < n; i += 3) e += c[i] * c[i]; const rms = Math.sqrt(e / (2 * n / 3)); if (rms < 1e-5) return null; const g = .13 / rms, lim = v => { const a = Math.abs(v); return a < .7 ? v : Math.sign(v) * (.7 + .27 * Math.tanh((a - .7) / .27)); }; for (const c of ch) for (let i = 0; i < n; i++) c[i] = lim(c[i] * g); return { ch, sr, sec: n / sr };
};
S.wav = ({ ch, sr }) => { const n = ch[0].length, C = ch.length, b = new ArrayBuffer(44 + n * 2 * C), v = new DataView(b), t = (o, q) => { for (let i = 0; i < q.length; i++) v.setUint8(o + i, q.charCodeAt(i)); }; t(0, "RIFF"); v.setUint32(4, 36 + n * 2 * C, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2 * C, true); v.setUint16(32, 2 * C, true); v.setUint16(34, 16, true); t(36, "data"); v.setUint32(40, n * 2 * C, true); const o = new Int16Array(b, 44); for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) o[i * C + c] = clamp(ch[c][i], -1, 1) * 32767; return b; };

// ---------- a start to change: chords that work together and a tune that lands on them, new every time
S.STARTS = { village: ["Village", { bpm: [96, 112], scale: ["major", "dorian"], inst: ["tavern", "pluck", "harp", ["flute", "lute"]], prog: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 4, 5, 3]], kick: [0, 8], snare: [4, 12], hat: 4, swing: 20, dense: .42, hall: 25 }], adventure: ["Adventure", { bpm: [116, 132], scale: ["dorian", "minor"], inst: ["battle", "pluck", "strings", ["flute", "horn"]], prog: [[0, 6, 5, 6], [0, 2, 6, 3], [0, 5, 2, 6]], kick: [0, 6, 8], snare: [4, 12], hat: 2, swing: 0, dense: .5, hall: 35 }], boss: ["Boss fight", { bpm: [138, 156], scale: ["harmonic", "desert"], inst: ["battle", "buzz", "choir", ["horn", "organ"]], prog: [[0, 0, 5, 4], [0, 1, 0, 4], [0, 5, 3, 4]], kick: [0, 3, 6, 8, 11, 14], snare: [4, 12], hat: 2, swing: 0, dense: .58, hall: 45 }] };
S.start = (mood, s, R = Math.random) => {
  const q = S.STARTS[mood][1], one = a => a[Math.floor(R() * a.length)], o = S.empty(); o.name = s.name; o.takes = s.takes; o.bpm = Math.round(q.bpm[0] + R() * (q.bpm[1] - q.bpm[0])); o.root = Math.floor(R() * 12); o.scale = one(q.scale); o.swing = q.swing; o.hall = q.hall; [o.tracks.d.inst, o.tracks.b.inst, o.tracks.c.inst] = q.inst; o.tracks.m.inst = one(q.inst[3]);
  const prog = one(q.prog), rhythm = [0]; for (let x = 2; x < 14; x += 2) if (R() < q.dense + (x % 4 ? 0 : .25)) rhythm.push(x); let at = 4 + Math.floor(R() * 3);
  prog.forEach((c, i) => { const p = o.parts[i]; for (const x of q.kick) p.d[0][x] = 1; for (const x of q.snare) p.d[1][x] = 1; for (let x = 0; x < 16; x += q.hat) p.d[mood === "village" ? 3 : 2][x] = 1; if (i === 3) for (const x of [12, 13, 14, 15]) if (R() < .7) p.d[5][x] = 1;
    p.c.push([c, 0, 16]); for (const x of mood === "village" ? [0, 8] : mood === "boss" ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 4, 6, 8, 12, 14]) p.b.push([x === 8 && mood !== "boss" ? (c + 4) % 7 : c, x, mood === "village" ? 6 : 2]);
    const chord = [0, 2, 4, 7, 9, 11].map(d => c % 7 + d).flatMap(d => [d, d - 7]).filter(d => d >= 0 && d < 12); rhythm.forEach((x, j) => { if (j && i % 2 && R() < .2) return; at = clamp(at + Math.round((R() - .5) * 5), 1, 11); if (x % 8 === 0) at = chord.reduce((a, d) => Math.abs(d - at) < Math.abs(a - at) ? d : a, chord[0]); p.m.push([at, x, Math.min((rhythm[j + 1] ?? 16) - x, 6)]); }); });
  o.order = [0, 1, 2, 3, 0, 1, 2, 3]; return o;
};
})();
