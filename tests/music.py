# the music maker: grid, playing, every instrument, recording in time, song files, and the game playing the song
# python3 tests/music.py page | game   (after scripts/build_game.py; pictures in /tmp/mu-*.png)
import sys,threading,http.server,functools,glob
from playwright.sync_api import sync_playwright
which=sys.argv[1]
H=functools.partial(type('H',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory='out/web');s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{s.server_port}/'
p=sync_playwright().start();exe=(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome')or[None])[0]
b=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
bad=0
def ok(n,v,x=''):
    global bad;bad+=not v;print('ok  ' if v else 'FAIL',n,x,flush=True)
def page(c,u):
    g=c.new_page();g.er=[];g.set_default_timeout(20000);g.on('pageerror',lambda e:g.er.append(str(e)+(e.stack or '')[:200]));g.on('console',lambda m:g.er.append(m.text[:200]) if m.type=='error' and 'favicon' not in m.text+str(m.location) else None);g.goto(u);return g
# the microphone hears exactly what the page plays: then a recording has to fall on top of the song
LOOP="""navigator.mediaDevices.getUserMedia=async()=>{const A=__mu.AC,d=A.createMediaStreamDestination();window.__mic=d;const c=AudioNode.prototype.connect;if(!window.__ln){window.__ln=1;AudioNode.prototype.connect=function(n,...a){if(n===A.destination&&this instanceof DynamicsCompressorNode)c.call(this,window.__mic);return c.call(this,n,...a);};}return d.stream;}"""
c=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True,permissions=['microphone']);g=page(c,U+'sounds/music.html');ev=g.evaluate;g.wait_for_function('()=>__mu.ready');msg=lambda:g.inner_text('#msg')
if which=='page':
    ok('a first song is there',ev('()=>SONG.filled(__mu.s.parts[0])&&__mu.s.order.length')==8);g.screenshot(path='/tmp/mu-desk.png',full_page=True)
    g.locator('#starts button',has_text='Empty').click();n=lambda k:ev(f"()=>__mu.s.parts[__mu.cur].{k}.length")
    cv=g.locator('canvas.grid').nth(1);cv.scroll_into_view_if_needed();bx=cv.bounding_box();cw=(bx['width']-44)/16;X=lambda x:bx['x']+42+(x+.5)*cw;Y=lambda y:bx['y']+2+28*(y+.5)
    g.mouse.click(X(2),Y(5));ok('tap puts a note',ev('()=>__mu.s.parts[0].m.join()')=='6,2,1',ev('()=>__mu.s.parts[0].m.join()'))
    g.mouse.move(X(8),Y(3));g.mouse.down();g.mouse.move(X(11),Y(3),steps=4);g.mouse.up();ok('drag makes it long',ev('()=>__mu.s.parts[0].m[1].join()')=='8,8,4');g.mouse.click(X(9),Y(3));ok('tap takes it away',n('m')==1);g.click('#undo');ok('undo',n('m')==2)
    cv.focus();[g.keyboard.press('ArrowRight') for _ in range(5)];g.keyboard.press('Enter');ok('works with keys',n('m')==3);g.click('#undo')
    d=g.locator('canvas.grid').nth(0);d.evaluate('e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-300)');q=d.bounding_box();dw=(q['width']-92)/16;g.mouse.move(q['x']+90+dw*.5,q['y']+16);g.mouse.down();g.mouse.move(q['x']+90+dw*3.5,q['y']+16,steps=6);g.mouse.up();ok('drag paints drums',ev('()=>__mu.s.parts[0].d[0].join("")')=='1111000000000000')
    R=ev("""async()=>{const o=[],pk=r=>r?Math.max(FX.peak(r.ch[0]),FX.peak(r.ch[1])):0,t0=performance.now();for(const k of 'dbcm')for(const i in SONG.TRACKS[k].inst){const s=SONG.empty();for(const t in s.tracks)s.tracks[t].off=t!==k;s.tracks[k].inst=i;const P=s.parts[0];P.d.forEach((r,y)=>r[y*2]=1);for(const t of 'bcm')P[t].push([0,0,4],[SONG.TRACKS[t].rows-1,6,8]);const r=await SONG.render(s);if(!(pk(r)>.2&&pk(r)<=1)||[...r.ch[0]].some(v=>!Number.isFinite(v)))o.push([k,i,pk(r)]);}
      // is a held A really an A? counted from how often the wave comes back
      const tune=[];for(const [k,i] of [['m','flute'],['m','lute'],['m','chip'],['b','pluck'],['m','horn'],['b','deep']]){const s=SONG.empty();s.root=9;s.hall=0;for(const t in s.tracks)s.tracks[t].off=t!==k;s.tracks[k].inst=i;s.parts[0][k].push([0,0,8]);const r=await SONG.render(s),x=r.ch[0],f=440*2**((SONG.midi(s,k,0)-69)/12),a=9000,N=6000;let best=0,bl=0;const T=44100/f;for(let l=Math.floor(T*.9);l<T*1.1;l+=1){let v=0,e=1e-9,h=1e-9;for(let j=0;j<N;j++){v+=x[a+j]*x[a+j+l];e+=x[a+j]**2;h+=x[a+j+l]**2;}v/=Math.sqrt(e*h);if(v>best){best=v;bl=l;}}tune.push([k+i,+(1200*Math.log2(T/bl)).toFixed(0),+best.toFixed(2),+T.toFixed(0)]);}
      const big=[];for(const m in SONG.STARTS)for(let i=0;i<3;i++){const s=SONG.start(m,SONG.empty()),t=performance.now(),r=await SONG.render(s);big.push([m,Math.round(performance.now()-t),+pk(r).toFixed(2),+r.sec.toFixed(1)]);if(JSON.stringify(SONG.tidy(JSON.parse(JSON.stringify(s))).parts)!==JSON.stringify(s.parts))o.push('tidy changes '+m);const x=r.ch[0],n=x.length,j=Math.abs(x[0]-x[n-1]);if(j>.25)o.push(['seam',m,j]);}
      SONG.tidy({parts:[{d:5,b:[[99,0,1],'x']}],order:['a',99],tracks:{b:{inst:'__proto__'}}});return {o,tune,big}}""")
    ok('every instrument and start sounds',not R['o'],R['o']);ok('in tune',all(abs(t[1])<=1200/t[3]+3 and t[2]>.7 for t in R['tune']),R['tune']);print('     making a song (ms, peak, seconds)',R['big'][::3])
    g.locator('#starts button',has_text='Boss fight').click();g.wait_for_timeout(900);ok('plays',ev('()=>!!__mu.play&&__mu.play.at?.[3]>=0'));g.screenshot(path='/tmp/mu-play.png');g.click('#go');ok('stops',ev('()=>!__mu.play'))
    # recording, aligned
    g.locator('#starts button',has_text='Village').click();g.click('#go');ev("()=>{"+LOOP+"}");g.click('#over');g.wait_for_function('()=>__mu.rec&&__mu.play?.at?.[3]===12',timeout=20000);g.screenshot(path='/tmp/mu-rec.png');g.wait_for_timeout(2500);g.click('#over');g.wait_for_function('()=>__mu.s.takes.length===1');g.wait_for_timeout(300)
    r=ev("""async()=>{const s=__mu.s,k=s.takes[0],A=__mu.AC,q=SONG.tidy(s);q.takes=[];q.hall=s.hall;const r=await SONG.render(q,k.sr),env=x=>{const o=[];for(let i=0;i+44<x.length;i+=44){let v=0;for(let j=0;j<44;j++)v+=Math.abs(x[i+j]);o.push(v);}return o.map((v,i)=>Math.max(0,v-(o[i-1]??0)));},a=env(k.raw),m=env(r.ch[0].map((v,i)=>v+r.ch[1][i]));let b=-1,at=0;for(let l=-200;l<=200;l++){let v=0;for(let i=300;i<Math.min(a.length,m.length)-300;i++)v+=a[i]*m[i+l];if(v>b){b=v;at=l;}}return {off:at*44/k.sr*1000,lag:1000*((A.outputLatency||0)+(A.baseLatency||0)+.03),sec:k.raw.length/k.sr}}""")
    # the browser takes about 20 ms to hand the sound over, which a real microphone also has
    ok('the recording is on the beat',-5<r['lag']-r['off']<35,r);g.click('#go')
    g.locator('.take select').first.select_option('hall');g.wait_for_timeout(500);ok('an effect on it',ev("()=>__mu.s.takes[0].fx")=='hall')
    with g.expect_download() as d:g.click('#save')
    d.value.save_as('/tmp/mu-song.zip');import zipfile;z=zipfile.ZipFile('/tmp/mu-song.zip');ok('song file',z.testzip() is None and len(z.namelist())==3,z.namelist())
    g.wait_for_timeout(600);g.reload();g.wait_for_function('()=>__mu.ready');ok('still there after a reload',ev("()=>__mu.s.takes.length===1&&__mu.s.takes[0].raw.length>1000&&__mu.s.takes[0].fx")=='hall')
    c2=b.new_context(viewport={'width':412,'height':860},has_touch=True,is_mobile=True,device_scale_factor=2);m=page(c2,U+'sounds/music.html');m.wait_for_function('()=>__mu.ready');m.set_input_files('#open','/tmp/mu-song.zip');m.wait_for_function("()=>document.querySelector('#msg').textContent.startsWith('Opened')");ok('opens on a phone',m.evaluate('()=>__mu.s.takes.length')==1)
    ok('phone: nothing sticks out',m.evaluate("()=>document.documentElement.scrollWidth<=innerWidth"),m.evaluate("()=>[document.documentElement.scrollWidth,innerWidth]"));v=m.evaluate("()=>JSON.stringify(__mu.s.parts[__mu.cur].d)");cn=m.locator('canvas.grid').nth(0);cn.scroll_into_view_if_needed();cn.tap(position={'x':200,'y':16});ok('phone: tap works',m.evaluate("()=>JSON.stringify(__mu.s.parts[__mu.cur].d)")!=v);m.wait_for_timeout(5500);m.screenshot(path='/tmp/mu-phone.png',full_page=True)
    m.set_input_files('#open','/tmp/mu-desk.png');m.wait_for_function("()=>document.querySelector('#msg').textContent.includes('not a song file')");ok('a wrong file is refused',True);ok('no errors',not g.er and not m.er,g.er[:3]+m.er[:3])
else:
    use=lambda i:(g.locator('#uses .use').nth(i).locator('button').first.click(),g.wait_for_function("()=>document.querySelector('#msg').textContent.startsWith('Done')"),ev("()=>document.querySelector('#msg').textContent=''"))
    use(0);use(1);t=page(c,U);t.set_default_timeout(90000);t.wait_for_function("()=>document.querySelector('#play')");t.mouse.click(5,5)
    W="""()=>{window.__n??=[];return 1}""";t.close()
    t=c.new_page();t.er=[];t.set_default_timeout(90000);t.on('pageerror',lambda e:t.er.append(str(e)));t.add_init_script("window.__test=true;Element.prototype.requestPointerLock=function(){return Promise.reject(new Error('stub'))};const s=AudioBufferSourceNode.prototype.start,e=AudioBufferSourceNode.prototype.stop,p=Audio.prototype.play;window.__l=[];window.__a=[];AudioBufferSourceNode.prototype.start=function(...a){if(this.loop)__l.push(this);return s.apply(this,a)};AudioBufferSourceNode.prototype.stop=function(...a){this.off=1;return e.apply(this,a)};HTMLMediaElement.prototype.play=function(){if(this.src.includes('/music/'))__a.push(this.src);return p.call(this)}")
    t.goto(U);t.wait_for_function('window.__g');t.mouse.click(5,5);t.wait_for_function('()=>__l.length>0');D=ev("()=>SONG.length(__mu.s)");L=t.evaluate("()=>__l.map(q=>q.buffer.duration)");ok('the menu plays the own song',abs(L[0]-D)<.02,[L,D]);ok('not the old one',t.evaluate("()=>__a.length")==0)
    t.evaluate("()=>{__g.start('lumbridge','hero')}");t.wait_for_function("()=>__g.mode==='play'");t.wait_for_function('()=>__l.length>1&&__l[0].off',timeout=60000);ok('a stage goes on to the next own song',True)
    g.bring_to_front();g.locator('#uses .use').nth(1).locator('button').nth(1).click();g.wait_for_timeout(500);t.bring_to_front();t.wait_for_function("()=>__a.some(q=>q.includes('drive'))",timeout=60000);ok('removed: the game plays its own music again',t.evaluate("()=>__l.every(q=>q.off)"))
    ok('no errors',not g.er and not t.er,g.er[:3]+t.er[:3])
b.close();sys.exit(bad>0)
