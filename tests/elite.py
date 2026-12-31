# elite.py open01 open23 open45 lumbridge ... (open + the regions, run them side by side)
# semi-elites: every affix of every place does what it says, natural spawning stays within its limit, and pictures
import sys,os;sys.path.insert(0,os.path.expanduser('~/w'))
from gt import G
g=G(900,560);J="""([key,reg])=>{const g=__g,G=g.G,R=g.R.render;g.R.render=()=>{};if(reg!==null)G.reg=reg;const Z=g.EL.zones[key],out=[];
 const clear=()=>{G.E.length=0;G.slams.length=0;G.tox=0;G.froze=0;G.elF=0;G.hp=G.s.maxhp;G.inv=0;G.pray=null;G.dashT=0;};
 const run=(n,f)=>{for(let i=0;i<n;i++){if(g.mode!=='play')g.back();G.pend=G.lootQ=0;G.evT=99;G.champT=99;G.spawnT=9;G.hp=Math.max(G.hp,G.s.maxhp*.6);f?.();g.step(1/30);}};
 for(const k in Z){clear();const mob=G.S.mobs.find(m=>!/chin|kekling/.test(m[1])&&!['wizard','pyrefiend','rangepk','magepk','tokxil'].includes(m[1]))[1];const far=k==='charge'?8:4,p=g.W.near(G.x+far,G.z+1)??g.W.near(G.x-far,G.z);const b=g.spawn(mob,p.x,p.z),h0=b.max,sp0=b.sp,e=g.EL.make(b,[k]);const o={n:e.el.n,hp:+(e.max/h0).toFixed(1)};
  let tox=0,fr=0,sl=0,sk=0,heal=0;e.hp=e.max*.5;const hp0=e.hp;const dm=G.s.dmg;G.s.dmg=0.001;
  const ob=g.spawn(mob,p.x+1,p.z);ob.hp=ob.max*.3;
  run(240,()=>{tox=Math.max(tox,G.tox||0);fr=Math.max(fr,G.froze||0);sl=Math.max(sl,G.slams.filter(q=>q.e===e).length);sk=Math.max(sk,G.E.filter(q=>q.k==='skeleton'&&q!==e&&q!==ob).length);heal=Math.max(heal,ob.hp/ob.max,0)});
  G.s.dmg=dm;Object.assign(o,{tox:+tox.toFixed(1),fr:+fr.toFixed(2),slams:sl,skel:sk,other:+heal.toFixed(2),self:+(e.hp/e.max).toFixed(2),fast:+(e.sp/sp0).toFixed(2)});
  if(!e.dead){const a=e.hp;e.fr=0;g.hurt(e,20,{dot:1});o.took20=+(a-e.hp).toFixed(0);const n0=G.orbs.length;g.hurt(e,1e6);o.after1=e.dead?'dead':'up '+(e.hp/e.max).toFixed(2);if(!e.dead){run(32);g.hurt(e,1e6);o.after2=e.dead?'dead':'ALIVE'}o.orbs=G.orbs.length-n0;o.boom=G.slams.length;}
  out.push(JSON.stringify(o));}
 g.R.render=R;clear();return out}"""
N="""()=>{const g=__g,G=g.G,R=g.R.render;g.R.render=()=>{};G.E.length=0;let seen=new Set(),mx=0,n=0,t=[];for(let i=0;i<3600;i++){if(g.mode!=='play')g.back();G.pend=G.lootQ=0;G.evT=99;G.hp=G.s.maxhp;G.t+=1/15;g.step(1/30);let c=0;for(const e of G.E)if(e.el){if(!seen.has(e)){seen.add(e);t.push(e.el.n)}if(!e.dead)c++;}mx=Math.max(mx,c);n=Math.max(n,G.E.length)}g.R.render=R;return ['in 120 s',seen.size,'most at once',mx,'monsters',n,t.slice(0,12).join(', ')]}"""
P="""([key,L])=>{const g=__g,G=g.G;G.E.length=0;G.slams.length=0;G.txt.length=0;G.yaw=0;const Z=Object.keys(g.EL.zones[key]);const ks=[...new Set(G.S.mobs.map(m=>m[1]))].filter(k=>k!=='chin');for(let i=0;i<3;i++){const p=g.W.near(G.x-3.6+i*3.6,G.z-5-(i%2)*2);if(!p)continue;const e=g.EL.make(g.spawn(ks[i%ks.length],p.x,p.z),[Z[i%Z.length]]);e.fr=0;e.yaw=0;e.cd=9;e.sp=0;e.s0=0;e.el.seen=1}g.spawn(ks[0],G.x+4,G.z-4).sp=0;G.spawnT=9;for(const q of ['#toasts','#banner','#hint'])document.querySelector(q).style.display='none';g.step(1/60)}"""
for a in sys.argv[1:]:
    if a.startswith('open'):
        g.start('open','hero')
        for key,reg in [('vale',0),('wood',1),('moor',2),('frost',3),('ash',4),('sand',5)]:
            if a[4:] and str(reg) not in a[4:]:continue
            g.ev("r=>{const g=__g;const l=g.lairs.find(q=>q.r===r);const G=g.G;for(const d of [16,20,-16,-20,24]){const x=l.x+d,z=-(l.y+3);g.W.stream(x,z,true);g.W.flow(x,z);const p=g.W.near(x,z);if(p){G.x=p.x;G.z=p.z;g.W.flow(p.x,p.z);break}}G.y=g.W.height(G.x,G.z);g.RM.region(true)}",reg)
            print('==',key,*g.ev(J,[key,reg]),sep='\n');print(g.ev(N),flush=True)
            g.ev(P,[key,0]);g.shot(f'/tmp/el-{key}.png')
    else:
        g.start(a,'hero');print('==',a,*g.ev(J,[a,None]),sep='\n');print(g.ev(N),flush=True);g.ev(P,[a,0]);g.shot(f'/tmp/el-{a}.png')
print(g.er[:4]);g.b.close()
