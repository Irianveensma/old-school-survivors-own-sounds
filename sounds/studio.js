// The page of the recorder. Sounds go to IndexedDB "oss-sounds": "slots" is what the game plays ({id, wav, vol}),
// "edits" keeps the recording and its settings so a sound can be changed later. The game listens on the channel "oss-sounds".
(() => {
const $ = q => document.querySelector(q), MAXS = 10;
const ALL = Object.fromEntries(SLOTS.flatMap(([, L]) => L.map(s => [s[0], s])));
let AC, cur = null, raw = null, sr = 44100, p = FX.defaults(), res = null, job = 0, busy = null, node = null, playT = null, rec = null, inGame = new Set(), edits = new Set(), changed = false, shown = "";
const ac = () => { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== "running") AC.resume(); return AC; };
const say = (t, bad) => { $("#msg").textContent = t; $("#msg").className = bad ? "bad" : ""; };

// ---------- storage
const db = new Promise((y, n) => { const q = indexedDB.open("oss-sounds", 1); q.onupgradeneeded = () => { q.result.createObjectStore("slots", { keyPath: "id" }); q.result.createObjectStore("edits", { keyPath: "id" }); }; q.onsuccess = () => y(q.result); q.onerror = () => n(q.error); });
const tx = async (store, mode, f) => { const d = await db; return new Promise((y, n) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => y(r?.result); t.onerror = t.onabort = () => n(t.error); }); };
const put = (s, v) => tx(s, "readwrite", o => o.put(v)), get = (s, k) => tx(s, "readonly", o => o.get(k)), del = (s, k) => tx(s, "readwrite", o => o.delete(k)), all = s => tx(s, "readonly", o => o.getAll());
const chan = "BroadcastChannel" in window ? new BroadcastChannel("oss-sounds") : null, tell = () => chan?.postMessage("changed");
const fail = e => say(e?.name === "QuotaExceededError" ? "This browser has no room left for sounds. Save a sound pack and remove a few." : "This browser would not store the sound. Private windows often block that.", true);
let st = null, pending = null; const flush = () => { clearTimeout(st); st = null; const q = pending; pending = null; if (q) { edits.add(q.id); put("edits", q).catch(fail); } };
const keep = () => { if (!cur) return; if (!raw && p.layer === "none") return; pending = { id: cur, raw, sr, p: { ...p } }; clearTimeout(st); st = setTimeout(flush, 400); };
addEventListener("pagehide", flush);

// ---------- playing
let raf = 0;
function stop() { if (node) { node.onended = null; try { node.stop(); } catch {} node = null; } playT = null; }
function play(x, rate, gain, onres, speed = 1) { stop(); if (!x?.length) return; const A = ac(), b = A.createBuffer(1, x.length, rate), s = A.createBufferSource(), g = A.createGain(); b.copyToChannel(x, 0); s.buffer = b; s.playbackRate.value = speed; g.gain.value = gain; s.connect(g).connect(A.destination); s.start(); node = s; if (onres) { playT = [A.currentTime, x.length / rate, onres]; tick(); } s.onended = () => { node = null; playT = null; draw(); }; }
const tick = () => { cancelAnimationFrame(raf); draw(); if (playT || rec) raf = requestAnimationFrame(tick); };
const playOut = async () => { ac(); if (busy) await busy; if (res) play(res, sr, .6 * p.vol / 100, "out"); };

