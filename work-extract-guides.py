from html.parser import HTMLParser
import pathlib,json,urllib.request
class Parse(HTMLParser):
 def __init__(self):super().__init__();self.images=[];self.links=[];self.info={}
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag in ['wix-image','wow-image']:
   try:self.info=json.loads(a.get('data-image-info','{}')).get('imageData',{})
   except:self.info={}
  if tag=='img': self.images.append({'alt':a.get('alt',''),'src':a.get('src'),'uri':self.info.get('uri'),'width':self.info.get('width'),'height':self.info.get('height')})
  if tag=='a' and 'static.wixstatic.com/media/' in a.get('href',''):self.links.append(a['href'])
 def handle_endtag(self,tag):
  if tag in ['wix-image','wow-image']:self.info={}
root=pathlib.Path('.');out=root/'sources/guides';out.mkdir(exist_ok=True)
for name in ['guides','wiki','news']:
 url='https://www.kitsuneint.com/'+name
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=30) as r:s=r.read().decode('utf-8')
  (out/(name+'.html')).write_text(s,encoding='utf-8');p=Parse();p.feed(s)
  data={'images':p.images,'links':list(dict.fromkeys(p.links))};(out/(name+'-images.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
  print(name,json.dumps(data,ensure_ascii=False),flush=True)
 except Exception as e:print(name,str(e),flush=True)
