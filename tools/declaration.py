"""Декларація про ШІ одним аркушем: блок #ai головної сторінки → AI_Declaration.pdf і en/AI_Declaration.pdf
Запуск із кореня репозиторію після node i18n/build.js: python3 tools/declaration.py. Адреси в PDF – з rel="canonical". Потрібні playwright із Chromium і pypdf."""
import os,re,mimetypes
from playwright.sync_api import sync_playwright
from pypdf import PdfWriter
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/..')+'/'
with sync_playwright() as p:
    b=p.chromium.launch()
    for d in ('','en/'):
        u=re.search(r'rel="canonical" href="([^"]+)"',open(R+d+'index.html',encoding='utf-8').read())[1]; home=u[:len(u)-len(d)]
        x=b.new_context(service_workers='block'); g=x.new_page()
        def give(r):
            f=R+r.request.url.split('?')[0].split('#')[0][len(home):]; f+='index.html' if f.endswith('/') else ''
            r.fulfill(body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream') if os.path.isfile(f) else r.abort()
        g.route(home+'**',give); g.goto(u+'?print');  # інша адреса, щоб посилання на #ai стало зовнішнім
        g.evaluate('document.fonts.ready.then(()=>1)')
        g.evaluate("document.title=document.querySelector('#ai-title').textContent+' · Wireless Security Ranges'")
        g.pdf(path=R+d+'AI_Declaration.pdf',prefer_css_page_size=True,print_background=True,tagged=True); x.close()
        w=PdfWriter(clone_from=R+d+'AI_Declaration.pdf'); w.add_metadata({'/Author':'Olha Partyka' if d else 'Ольга Партика'}); w.write(R+d+'AI_Declaration.pdf'); print(d+'AI_Declaration.pdf',os.path.getsize(R+d+'AI_Declaration.pdf')//1000,'КБ')
    b.close()
