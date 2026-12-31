// Semi-elites: now and then a normal monster comes back tougher, with one or two affixes that belong to the place it lives in.
// Between a normal monster and a champion: no prayer attack, everything dangerous shows a red circle first.
import {REG} from "./open.js";import {models,rnd,pick,sfx} from "./core.js";
// colour, what it does (shown the first time you meet one)
const AFF={
 stone:[0xb8a070,"It takes far less damage."],
 root:[0x60d040,"Its red circles hold you in place."],
 venom:[0x90e020,"Its hits poison you. Pray against them."],
 swift:[0xfff080,"It is much faster than the others."],
 burn:[0xff8020,"It leaves fire where it walks."],
 charge:[0xffc060,"It leaps at the red circle."],
 undying:[0xa0b8c8,"It gets up again once."],
 grave:[0x9080d0,"It keeps calling skeletons."],
 chill:[0x70d0ff,"Its hits freeze you. Pray against them."],
 shatter:[0xb0f0ff,"It bursts into ice when it dies."],
 vampire:[0xe02040,"Its hits heal it. Pray against them."],
 frenzy:[0xff4060,"The lower its health, the faster it gets."],
 boom:[0xff5020,"It blows up when it dies."],
 mend:[0x60ffa0,"It heals the monsters around it."]};
// what lives where, and what it is called there
export const ZONE={
 vale:{stone:"Mossy",root:"Rooting"},wood:{venom:"Venomous",swift:"Swift",root:"Rooting"},sand:{burn:"Scorching",charge:"Leaping"},
 moor:{undying:"Undying",grave:"Gravecalling"},frost:{chill:"Freezing",shatter:"Icebound"},ash:{vampire:"Bloodthirsty",frenzy:"Frenzied",boom:"Volatile"},
 lumbridge:{stone:"Sturdy",swift:"Swift"},falador:{boom:"Explosive",frenzy:"Furious"},wilderness:{undying:"Undying",venom:"Venomous",charge:"Leaping"},
 godwars:{stone:"Bandosian",swift:"Armadylean",burn:"Zamorakian",mend:"Saradominist"},fightcave:{burn:"Molten",mend:"Healing"}};