// ---------- drawing
function wave(c, x, col, a = 0, b = 1) {
  const r = c.getBoundingClientRect(), k = devicePixelRatio || 1, W = Math.round(r.width * k), H = Math.round(r.height * k); if (!W) return null; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext("2d"); g.clearRect(0, 0, W, H); if (!x?.length) return [g, W, H, k];
  const m = Math.max(.02, x.pk ??= FX.peak(x)), st = Math.max(2, Math.round(2 * k)); for (let i = 0; i < W; i += st + 1) { const s = Math.floor(i / W * x.length), e = Math.max(s + 1, Math.floor((i + st + 1) / W * x.length)), q = Math.max(1, (e - s) >> 6); let v = 0; for (let j = s; j < e; j += q) v = Math.max(v, Math.abs(x[j])); const h = Math.max(k, v / m * H * .9), u = i / W; g.fillStyle = u >= a && u <= b ? col : "#5a4d3b"; g.fillRect(i, (H - h) / 2, st, h); } return [g, W, H, k];
}
const text = ([g, W, H, k], t) => { g.fillStyle = "#cfc3ae"; g.font = `${16 * k}px rsp,monospace`; g.textAlign = "center"; g.fillText(t, W / 2, H / 2 + 5 * k, W - 16 * k); };
const line = ([g, , H, k], x, col, w = 2) => { g.fillStyle = col; g.fillRect(x - w * k / 2, 0, w * k, H); };
function draw() {
  if (rec) { const z = wave($("#raw"), null); if (z) { const [g, W, H, k] = z, L = rec.lv, n = MAXS * 60; g.fillStyle = "#ff6a50"; L.forEach((v, i) => { const h = Math.max(k, Math.min(1, v * 1.6) * H * .9); g.fillRect(i / n * W, (H - h) / 2, Math.max(1, W / n), h); }); } return; }
  const z = wave($("#raw"), raw, "#ff981f", p.a, p.b);
  if (z) { if (!raw) text(z, p.layer === "none" ? "Press Record and make a noise: a swoosh, a growl, a hit on the table" : "No recording: this sound is only the extra layer"); else { const [g, W, H, k] = z; for (const [q, d] of [[p.a, 1], [p.b, -1]]) { const x = Math.max(2 * k, Math.min(W - 2 * k, q * W)); line(z, x, "#ffff00", 3); g.fillRect(d > 0 ? x : x - 12 * k, 0, 12 * k, 16 * k); } if (playT?.[2] === "raw") line(z, (p.a + (p.b - p.a) * (AC.currentTime - playT[0]) / playT[1]) * W, "#fff"); } }
  const o = wave($("#out"), res, "#5fd04a"); if (o) { if (!res && !busy) text(o, "Your finished sound shows up here"); if (playT?.[2] === "out") line(o, (AC.currentTime - playT[0]) / playT[1] * o[1], "#fff"); }
}

// ---------- making the result
function make(thenPlay) {
  const n = ++job; if (!raw && p.layer === "none") { res = null; busy = null; ui(); draw(); return; }
  $("#out").classList.add("load"); const f = (async () => { await new Promise(r => setTimeout(r, 0)); try { const x = await FX.render(raw, sr, p); if (n === job) { res = x; if (thenPlay && $("#loop").ariaPressed === "true") play(res, sr, .6 * p.vol / 100, "out"); } } catch (e) { if (n === job) { res = null; say("That did not work: " + e.message, true); } } if (n === job) { busy = null; $("#out").classList.remove("load"); ui(); draw(); } })(); busy = f; ui(); return f;
}
const touched = (pl = true) => { changed = true; keep(); say(""); return make(pl); };

// ---------- recording
const WHY = { NotAllowedError: "The microphone is blocked. Allow it for this site in your browser's address bar, then press Record again.", NotFoundError: "No microphone found. Plug one in, or use an audio file.", NotReadableError: "Another program is using the microphone. Close it and try again." };
async function start() {
  if (rec) return; stop(); const id = cur, A = ac(); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return say("This browser can't record here. Open the page in Chrome, Edge, Firefox or Safari, or use an audio file.", true);
  $("#rec").disabled = true; let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { say(WHY[e.name] ?? "The microphone did not start: " + e.message, true); return; } finally { $("#rec").disabled = false; }
  if (cur !== id) { s.getTracks().forEach(t => t.stop()); return; }
  const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find(t => MediaRecorder.isTypeSupported(t)), m = new MediaRecorder(s, { ...(type && { mimeType: type }), audioBitsPerSecond: 192000 }), parts = [], an = A.createAnalyser(), src = A.createMediaStreamSource(s), buf = new Float32Array(an.fftSize = 1024); src.connect(an);
  const r = rec = { m, id, lv: [], t0: performance.now(), stop(cancel) { if (r.done) return; r.done = true; r.cancel = cancel; clearInterval(r.iv); m.state !== "inactive" && m.stop(); } };
  m.ondataavailable = e => e.data.size && parts.push(e.data);
  m.onstop = async () => { s.getTracks().forEach(t => t.stop()); src.disconnect(); rec = null; ui(); if (r.cancel || cur !== id) { draw(); return; } try { await take(await new Blob(parts, { type: m.mimeType }).arrayBuffer(), .08); } catch { say("The recording could not be read. Try once more.", true); draw(); } };
  r.iv = setInterval(() => { an.getFloatTimeDomainData(buf); r.lv.push(FX.peak(buf)); if (performance.now() - r.t0 > MAXS * 1000) r.stop(); $("#rec").textContent = `Stop ${((performance.now() - r.t0) / 1000).toFixed(1)}`; }, 1000 / 60);
  m.start(); say("Recording. Press again to stop."); ui(); tick();
}
async function take(buf, skip = 0) { // skip: seconds at the start that hold the click on the button
  const id = cur, b = await ac().decodeAudioData(buf); if (cur !== id) return; const n = Math.min(b.length, MAXS * b.sampleRate), x = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / b.numberOfChannels; }
  const from = n > b.sampleRate * .4 ? Math.round(skip * b.sampleRate) : 0, y = x.slice(from); if (FX.peak(y) < .002) { say("That was silent. Check that the right microphone is on, then try again.", true); draw(); return; }
  raw = y; sr = b.sampleRate; [p.a, p.b] = FX.autotrim(raw, sr); sync(); await touched(true);
}

