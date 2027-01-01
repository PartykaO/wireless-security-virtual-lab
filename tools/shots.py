"""Знімки для покрокових інструкцій: guide/how*.webp і розміри у stand/how-data.js.
Запуск із кореня репозиторію: python3 tools/shots.py [start,end,1,…,10] [d|m|dm] [en]
d – комп'ютер, m – телефон, en – англійська версія: знімки йдуть в en/guide, розміри в i18n/how-size.json.
Потрібні playwright із Chromium і Pillow.
Стан приладу для кожного знімка описано в setups.js, місця номерів – у targets.js."""
import sys,json,io,os,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.abspath(D+'..');EN='en' in sys.argv[3:];OUT=ROOT+('/en/wireless/guide/' if EN else '/wireless/guide/')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
SRV=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT));SRV.handle_error=lambda *a:None;threading.Thread(target=SRV.serve_forever,daemon=True).start();BASE=f'http://127.0.0.1:{SRV.server_port}/'+('en/wireless/' if EN else 'wireless/')
S=open(D+'setups.js',encoding='utf-8').read();T=open(D+'targets.js',encoding='utf-8').read()
DEMO='Від 5 до 10 м рівень зменшився на 5,5 дБ: з −51,3 до −56,8 дБм. Запас на 40 м становить 12,4 дБ, але модель не враховує стін і людей.'
if EN:
    for x,y in(("'від'","'disconnection'"),('/^Профіль/','/^Profile/'),('Сузір’я','Constellation'),('Ганна','Hann'),(' кГц',' kHz'),(' мс',' ms'),('f:RSN: спосіб','f:RSN: authentication'),('f:Профіль','f:Profile'),('f:Лічильник','f:NWK frame counter')):
        assert x in S+T,x;S=S.replace(x,y);T=T.replace(x,y)
    DEMO='From 5 to 10 m the level dropped by 5.5 dB: from −51.3 to −56.8 dBm. The margin at 40 m is 12.4 dB, but the model does not account for walls and people.'
want=(sys.argv[1] if len(sys.argv)>1 else 'start,end,1,2,3,4,5,6,7,8,9,10').split(',');modes=sys.argv[2] if len(sys.argv)>2 else 'dm';sizes={}
def save(png,name,q):
    im=Image.open(io.BytesIO(png)).convert('RGB');im.save(OUT+name+'.webp','WEBP',quality=q,method=6);return im.size
def page(b,mode,h):
    vp={'width':1280,'height':h} if mode=='d' else {'width':390,'height':844}
    c=b.new_context(viewport=vp,device_scale_factor=1.5 if mode=='d' else 2,is_mobile=mode=='m',has_touch=mode=='m',locale='en-US' if EN else 'uk-UA',timezone_id='Europe/Kyiv',color_scheme='light');return c,c.new_page()
def ready(pg,n):
    pg.goto(f'{BASE}stand.html?lab={n}&v=99&tour=0');pg.wait_for_function('document.documentElement.dataset.ready==="1"');pg.add_script_tag(content=S);pg.add_script_tag(content=T);pg.add_style_tag(content='.toast,.rec.okd::after{display:none!important}*{caret-color:transparent!important}')
def crop(pg,mode,boxes,u):
    if mode=='m':
        H=pg.evaluate('document.documentElement.scrollHeight');y=max(0,u['y']-10);return {'x':0,'y':y,'width':390,'height':min(H,u['y']+u['h']+16)-y}
    r=pg.evaluate("s=>{const a=s.map(q=>document.querySelector('.'+q).getBoundingClientRect());return [Math.min(...a.map(r=>r.left)),Math.min(...a.map(r=>r.top)),Math.max(...a.map(r=>r.right)),Math.max(...a.map(r=>r.bottom))]}",boxes)
    return {'x':r[0],'y':r[1],'width':r[2]-r[0],'height':r[3]-r[1]}
with sync_playwright() as p:
    b=p.chromium.launch()
    for mode in modes:
        for w in want:
            if w in('start','end'):
                c,pg=page(b,mode,800);ready(pg,1)
                if w=='start':
                    pg.evaluate('RUN(1,0)');pg.wait_for_timeout(200)
                    u=pg.evaluate("MARK(innerWidth<700?['.phases','.brief',{s:[1,1,98,98]},'.soft','.knob','rec','log','.meter']:['.phases','.brief',{s:[1,1,98,98]},'.soft','.knob','rec','log','.meter'])")
                    box={'x':0,'y':0,'width':1280,'height':800} if mode=='d' else crop(pg,mode,[],u)
                else:
                    pg.evaluate("""async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),A=STAND,M=LABS[1].solve(99);for(const[k,x]of Object.entries(M.ans))A.S.ans[k]=x;A.go('measure');for(const r of M.rows){const{i,...x}=r;A.add(x)}await w(100);A.S.ans.text='@';A.go('conclude');await w(300);scrollTo(0,0)}""".replace('@',DEMO));pg.wait_for_timeout(200)
                    pg.add_style_tag(content='@media(max-width:700px){.rig,.log .rows{display:none!important}}');u=pg.evaluate("MARK([document.querySelector('.chips')?'.chips':'.vals','[data-q=text] textarea',[...document.querySelectorAll('.acts .btn')].length?'.acts .btn':'.acts','.meter .btn'])");box=crop(pg,mode,['task','rig','log'],u)
                sizes.setdefault('how-'+w,{})[mode]=save(pg.screenshot(clip=box,full_page=True),'how-'+w+('m' if mode=='m' else ''),80 if mode=='d' else 74);c.close();continue
            n=int(w);k=0
            while True:
                c,pg=page(b,mode,800);ready(pg,n)
                if not pg.evaluate(f'!!(SETUPS[{n}]||[])[{k}]'):c.close();break
                o=pg.evaluate(f'TG[{n}][{k}][1]')
                if mode=='d' and o.get('h'):pg.set_viewport_size({'width':1280,'height':o['h']});pg.wait_for_timeout(150)
                try:
                    pg.evaluate(f'RUN({n},{k})');pg.wait_for_timeout(150);(o.get('h'+mode) and pg.add_style_tag(content=o['h'+mode]+'{display:none!important}'));u=pg.evaluate(f'MARK(TG[{n}][{k}][0])');box=crop(pg,mode,o['b'],u);nm=f'how{n}-{k+1}'
                    sizes.setdefault(nm,{})[mode]=save(pg.screenshot(clip=box,full_page=True),nm+('m' if mode=='m' else ''),80 if mode=='d' else 74)
                except Exception as e:print('ПОМИЛКА',n,k,mode,str(e)[:400])
                c.close();k+=1
    b.close()
f=ROOT+'/wireless/stand/how-data.js';g=ROOT+'/i18n/how-size.json';t=open(f,encoding='utf-8').read();rx=r'/\*size\*/size:(.*?)/\*size\*/';old=json.load(open(g,encoding='utf-8')) if EN and os.path.exists(g) else json.loads(re.search(rx,t,re.S).group(1))
for k,v in sizes.items():
    z=old.get(k,[0,0,0,0]);d=v.get('d',z[:2]);m=v.get('m',z[2:]);old[k]=[*d,*m]
if EN:open(g,'w',encoding='utf-8').write(json.dumps(old,separators=(',',':')));print(len(sizes),'знімків оновлено, далі node i18n/build.js');sys.exit()
t=re.sub(rx,lambda _:'/*size*/size:'+json.dumps(old,separators=(',',':'))+'/*size*/',t,flags=re.S);open(f,'w',encoding='utf-8').write(t);print(len(sizes),'знімків оновлено')
