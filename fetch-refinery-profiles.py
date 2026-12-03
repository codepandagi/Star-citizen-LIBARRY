import pathlib,json,urllib.request,concurrent.futures
from html.parser import HTMLParser
root=pathlib.Path('sources/refining');out=root/'scminer-profiles';out.mkdir(exist_ok=True)
links=json.loads((root/'scminer-stations.json').read_text(encoding='utf-8'))['links'];urls=list(dict.fromkeys(x['href'] for x in links if (x['href'] or '').startswith('/data/refineries/')))
class Text(HTMLParser):
 def __init__(self):super().__init__();self.text=[];self.skip=0
 def handle_starttag(self,t,a):
  if t in ['script','style']:self.skip+=1
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip=max(0,self.skip-1)
 def handle_data(self,s):
  if not self.skip and s.strip():self.text.append(s.strip())
def run(url):
 dest=out/(url.split('/')[-1]+'.json')
 if dest.exists():return
 try:
  with urllib.request.urlopen(urllib.request.Request('https://scminer.rocks'+url,headers={'User-Agent':'Mozilla/5.0'}),timeout=40) as r:h=r.read().decode('utf-8')
  p=Text();p.feed(h);dest.write_text(json.dumps({'url':'https://scminer.rocks'+url,'text':p.text},ensure_ascii=False,indent=2),encoding='utf-8');print(url,flush=True)
 except Exception as e:print('Failed',url,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(run,urls))
print('Profiles',len(list(out.glob('*.json'))),flush=True)