export function elite(A){let last=0,run=null;const g=()=>A.G;
 const zone=()=>{const G=g();return ZONE[G.open?REG[G.isle?G.isle.r:G.reg].k:G.stage];};
 const slam=(e,x,z,r,w,m,o)=>{if(A.W.at(x,z)>=0)g().slams.push({x,z,r,t:0,w,m,dmg:e.d.dmg*1.1,e,...o});};
 const hold=s=>{const G=g();if(G.time>(G.elF??0)){G.elF=G.time+3;G.froze=s;}};
 return{zones:ZONE,
  // force: a list of affixes, for tests
  make(e,force){const G=g(),h=Math.min(1,A.heat());if(run!==G){run=G;last=15;}
   if(!force&&(G.practice||G.bossUp||G.time<last||/^(chin|kekling)$/.test(e.k)||Math.random()>.1+.1*h||G.E.filter(q=>q.el&&!q.dead).length>=2+Math.round(2*h)))return e;
   const Z=zone();if(!Z)return e;last=G.time+9-4*h;const L=force??[pick(Object.keys(Z))];if(!force&&h>.5&&Math.random()<h*.6){const b=pick(Object.keys(Z));if(b!==L[0])L.push(b);}
   const n=L.map(k=>Z[k]??k).join(" ")+" "+models[e.m].meta.n.replace(/ (red|blue|yellow)$/,"");
   e.el={n,L,c:AFF[L[0]][0],t:rnd(1,2)};e.max=e.hp*=4;e.sc*=1.25;e.r*=1.15;if(L.includes("swift"))e.sp=Math.max(e.sp,Math.min(6.5,e.sp*1.5));e.s0=e.sp;return e;},
  has:(e,k)=>e.el.L.includes(k),
  take(e){return this.has(e,"stone")?.5:1;},
  // true: it does not die yet
  deny(e){if(!this.has(e,"undying")||e.el.up)return false;const G=g();e.hp=e.max*.4;e.el.up=G.time+.9;A.fx("fxLevel",e.x,e.z);sfx("bDie",.4,1.5);G.txt.push({x:e.x,y:e.y+1.8,z:e.z,w:"Rises again!",t:0});return true;},
  step(e,dt,dist){const G=g(),q=e.el;if(!q.seen&&dist<14){q.seen=1;for(const k of q.L)A.hint("slayer",q.n,AFF[k][1],"el_"+k,1);}
   if(this.has(e,"frenzy")){const k=1-e.hp/e.max;e.sp=e.s0*(1+.7*k);e.cd-=dt*k;}
   if((q.t-=dt)>0||G.over||G.won)return;q.t=1;
   for(const k of q.L){
    if(k==="burn"&&dist<16)slam(e,e.x,e.z,1.2,1,"fxFireH");
    else if(q.n1=(q.n1??2)+1,q.n1%4)continue;
    else if(k==="root"&&dist<13)slam(e,G.x,G.z,1.7,1.15,"fxStrike");
    else if(k==="charge"&&dist<11&&A.W.sight(e.x,e.z,G.x,G.z)){const x=G.x,z=G.z;slam(e,x,z,1.7,1,"fxBandosH",{end(){if(!e.dead){e.kx=(x-e.x)*9;e.kz=(z-e.z)*9;}}});}
    else if(k==="grave"&&dist<18&&G.E.length<150){const p=A.W.near(e.x+rnd(-2,2),e.z+rnd(-2,2));if(p){A.spawn("skeleton",p.x,p.z);A.fx("fxLevel",p.x,p.z,.7);}}
    else if(k==="mend"){G.waves.push({x:e.x,z:e.z,t:0,r:6,c:[.35,1,.6]});for(const o of G.E)if(!o.dead&&!o.boss&&Math.hypot(o.x-e.x,o.z-e.z)<6)o.hp=Math.min(o.max,o.hp+o.max*.12);}}},
  // it hits you. The right prayer also stops the affix
  hit(e,dmg,style){const G=g();if(!style){if(this.has(e,"root")||this.has(e,"shatter"))hold(.9);}else if(G.pray!==style){if(this.has(e,"venom"))G.tox=4;if(this.has(e,"chill"))hold(.7);if(this.has(e,"vampire"))e.hp=Math.min(e.max,e.hp+e.max*.15);}return dmg*1.3;},
  tick(dt){const G=g();if(!(G.tox>0)||G.over||G.won)return;G.tox-=dt;if((G.toxT=(G.toxT||0)-dt)<=0){G.toxT=.8;const d=Math.min(Math.max(1,Math.round(G.s.maxhp*.02)),Math.ceil(G.hp)-1);if(d>0){G.hp-=d;A.splat(G.x,G.y+1.1,G.z,d,1);}}},
  died(e){const G=g(),d=e.d;for(let i=0;i<4;i++)G.orbs.push(A.orb("xp",e.x,e.z,d.xp*2),A.orb("coin",e.x,e.z,d.g*2));if(Math.random()<.4)G.orbs.push(A.orb("bone",e.x,e.z,1));G.dropK-=6;
   if(this.has(e,"boom"))slam(e,e.x,e.z,2.8,1.2,"fxFireH",{big:1});if(this.has(e,"shatter"))slam(e,e.x,e.z,2.8,1.1,"fxIce");},
  tint(e){const c=e.el.c;return[(c>>16)/255,(c>>8&255)/255,(c&255)/255,.24+.08*Math.sin(g().time*5)];},
  draw(beam){for(const e of g().E)if(e.el&&!e.dead)beam(e.x,e.z,e.r*1.5,.45,e.el.c);},
  label(e,p,f,light){f(e.el.n,p.x|0,(p.y|0)-6,light(e.el.c));}};}
