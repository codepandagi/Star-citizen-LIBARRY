"""Import the eight user-supplied KITSUNE guide images without cropping author marks."""
from PIL import Image
from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parent
names=['5c21f59a8f693a339fb67a6501e79c60.jpg','e2304d89a91db97fd2f5208f28be796b.jpg','006d0ba9fe4a7a4351b674c7b3b636cb.jpg','ca48e845167ac54325ae63ca673467ab.jpg','dcfe2813108499217b1eb70faafdab13.jpg','54c3a9018c132c276637cfeaf1b6e496.jpg','99ee4822ae482a9118980049ec0c4470.jpg','44e679cada1572a2084b30a383fd892c.jpg']
labels=['exchange-01-intro','exchange-02-map','exchange-03-ships','exchange-04-large','exchange-05-other','exchange-06-other','material-01','material-02']
captions=['兑换清单 01 · 阅前须知与前置任务','兑换清单 02 · 百货地图','兑换清单 03 · 维克洛载具','兑换清单 04 · 大型载具与特殊兑换','兑换清单 05 · 维克洛其他兑换','兑换清单 06 · 维克洛其他兑换（续）','材料清单 01 · 材料与获取方式','材料清单 02 · 材料与获取方式（续）']
images=[];report=[]
for i,(name,label,caption) in enumerate(zip(names,labels,captions)):
 source=Path('C:/Users/x2/Desktop')/name
 stem='wikelo-'+label
 dest=root/'public/guides'/f'{stem}.webp';preview=dest.with_name(stem+'-preview.webp')
 with Image.open(source) as opened:
  image=opened.convert('RGB');width,height=image.size
  image.save(dest,'WEBP',quality=95,method=6)
  image.thumbnail((1440,100000),Image.Resampling.LANCZOS);image.save(preview,'WEBP',quality=88,method=6)
 version='4.10.2' if i<6 else '4.10 LIVE'
 meta={'src':'/guides/'+dest.name,'preview':'/guides/'+preview.name,'width':width,'height':height,'source_url':'https://www.kitsuneint.com/guides','source_filename':name,'original_filename':name,'page':i+1,'caption':caption,'page_version':version}
 if i>=6:meta['data_origin']='图内说明：Alpha 4.10.0 PTU 12456044，86个巴努收集任务数据；页标题为4.10 LIVE。'
 images.append(meta);report.append({'file':str(dest.relative_to(root)).replace('\\','/'),'bytes':dest.stat().st_size,'preview_file':str(preview.relative_to(root)).replace('\\','/'),'preview_bytes':preview.stat().st_size,'width':width,'height':height,'source_filename':name,'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'page_version':version})
 print(dest.name,width,height,dest.stat().st_size,preview.stat().st_size,flush=True)
# Read immediately before writing so changes to other records by the root task survive.
 catalogfile=root/'public/guides/catalog.json';catalog=json.loads(catalogfile.read_text(encoding='utf-8'))
 guide=next(g for g in catalog['guides'] if g['id']=='banu-checklist')
 guide.update(title='维克洛兑换与材料清单',title_en='Wikelo Exchanges and Materials Checklist',summary='按顺序查看六页4.10.2兑换清单与两页4.10 LIVE材料清单，包含前置任务、百货地图、载具兑换和材料获取途径。材料图注明数据采自4.10.0 PTU 12456044，实际要求以当前游戏任务界面为准。',author='KitsuneTvT / KITSUNE 泛星际报',version='4.10.2 / 4.10 LIVE',checked_at='2026-10-26',images=images,tags=['维克洛','巴努','兑换清单','材料获取','任务奖励','mission'],readme=['兑换图集按作者页码01—06排序，材料图集按作者页码01—02排序。','兑换图标注4.10.2；材料图页标题标注4.10 LIVE，图内说明采集自Alpha 4.10.0 PTU 12456044的86个收集任务。不同版本信息不合并推断。','保留原图完整分辨率、作者署名和图内说明；页面名称使用“维克洛”，原图中的“巴努”标题保持原样。','点击攻略图可按原尺寸放大、缩小与滚动阅读，具体兑换条件和材料来源以当前游戏版本为准。'])
 catalogfile.write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
 (root/'work/wikelo-user-guide-import-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
