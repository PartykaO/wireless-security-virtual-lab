"""Інструкції до всіх робіт одним файлом: guide/how*.webp і stand/how-data.js → illustrated-guide.pdf
Запуск із кореня репозиторію: python3 tools/pdf.py [en]. Потрібні node, playwright із Chromium і Pillow.
З ключем en бере знімки й тексти з теки en (спершу node i18n/build.js) і пише en/illustrated-guide.pdf."""
import json,subprocess,os,sys,shutil,html,threading,http.server,functools
from PIL import Image
from playwright.sync_api import sync_playwright
EN='en' in sys.argv[1:];ROOT=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/..');SUB='en/wireless/' if EN else 'wireless/';R=ROOT+'/'+SUB
X=dict(h='Instructions for the Ten Labs',s='Wireless Communication Technologies and Their Security',b='Olha Partyka, Department of Information Protection, Lviv Polytechnic National University. Version 4.2, January 2027',i='Each lab takes about 30 minutes and has the same stages: predict, measure, analyze, defend, conclude. The result is one TXT report for the VNS.',t=('Lab','Instrument','Question'),l='Lab',o='The labs open in a browser:',d='There is nothing to install. All data are simulated from the variant number. The screenshots show demonstration variant 99; the numbers in your variant are different.',r='Instrument',p='Open the lab',a='Screenshot of the bench',f='Wireless Labs, instructions',au='Olha Partyka',mb='MB') if EN else dict(h='Інструкції до десяти лабораторних робіт',s='Технології бездротового зв’язку та їх захист',b='Ольга Партика, кафедра захисту інформації, Львівська політехніка. Версія 4.2, січень 2027 року',i='Кожна робота триває близько 30 хвилин і має однакові етапи: прогноз, вимір, аналіз, захист, висновок. Результат – один протокол TXT для ВНС.',t=('Робота','Прилад','Запитання'),l='ЛР',o='Лабораторія відкривається у браузері:',d='Встановлювати нічого не потрібно. Усі дані змодельовано за номером варіанта. На знімках демонстраційний варіант 99, у вашому варіанті числа інші.',r='Прилад',p='Відкрити роботу',a='Знімок стенда',f='Інструкції до лабораторних робіт, ТБЗЗ',au='Ольга Партика',mb='МБ')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
SRV=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT));SRV.handle_error=lambda *a:None;threading.Thread(target=SRV.serve_forever,daemon=True).start()
T=R+'_pdf/';shutil.rmtree(T,ignore_errors=True);os.makedirs(T)
D=json.loads(subprocess.check_output(['node','-e',f"require('{R}stand/how-data.js');console.log(JSON.stringify({{H:globalThis.HOW,L:require('{R}stand/catalog.js').L}}))"]))
H,L=D['H'],D['L'];e=html.escape
def img(id,w=1330):
    im=Image.open(R+'guide/'+id+'.webp').convert('RGB')
    if im.size[0]>w:im=im.resize((w,round(im.size[1]*w/im.size[0])),Image.LANCZOS)
    im.save(T+id+'.jpg','JPEG',quality=78,optimize=True,progressive=True,subsampling=0);return f'<img src="_pdf/{id}.jpg" width="{im.size[0]}" height="{im.size[1]}" alt="{X["a"]}">'
marks=lambda m:'<ol>'+''.join(f'<li><b>{i+1}</b><span>{e(x)}</span></li>' for i,x in enumerate(m))+'</ol>'
step=lambda x,id,num='':f'<section class="st"><h3>{num and f"<i>{num}</i>"}{e(x["t"])}</h3><p>{e(x["p"])}</p><div class="r">{img(id)}{marks(x["m"])}</div></section>'
wide=lambda x,id:f'<section class="st w"><h2>{e(x["t"])}</h2><p>{e(x["p"])}</p>{img(id,1700)}{marks(x["m"])}'+(f'<p>{e(x["x"])}</p>' if x.get('x') else '')+'</section>'
U='https://partykao.github.io/wireless-security-virtual-lab/'+('en/wireless/' if EN else 'wireless/')
low=lambda t:t if t[:1].isdigit() or t[1:2].isupper() or t[:3]=='Wi-' else t[0].lower()+t[1:]
peaks='<svg viewBox="0 0 68 60" width="92"><path d="M3 48h11l5-9 5 9h6l9-41 10 41h5l4-13 5 13h3" fill="none" stroke="#ffd60a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M3 57h62" stroke="#6c7882" stroke-width="3"/></svg>'
B=[f'''<header><div class="lg">{peaks}</div><h1>{X['h']}</h1><p class="su">{X['s']}</p><p class="byl">{X['b']}</p></header>
<div class="in"><p>{X['i']}</p>
<table><colgroup><col style="width:60mm"><col style="width:37mm"><col></colgroup><tr>{''.join('<th>'+t+'</th>' for t in X['t'])}</tr>'''+''.join(f'<tr><td><a href="#l{x["n"]}">{X["l"]} {x["n"]}. {e(x["t"])}</a></td><td>{e(x["rig"])}</td><td>{e(x["q"])}</td></tr>' for x in L)+f'''</table>
<p>{X['o']} <a href="{U}labs.html">{U[8:]}labs.html</a>. {X['d']}</p></div>''',wide(H['start'],'how-start')]
for x in L:
    n=x['n'];B.append(f'<section class="lab"><div class="lh" id="l{n}"><h2>{X["l"]} {n}. {e(x["t"])}</h2><p>{e(x["q"])}</p><p class="m">{X["r"]}: {e(low(x["rig"]))}. {e(x["lec"])}. <a href="{U}stand.html?lab={n}">{X["p"]}</a></p></div>'+''.join(step(s,f'how{n}-{i+1}',str(i+1)) for i,s in enumerate(H[str(n)]))+'</section>')
