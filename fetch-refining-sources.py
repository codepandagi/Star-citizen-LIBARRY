import urllib.request,pathlib,json,concurrent.futures
from html.parser import HTMLParser
root=pathlib.Path('sources/refining');root.mkdir(exist_ok=True)
urls={'uex-stations':'https://uexcorp.space/mining/refineries/','uex-methods':'https://uexcorp.space/mining/methods/','wiki-methods':'https://starcitizen.tools/Refining','scminer-stations':'https://scminer.rocks/data/refineries'}
class Tables(HTMLParser):
 def __init__(self):super().__init__();self.rows=[];self.row=None;self.cell=None;self.links=[];self.anchor=None
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='tr':self.row=[]
  if tag in ['td','th'] and self.row is not None:self.cell=''
  if tag=='a':self.anchor={'href':a.get('href'),'text':''}
 def handle_data(self,s):
  if self.cell is not None:self.cell+=s
  if self.anchor is not None:self.anchor['text']+=s
 def handle_endtag(self,tag):
  if tag in ['td','th'] and self.cell is not None:self.row.append(' '.join(self.cell.split()));self.cell=None
  if tag=='tr' and self.row:self.rows.append(self.row);self.row=None
  if tag=='a' and self.anchor:self.links.append(self.anchor);self.anchor=None
def fetch(k,u):
 try:
  with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=45) as r:html=r.read().decode('utf-8')
  (root/(k+'.html')).write_text(html,encoding='utf-8');p=Tables();p.feed(html);(root/(k+'.json')).write_text(json.dumps({'url':u,'rows':p.rows,'links':p.links},ensure_ascii=False,indent=2),encoding='utf-8');print(k,len(html),'chars',len(p.rows),'rows',flush=True)
 except Exception as e:print(k,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(lambda x:fetch(*x),urls.items()))
