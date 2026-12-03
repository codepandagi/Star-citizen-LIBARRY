import urllib.request,re,pathlib,concurrent.futures
urls=['https://www.bilibili.com/video/BV1w4pveQELK/','https://www.bilibili.com/video/BV1br4EzHEDs/','https://lapernum.site/','https://kitsuneint.com/']
def get(url):
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
  with urllib.request.urlopen(req,timeout=25) as r:s=r.read().decode('utf-8')
  pathlib.Path('sources/creators/'+('lapernum' if 'lapernum' in url else 'kitsune' if 'kitsune' in url else url.split('/')[4])+'.html').write_text(s,encoding='utf-8')
  print(url,'links',list(dict.fromkeys(re.findall(r'(?:https?:)?//(?:space|live)\.bilibili\.com/\d+',s)))[:15], 'owners',re.findall(r'"owner":\{.{0,250}',s)[:1],flush=True)
 except Exception as e: print(url,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as p:list(p.map(get,urls))