B.append(wide(H['end'],'how-end'))
C='''@page{size:A4;margin:15mm 16mm 17mm}*{box-sizing:border-box}html{background:#fff}body{margin:0;font:10.6pt/1.5 Golos,sans-serif;color:#10161b;background:#fff}
h1,h2,h3{font-family:Sofia,sans-serif;font-weight:700;line-height:1.08;margin:0;text-wrap:balance}a{color:#0b46c9}p{margin:5pt 0 0}
header{background:#10161b;color:#fff;margin:0;padding:10mm 12mm 8mm;border-radius:2mm}header .lg{float:right;margin:-1mm 0 0 8mm}header h1{font-size:38pt;max-width:130mm;color:#fff}.su{font-size:14pt;color:#c4ced6;margin-top:4mm}
.in{padding-top:5mm}table{width:100%;border-collapse:collapse;margin:4mm 0 4mm;font-size:9.8pt;table-layout:fixed}th{text-align:left;font-weight:500;color:#51606c;border-bottom:1.2pt solid #10161b;padding:3pt 8pt 3pt 0}td{padding:4pt 8pt 4pt 0;border-bottom:.6pt solid #c8d0d6;vertical-align:top}td a{text-decoration:none;color:#10161b;font-weight:600}
.byl{margin-top:3mm;color:#c4ced6;font-size:10pt}
.st{break-inside:avoid;padding-top:4.5mm}.st h3{font-size:17pt}.st h3 i{font-style:normal;color:#1a5cff;margin-right:3mm}
.r{display:grid;grid-template-columns:107mm 1fr;gap:6mm;margin-top:2.6mm;align-items:start}img{width:100%;height:auto;display:block;border:.6pt solid #c8d0d6}
ol{list-style:none;margin:0;padding:0}li{display:grid;grid-template-columns:6mm 1fr;gap:2mm;margin:0 0 2.2mm;line-height:1.35;font-size:10pt}li b{width:5.4mm;height:5.4mm;border-radius:50%;background:#1a5cff;color:#fff;font:700 9.5pt/5.4mm Sofia,sans-serif;text-align:center}
.w{break-before:page;padding-top:0}.w h2{font-size:26pt}.w img{margin:4mm 0 5mm}.w ol{columns:2;column-gap:8mm}.w li{break-inside:avoid}
.lab{break-before:page}.lh{border-bottom:1.6pt solid #10161b;padding-bottom:3mm}.lh h2{font-size:28pt}.lh p{font-size:12pt}.lh .m{font-size:10pt;color:#51606c;margin-top:2pt}'''
open(R+'_pdf.html','w',encoding='utf-8').write('<!doctype html><html lang="'+('en' if EN else 'uk')+'"><head><meta charset="utf-8"><title>'+X['h']+'. '+X['s']+'</title><meta name="author" content="'+X['au']+'"><link rel="stylesheet" href="stand/stand.css"><style>'+C+'</style></head><body>'+''.join(B)+'</body></html>')
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.goto(f'http://127.0.0.1:{SRV.server_port}/{SUB}_pdf.html');pg.emulate_media(media='screen');pg.add_style_tag(content='html,body{display:block!important;height:auto!important;min-height:0!important;overflow:visible!important}body>*{display:block!important}header{height:auto!important}');pg.evaluate('document.fonts.ready');pg.wait_for_timeout(600)
    foot='<div style="width:100%;font:7.5pt Arial,sans-serif;color:#51606c;padding:0 16mm;display:flex;justify-content:space-between"><span>'+X['f']+'</span><span class="pageNumber"></span></div>'
    pg.pdf(path=R+'illustrated-guide.pdf',format='A4',print_background=True,display_header_footer=True,header_template='<span></span>',footer_template=foot,margin={'top':'15mm','bottom':'17mm','left':'16mm','right':'16mm'},tagged=True,outline=True);b.close()
shutil.rmtree(T);os.remove(R+'_pdf.html');print(os.path.getsize(R+'illustrated-guide.pdf')/1e6,X['mb'])
