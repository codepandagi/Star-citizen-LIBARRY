from html.parser import HTMLParser
import json,pathlib,re,urllib.request
class Parse(HTMLParser):
 def __init__(self):super().__init__();self.link='';self.rows=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a':self.link=a.get('href','')
  if tag=='img' and 'static.wixstatic.com/media/' in a.get('src',''):
   self.rows.append({'alt':a.get('alt',''),'image':a['src'].split('/v1/')[0],'article':self.link})
 def handle_endtag(self,tag):
  if tag=='a':self.link=''
for name in ['guides','wiki','news']:
 p=Parse();p.feed(pathlib.Path(f'sources/guides/{name}.html').read_text(encoding='utf-8'));pathlib.Path(f'sources/guides/{name}-links.json').write_text(json.dumps(p.rows,ensure_ascii=False,indent=2),encoding='utf-8');print(name,[(i,x['alt'],x['article'])for i,x in enumerate(p.rows)],flush=True)
url='https://api.bilibili.com/x/polymer/web-dynamic/v1/detail?id=1237547074961014793&features=itemOpusStyle'
try:
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'}),timeout=20)as r:x=json.load(r)
 pathlib.Path('sources/guides/opus-sample.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8');print('OPUS',x.get('code'),str(x.get('data',{}))[:300])
except Exception as e:print('OPUS',str(e))
