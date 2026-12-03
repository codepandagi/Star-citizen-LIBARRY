import json, urllib.request, pathlib,concurrent.futures,io,argparse
from datetime import datetime,timezone,timedelta
parser=argparse.ArgumentParser();parser.add_argument("--refresh",action="store_true");args=parser.parse_args()
from PIL import Image,ImageOps
root=pathlib.Path('.');out=root/'public/creators';out.mkdir(exist_ok=True)
catalog_file=root/'public/creators/catalog.json'
catalog=json.loads(catalog_file.read_text(encoding='utf-8'))
mids=[int(c['mid']) for c in catalog['creators'] if c.get('authorized_updates')]
def get(mid):
 file=root/f'sources/creators/card-{mid}.json'
 if args.refresh or not file.exists():
  req=urllib.request.Request(f'https://api.bilibili.com/x/web-interface/card?mid={mid}',headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'})
  with urllib.request.urlopen(req,timeout=20) as r:x=json.load(r)
  file.write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
 x=json.loads(file.read_text(encoding='utf-8'));card=x['data']['card'];face=card['face']
 with urllib.request.urlopen(urllib.request.Request(face,headers={'User-Agent':'Mozilla/5.0'}),timeout=20) as r:image=Image.open(io.BytesIO(r.read())).convert('RGB')
 image=ImageOps.fit(image,(160,160));image.save(out/f'avatar-{mid}.webp','WEBP',quality=88)
 return {'mid':str(mid),'name':card['name'],'avatar':f'/creators/avatar-{mid}.webp','avatar_source':face,'home':f'https://space.bilibili.com/{mid}','evidence':f'https://api.bilibili.com/x/web-interface/card?mid={mid}'}
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:profiles=list(pool.map(get,mids))
(root/'sources/creators/verified-profiles.json').write_text(json.dumps(profiles,ensure_ascii=False,indent=2),encoding='utf-8')
for p in profiles:print(p['mid'],p['name'],flush=True)

for creator in catalog["creators"]:
 if not creator.get("authorized_updates"): continue
 p=next(p for p in profiles if p["mid"]==creator["mid"])
 creator.update(p)
catalog["checked_date"]=datetime.now(timezone(timedelta(hours=8))).date().isoformat()
catalog_file.write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding="utf-8")