// ---------- the page
const mark = id => inGame.has(id) ? ["in game", ""] : edits.has(id) ? ["draft", "wait"] : null;
function list() { const f = $("#find").value.trim().toLowerCase(), box = $("#slots"); box.replaceChildren(); for (const [g, L] of SLOTS) { const M = L.filter(s => (s[1] + " " + s[2] + " " + g).toLowerCase().includes(f)); if (!M.length) continue; const h = document.createElement("h3"); h.textContent = g; box.append(h); for (const s of M) { const b = document.createElement("button"), t = document.createElement("span"), m = mark(s[0]); t.textContent = s[1]; b.append(t); b.dataset.id = s[0]; if (s[0] === cur) { b.className = "on"; b.setAttribute("aria-current", "true"); } if (m) { const i = document.createElement("i"); i.textContent = m[0]; i.className = m[1]; b.append(i); } b.onclick = () => pickSlot(s[0], true); box.append(b); } } if (!box.children.length) { const q = document.createElement("p"); q.textContent = "Nothing found. Try another word."; q.style.padding = "12px 4px"; box.append(q); } }
function ui() {
  const r = $("#rec"); r.classList.toggle("live", !!rec); if (!rec) r.textContent = raw ? "Record again" : "Record"; $("#cut").hidden = !raw || !!rec; $("#none").disabled = !!rec;
  for (const q of ["#play", "#wav"]) $(q).disabled = !res || !!rec; $("#use").disabled = !res || !!busy || !!rec; $("#use").textContent = inGame.has(cur) ? changed ? "Update it in the game" : "It is in the game" : "Put it in the game"; $("#drop").hidden = !inGame.has(cur); $("#presets").querySelectorAll("button").forEach(b => { b.disabled = !!rec; b.classList.toggle("on", b.dataset.k === shown); });
}
const unit = (v, u) => (u === "st" || u === "dB" ? (v > 0 ? "+" : "") : "") + v + (u === "st" ? "" : " " + u);
function sync() { // settings to sliders
  for (const [, L] of FX.KNOBS) for (const k of L) { $("#k-" + k[0]).value = p[k[0]]; $("#o-" + k[0]).textContent = unit(p[k[0]], k[6]); }
  $("#layer").value = p.layer; $("#rev").ariaPressed = p.rev; $("#vol").value = p.vol; $("#volo").textContent = p.vol + " %"; const s = raw ? raw.length / sr : 0; $("#ca").value = p.a * 1000; $("#cb").value = p.b * 1000; $("#cao").textContent = (p.a * s).toFixed(2) + " s"; $("#cbo").textContent = (p.b * s).toFixed(2) + " s";
}
async function pickSlot(id, go) {
  if (rec) rec.stop(true); stop(); flush(); job++; busy = null; $("#out").classList.remove("load"); cur = id; const s = ALL[id]; raw = null; res = null; p = FX.defaults(); shown = ""; changed = false; say(""); $("#name").textContent = s[1]; $("#what").textContent = s[2]; $("#orig").disabled = !s[3]; $("#orig").textContent = s[3] ? "Hear the game's sound" : "No sound file in the game"; if (go) { document.body.classList.add("one"); if (innerWidth <= 820) scrollTo(0, 0); } list(); sync(); ui(); draw();
  const e = await get("edits", id).catch(() => null); if (cur !== id || raw) return; if (e) { raw = e.raw; sr = e.sr; p = FX.tidy(e.p); sync(); make(false); }
}
const preset = q => { p = { ...FX.defaults(), a: p.a, b: p.b, vol: p.vol, ...q }; sync(); };
for (const [k, n, q] of FX.PRESETS) { const b = document.createElement("button"); b.textContent = n; b.dataset.k = k; b.onclick = () => { ac(); preset(q); shown = k; if (!raw && p.layer === "none") { say("This effect needs a recording. Press Record first.", true); ui(); draw(); return; } touched(); }; $("#presets").append(b); }
{ const b = document.createElement("button"); b.textContent = "Surprise me"; b.onclick = () => { ac(); p = FX.surprise(p); shown = ""; sync(); touched(); }; $("#presets").append(b); }
for (const [g, L] of FX.KNOBS) { const d = document.createElement("div"), h = document.createElement("h3"); h.textContent = g; d.append(h); for (const [k, n, lo, hi, step, , u] of L) { const w = document.createElement("div"); w.className = "k"; w.innerHTML = `<label for="k-${k}">${n}</label><input id="k-${k}" type="range" min="${lo}" max="${hi}" step="${step}"><output id="o-${k}"></output>`; const i = w.querySelector("input"); i.oninput = () => { p[k] = +i.value; $("#o-" + k).textContent = unit(p[k], u); shown = ""; }; i.onchange = () => { ac(); touched(); }; d.append(w); } $("#knobs").append(d); }
for (const [k, n] of FX.LAYERS) $("#layer").append(new Option(n, k));
$("#layer").onchange = e => { ac(); p.layer = e.target.value; shown = ""; touched(); }; $("#rev").onclick = () => { ac(); p.rev = !p.rev; shown = ""; sync(); touched(); }; $("#loop").onclick = e => { e.target.ariaPressed = e.target.ariaPressed !== "true"; };
$("#rec").onclick = () => rec ? rec.stop() : start(); $("#find").oninput = list; $("#back").onclick = () => { if (rec) rec.stop(true); stop(); document.body.classList.remove("one"); $(`[data-id="${cur}"]`)?.scrollIntoView({ block: "center" }); };
$("#file").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (rec) rec.stop(true); try { await take(await f.arrayBuffer()); } catch { say("This file can't be read as audio. Try an mp3, wav or m4a.", true); } };
$("#none").onclick = () => { ac(); raw = null; const k = FX.PRESETS.find(q => q[0] === ALL[cur][6]), q = k[2].layer ? k : FX.PRESETS.find(q => q[0] === "whoosh"); preset(q[2]); shown = q[0]; touched(); };
const cut = (k, v) => { const m = Math.min(.5, .03 * sr / (raw?.length || 1)); if (k === "a") p.a = Math.max(0, Math.min(v, p.b - m)); else p.b = Math.min(1, Math.max(v, p.a + m)); sync(); draw(); };
$("#ca").oninput = e => cut("a", e.target.value / 1000); $("#cb").oninput = e => cut("b", e.target.value / 1000); $("#ca").onchange = $("#cb").onchange = () => { ac(); touched(); }; $("#auto").onclick = () => { ac(); [p.a, p.b] = FX.autotrim(raw, sr); sync(); touched(); }; $("#playraw").onclick = () => play(raw.slice(p.a * raw.length, p.b * raw.length), sr, .6 / Math.max(.05, FX.peak(raw)), "raw");
{ const c = $("#raw"); let k = null; const at = e => { const r = c.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); }; c.onpointerdown = e => { if (!raw || rec) return; const v = at(e); k = Math.abs(v - p.a) < Math.abs(v - p.b) ? "a" : "b"; c.setPointerCapture(e.pointerId); cut(k, v); }; c.onpointermove = e => { if (k) cut(k, at(e)); }; c.onpointerup = c.onpointercancel = () => { if (k) { k = null; ac(); touched(); } }; }
$("#vol").oninput = e => { p.vol = +e.target.value; $("#volo").textContent = p.vol + " %"; }; $("#vol").onchange = () => { changed = true; keep(); ui(); playOut(); };
$("#play").onclick = playOut;
$("#use").onclick = async () => { if (busy) await busy; if (!res) return; const id = cur; flush(); try { await put("slots", { id, wav: FX.wav(res, sr), vol: p.vol / 100 }); inGame.add(id); edits.add(id); tell(); navigator.storage?.persist?.().catch(() => {}); if (cur === id) { changed = false; say("Done. The game now uses this sound in this browser."); ui(); } list(); } catch (e) { fail(e); } };
$("#drop").onclick = async () => { const id = cur; try { await del("slots", id); } catch (e) { return fail(e); } inGame.delete(id); tell(); if (cur === id) { say("Removed. The game plays its own sound again. Your recording is still here."); ui(); } list(); };
const down = (b, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
$("#wav").onclick = () => down(new Blob([FX.wav(res, sr)], { type: "audio/wav" }), cur + ".wav");

// ---------- sound packs: pack.json, the finished sounds, and raw/ with the recordings so they can still be changed
$("#save").onclick = async () => { flush(); try { const S = await all("slots"), E = Object.fromEntries((await all("edits")).map(e => [e.id, e])); if (!S.length) return say("There is nothing to save yet. Put a sound in the game first.", true); const J = { v: 1, slots: {}, edits: {} }, F = []; for (const s of S) { J.slots[s.id] = { file: s.id + ".wav", vol: s.vol }; F.push([s.id + ".wav", new Uint8Array(s.wav)]); const e = E[s.id]; if (e) { J.edits[s.id] = { p: e.p, raw: e.raw ? `raw/${s.id}.wav` : null }; if (e.raw) F.push([`raw/${s.id}.wav`, new Uint8Array(FX.wav(e.raw, e.sr))]); } } F.unshift(["pack.json", new TextEncoder().encode(JSON.stringify(J, null, 1))]); down(FX.zip(F), "my-game-sounds.zip"); say(`Saved a pack with ${S.length} ${S.length === 1 ? "sound" : "sounds"}.`); } catch (e) { fail(e); } };
$("#open").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; let n = 0; try { const Z = await FX.unzip(await f.arrayBuffer()), J = JSON.parse(new TextDecoder().decode(Z["pack.json"])), ids = Object.keys(J.slots).filter(id => ALL[id] && Z[J.slots[id].file]), clash = ids.filter(id => inGame.has(id)); if (clash.length && !await ask(clash.length)) return; flush(); ac();
  for (const id of ids) { const wav = Z[J.slots[id].file].buffer; await AC.decodeAudioData(wav.slice(0)); await put("slots", { id, wav, vol: Math.min(2, Math.max(.1, +J.slots[id].vol || 1)) }); inGame.add(id); n++; const q = J.edits?.[id]; if (q) { let r = null, rate = 44100; if (q.raw && Z[q.raw]) { const v = new DataView(Z[q.raw].buffer); rate = v.getUint32(24, true); if (!(rate >= 8000 && rate <= 192000)) throw new Error("rate"); r = new Float32Array((v.byteLength - 44) >> 1); for (let i = 0; i < r.length; i++) r[i] = v.getInt16(44 + i * 2, true) / 32767; } await put("edits", { id, raw: r, sr: rate, p: FX.tidy(q.p) }); edits.add(id); } else { await del("edits", id); edits.delete(id); } }
  } catch { say(n ? `Only ${n} of the sounds could be read.` : "This is not a sound pack made with this page.", true); if (!n) return; tell(); list(); return; } tell(); const c = cur; await pickSlot(c); say(`Opened. ${n} ${n === 1 ? "sound is" : "sounds are"} now in the game.`); };
