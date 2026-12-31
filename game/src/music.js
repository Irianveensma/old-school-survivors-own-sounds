// Background music: files next to the page in music/. Two versions per mood take turns; moods fade into each other.
import {set,save,dev} from "./core.js";import LINES from "./voices.json";
const TRACKS={village:["music/village-1.mp3","music/village-2.mp3"],drive:["music/drive-1.mp3","music/drive-2.mp3"],kiln:["music/kiln-1.mp3"],boss:["music/boss-1.mp3"],final:["music/final-1.mp3"]};
// a boss with a song of its own: its key in BOSS, then a name from TRACKS
export const BOSS_SONG={wiseman:"final"};
// start a track from the top
export const again=k=>{if(el[k])try{el[k].currentTime=0;}catch{}};
const FADE=2.2,LINGER=5;// seconds to fade, and seconds in a new place before the mood changes
const at={village:Math.random()*2|0,drive:Math.random()*2|0,kiln:0,boss:0,final:0},el={};let now=null,want=null,wt=0,woke=false,duck=1;
// your own music, made in sounds/music.html: sounds/pack/ (for everyone), then this browser. It plays through Web Audio, so the loop has no seam
let own={},ctx=null,known=false;setTimeout(()=>{known=true;},4000);class Loop{constructor(o,k){Object.assign(this,{o,src:"own/"+k,paused:true,ended:false,error:null,lvl:0,t:0,v:0});}
 get currentTime(){return this.paused||!this.b?this.t:(this.t+ctx.currentTime-this.at)%this.b.duration;}set currentTime(t){const p=this.paused;this.pause();this.t=t;if(!p)this.play();}
 get volume(){return this.v;}set volume(v){this.v=v;if(this.g)this.g.gain.setTargetAtTime(v,ctx.currentTime,.02);}
 async play(){this.paused=false;ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state!=="running")await Promise.race([ctx.resume(),new Promise(y=>setTimeout(y,400))]);try{this.b??=await ctx.decodeAudioData(await this.o());}catch{this.error=1;return;}if(this.paused||this.s||this.gone)return;const s=this.s=ctx.createBufferSource();this.g=ctx.createGain();this.g.gain.value=this.v;s.buffer=this.b;s.loop=true;s.connect(this.g).connect(ctx.destination);this.at=ctx.currentTime;s.start(0,this.t);}
 pause(){this.t=this.currentTime;this.paused=true;if(this.s){this.s.stop();this.s=this.g=null;}}}
async function ownMusic(){const o={};if(location.protocol!=="file:")try{const d="sounds/pack/",L=(await (await fetch(d+"pack.json",{cache:"no-cache"})).json()).music??{};for(const k in L)if(TRACKS[k])o[k]=async()=>(await fetch(d+L[k].file)).arrayBuffer();}catch{}
 await new Promise(end=>{try{const q=indexedDB.open("oss-music",1);q.onupgradeneeded=()=>q.transaction.abort();q.onerror=end;q.onsuccess=()=>{const r=q.result.transaction("play").objectStore("play").getAll();r.onerror=end;r.onsuccess=()=>{q.result.close();for(const w of r.result)if(TRACKS[w.mood])o[w.mood]=async()=>w.wav.slice(0);end();};};}catch{end();}});
 for(const k of new Set([...Object.keys(own),...Object.keys(o)]))if(el[k]){el[k].pause();el[k].gone=true;delete el[k];}own=o;known=true;}
ownMusic();try{new BroadcastChannel("oss-sounds").addEventListener("message",ownMusic);}catch{}
function audio(k){if(el[k])return el[k];if(own[k])return el[k]=new Loop(own[k],k);const a=el[k]=new Audio();a.preload="auto";a.lvl=0;a.src=TRACKS[k][at[k]];a.addEventListener("ended",()=>{a.lvl=TRACKS[k].length>1?a.lvl:1;at[k]=(at[k]+1)%TRACKS[k].length;a.src=TRACKS[k][at[k]];if(now===k&&on())go(a);});a.addEventListener("error",()=>{a.bad=(a.bad??0)+1;if(a.bad<4)setTimeout(()=>a.load(),8000);});return a;}
const on=()=>(woke||=dev.k==="pad")&&!document.hidden&&!set.mute&&set.music>0&&set.vol>0,go=a=>{if(a.error||a.wait)return;a.wait=true;a.play().catch(()=>{}).finally(()=>{a.wait=false;});};
// browsers only allow sound after a click or key
for(const t of ["pointerdown","keydown"])addEventListener(t,()=>{woke=true;},true);
document.addEventListener("visibilitychange",()=>{if(document.hidden){for(const k in el)el[k].pause();hush();}});
export function toggleSound(){set.mute=!set.mute;save();return !set.mute;}
export function music(dt,mood,quiet,linger=LINGER){if(mood===null){want=now=null;}else{if(mood!==want){want=mood;wt=0;}wt+=dt;if(now===null||(now!==want&&wt>linger))now=want;}duck+=((talking()?.35:quiet?.45:1)-duck)*Math.min(1,dt*4);
 if(!on()){for(const k in el)if(!el[k].paused)el[k].pause();return;}
 if(now&&known)audio(now);for(const k in el){const a=el[k],t=k===now?1:0;a.lvl=t>a.lvl?Math.min(1,a.lvl+dt/FADE):Math.max(0,a.lvl-dt/FADE);a.volume=Math.min(1,a.lvl*a.lvl*duck*set.music/100*set.vol/100);if(t&&a.paused&&!a.ended)go(a);else if(!t&&a.lvl===0&&!a.paused)a.pause();}}
// ---------- spoken lines: voices/<who>_<line>.mp3, made by scripts/voices.py. A line without a recording stays silent.
const HAS=new Set(LINES),clips={};let cur=null;
const key=(who,t)=>who+"_"+t.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),clip=n=>clips[n]??=Object.assign(new Audio(),{preload:"auto",src:`voices/${n}.mp3`});
const talking=()=>cur&&!cur.paused&&!cur.ended;
export function speak(who,text,near=1){const n=key(who,text);if(cur){cur.pause();cur=null;}if(!HAS.has(n)||!woke||document.hidden||set.mute||!set.voice||!set.vol)return n;const a=clip(n);a.volume=Math.min(1,near*set.voice/100*set.vol/100);try{a.currentTime=0;}catch{}cur=a;a.play().catch(()=>{});return n;}
// fetch everything someone can say as soon as they show up, so that the first word is on time
export const fetchVoice=who=>{if(set.mute||!set.voice||!set.vol)return;for(const n of LINES)if(n.startsWith(who+"_")&&!/^bob_\d/.test(n))clip(n);if(who==="bob")clip(key("bob",set.evFishN+" fish. Now."));};
export const hush=()=>{if(cur){cur.pause();cur=null;}};
export const musicState=()=>({now,woke,el:Object.fromEntries(Object.entries(el).map(([k,a])=>[k,{src:a.src.split("/").at(-1),t:+a.currentTime.toFixed(1),vol:+a.volume.toFixed(2),paused:a.paused,bad:a.bad??0}])),raw:el,voice:cur&&{src:cur.src.split("/").at(-1),t:cur.currentTime,vol:cur.volume,err:!!cur.error}});
