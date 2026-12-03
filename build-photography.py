import json, pathlib, urllib.request, concurrent.futures, io, re, argparse
from datetime import datetime, timezone
parser=argparse.ArgumentParser(); parser.add_argument("--refresh-index",action="store_true"); parser.add_argument("--refresh-images",action="store_true"); args=parser.parse_args()
from PIL import Image, ImageOps, ImageDraw
root=pathlib.Path('.'); original=root/'work/photo-originals'; original.mkdir(parents=True,exist_ok=True)
out=root/'public/photography'; out.mkdir(exist_ok=True)
index_file=root/'sources/photography/ImageInfo.json'
if args.refresh_index:
 with urllib.request.urlopen('https://lapernum.site/ImageInfo.json',timeout=30) as response: index_file.write_bytes(response.read())
raw=json.loads(index_file.read_text(encoding='utf-8'))['ImageInfo']
config=json.loads((root/'photography.config.json').read_text(encoding='utf-8'))
ids=list(range(len(raw)-1,-1,-1)) if config.get('include_all') else config['selected']
def process(index):
 x=raw[index]
 if not re.fullmatch(r'Star_Citizen_\d{5}',x['Name']): raise ValueError('Invalid source name')
 url='https://img.lapernum.site/jpg/'+x['Name']+'.jpg'; dest=original/(x['Name']+'.jpg')
 if args.refresh_images or not dest.exists():
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=40) as r: dest.write_bytes(r.read())
 image=ImageOps.exif_transpose(Image.open(dest)).convert('RGB'); w,h=image.size
 for suffix,maxw,quality in [('',3840,94),('-sm',640,76)]:
  im=image.copy(); im.thumbnail((maxw,maxw)); im.save(out/f'photo-{index:03}{suffix}.webp','WEBP',quality=quality,method=5)
 return {'id':index,'name':x['Name'],'date':x['DateModified'][:10],'year':x['DateModified'][:4],'width':w,'height':h,'ratio':round(w/h,5),'orientation':'portrait' if w<h else 'panorama' if w/h>=2.8 else 'landscape','src':f'/photography/photo-{index:03}.webp','thumb':f'/photography/photo-{index:03}-sm.webp','original':url,'url':f'https://lapernum.site/?targetId={index}'}
photos=[]; failures=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 futures={pool.submit(process,i):i for i in ids}
 for future in concurrent.futures.as_completed(futures):
  try: photos.append(future.result())
  except Exception as error: failures.append({'id':futures[future],'reason':str(error)})
  if (len(photos)+len(failures))%30==0:print('Processed',len(photos)+len(failures),'/',len(ids),flush=True)
photos.sort(key=lambda p:p['id'],reverse=True)
(root/'sources/photography/cache-report.json').write_text(json.dumps({'available':len(photos),'failed':failures},ensure_ascii=False,indent=2),encoding='utf-8')
catalog={'version':1,'author':'Bilibili 拉邦那Lapernum','source':'https://lapernum.site/','bilibili':'https://space.bilibili.com/57234212','usage':'著作权归原作者所有；请勿商用，使用时标明作者与原站链接。','index_count':len(raw),'photos':photos,'scenes':config['scenes'],'feature':config['feature'],'rotation':config.get('rotation',{}),'checked_at':datetime.now(timezone.utc).isoformat()}
(out/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf-8')
# A contact sheet for choosing suitable background compositions.
sheet=Image.new('RGB',(1200,((len(photos)+3)//4)*160),'#0b1420'); draw=ImageDraw.Draw(sheet)
for i,p in enumerate(photos):
 im=Image.open(out/f"photo-{p['id']:03}-sm.webp"); im=ImageOps.fit(im,(292,132)); x=(i%4)*300;y=(i//4)*160;sheet.paste(im,(x,y));draw.text((x+8,y+137),str(p['id'])+' / '+p['orientation'],fill='white')
sheet.save(root/'work/photography-contact.jpg')
print('Total assets bytes',sum(p.stat().st_size for p in out.iterdir()))

css_file=root/'public/photography.css'
css=css_file.read_text(encoding='utf-8')
scene_rules="/* SCENES-BEGIN */\nbody{--scene-image:url('/photography/photo-%03d.webp');background:#07101b}\n"%config['scenes']['home']
for view,photo_id in config['scenes'].items():
 if photo_id not in ids: raise ValueError('Scene must belong to selected local photos')
 scene_rules+="body[data-view=%s]{--scene-image:url('/photography/photo-%03d.webp')}\n"%(view,photo_id)
css=re.sub(r'/\* SCENES-BEGIN \*/.*?/\* SCENES-END \*/',scene_rules+'/* SCENES-END */',css,flags=re.S)
css_file.write_text(css,encoding='utf-8')