function ask(n) { return new Promise(y => { const m = $("#msg"); document.body.classList.add("one"); say(`${n} of your own sounds will be replaced by the ones in this pack. `, true); for (const [t, v] of [["Replace them", true], ["Keep mine", false]]) { const b = document.createElement("button"); b.textContent = t; b.style.margin = "6px 8px 0 0"; b.onclick = () => { say(""); y(v); }; m.append(b); } }); }

// ---------- the sounds the game has now, for comparing
let G = null; const game = () => G ??= (async () => { const [i, z] = await Promise.all([fetch("sounds.json").then(r => r.json()), fetch("sounds.bin.gz").then(r => { if (!r.ok) throw 0; return r.body; })]); return [i, new Int8Array(await new Response(z.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())]; })().catch(e => { G = null; throw e; });
$("#orig").onclick = async () => { ac(); const s = ALL[cur], b = $("#orig"); b.disabled = true; try { const [I, B] = await game(); if (ALL[cur] !== s) return; const [o, l] = I[s[3]]; play(Float32Array.from(B.subarray(o, o + l), v => v / 128), 22050, Math.max(.3, s[4]), null, s[5]); } catch { say("The game's own sound could not be loaded.", true); } finally { b.disabled = !ALL[cur][3]; } };

addEventListener("resize", draw); addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== "range") return; if (e.key === "r") { $("#rec").click(); e.preventDefault(); } if (e.key === "p") playOut(); });
if (innerWidth <= 820) $("#fine").open = false;
(async () => { try { inGame = new Set((await all("slots")).map(s => s.id)); edits = new Set((await tx("edits", "readonly", o => o.getAllKeys()))); } catch (e) { fail(e); } const id = ALL[location.hash.slice(1)] ? location.hash.slice(1) : "dodge"; await pickSlot(id, !!location.hash); document.fonts?.ready.then(draw); })();
window.__st = { get p() { return p; }, get raw() { return raw; }, get res() { return res; }, get sr() { return sr; }, get cur() { return cur; }, get busy() { return busy; } };
})();
