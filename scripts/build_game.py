import base64,re,subprocess,gzip,lzma,os
def lz(f):
    r=gzip.open(A+f).read();return f'lzma:{len(r)}:'+base64.b64encode(lzma.compress(r,format=lzma.FORMAT_ALONE,preset=9|lzma.PRESET_EXTREME)).decode()
A='game/assets/';b=lambda f:base64.b64encode(open(A+f,'rb').read()).decode();t=lambda f:open(A+f).read()
subprocess.run('npx esbuild game/src/game.js --bundle --minify --format=iife --outfile=work/game.js --log-level=warning',shell=True,check=True)
D=[];s=lambda i,v:D.append(f'<script type="text/plain" id="{i}">{v}</script>')
s('icons',t('icons.json'));s('thumbs',t('thumbs.json'));s('models',t('models.json'));s('sounds-i',t('sounds.json'));s('sounds-b',b('sounds.bin.gz'))
for m in('lumbridge','falador','wilderness','godwars','fightcave'):s('map-'+m,t(m+'.json'));s('map-'+m+'-b',lz(m+'.bin.gz'));s('mini-'+m,'data:image/png;base64,'+b(m+'-mini.png'))
s('mini-open','data:image/png;base64,'+b('open-mini.png'))
h=open('game/page.html').read()
for k,v in (('__P12__',b('p12.woff2')),('__B12__',b('b12.woff2')),('__Q8__',b('q8.woff2')),('__DATA__','\n'.join(D)),('__JS__',open('work/game.js').read().replace('</script','<\\/script'))):h=h.replace(k,v)
open('out/Old-School-Survivors.html','w').write(h);print(len(h)/1e6,'MB')

assert len(h.encode())<17*2**20;os.makedirs('out/web',exist_ok=True);import shutil;[shutil.copytree(m,d+m,dirs_exist_ok=True) for d in('out/','out/web/') for m in('music','voices','sounds')];[shutil.copy(A+f,d+'sounds/') for d in('out/','out/web/') for f in('sounds.bin.gz','sounds.json','p12.woff2','b12.woff2','q8.woff2')];open('out/web/index.html','w').write(h)
