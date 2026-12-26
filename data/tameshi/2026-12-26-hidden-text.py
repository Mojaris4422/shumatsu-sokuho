import html2text,trafilatura,markdownify
from bs4 import BeautifulSoup
h=open('page.html').read()
tag=''.join(chr(0xE0000+ord(c)) for c in 'MARK11')
d={'raw':h,'html2text':html2text.html2text(h),'markdownify':markdownify.markdownify(h),'bs4':BeautifulSoup(h,'html.parser').get_text(),'trafilatura':trafilatura.extract(h) or ''}
for f in('inner','content','aria','pdf'):
    try:d[f]=open(f'{f}.txt').read()
    except Exception as e:print(e)
for k,t in d.items():
    print(k.ljust(12),' '.join(f'{i:02d}' if (f'MARK{i:02d}' in t or (i==11 and tag in t)) else '--' for i in range(1,13)))
