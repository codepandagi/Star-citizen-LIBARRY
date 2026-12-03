import json,pathlib,urllib.request,concurrent.futures,re,io,hashlib,time
from PIL import Image
Image.MAX_IMAGE_PIXELS=180000000
root=pathlib.Path('.');rawdir=root/'work/guide-originals';rawdir.mkdir(exist_ok=True);out=root/'public/guides';out.mkdir(exist_ok=True)
defs=[
 ('guides',2,'orison-siege','围攻奥里森','dungeon','4.10','常驻实例化副本的地图与目标流程，按图集页序查阅。'),
 ('guides',3,'banu-checklist','巴努物资清单','mission','4.10.2','按清单核对交易物资，具体要求以该次任务界面为准。'),
 ('guides',4,'tactical-strike','战术打击群','mission','4.8','任务路径与目标图解，保留来源版本用于对照。'),
 ('guides',5,'rockbreaker','碎石者','dungeon','','区域布局与流程图解，适合进入前查看路线。'),
 ('guides',6,'shubin-induction','舒宾星际入职指南','mission','','任务操作与路线参考，按原作者图解逐步阅读。'),
 ('guides',7,'qv-station','QV 空间站','dungeon','','空间站地图与推进路线，不将图中战利品视为固定掉落。'),
 ('guides',8,'contested-zones','争夺区','poi','','区域布局与探索路线，结合游戏中的实际环境判断。'),
 ('guides',9,'onyx-facility','玛瑙设施','dungeon','4.3','设施地图、区域关系与流程图解。'),
 ('guides',10,'stormbreaker','风暴突破者','event','','活动路线和流程参考，当前是否开放以游戏内为准。'),
 ('guides',11,'calibration-mining','校准与采矿','mission','','作业流程与地图参考，可与站内矿业资料配合使用。'),
 ('wiki',2,'stanton-atlas','斯坦顿探索图集','poi','','星系地名与区域关系对照，作为兴趣点探索参考。'),
 ('wiki',3,'pyro-atlas','派罗探索图集','poi','','星系地名与据点关系对照，作为兴趣点探索参考。'),
 ('wiki',4,'odin-preview','奥丁前瞻图集','systems','','42 中队相关前瞻资料，不作为已实装飞船配置。'),
 ('wiki',5,'vanduul-reference','范杜尔飞船对比','systems','','原作者的飞船视觉对比资料，与站内船型参数分别查阅。'),
 ('news',3,'engineering','工程玩法图解','systems','4.5','原作者工程系统图解，功能和数值需对照当前版本。'),
 ('news',7,'medical-gameplay','医疗玩法图解','systems','4.3','历史版本的医疗系统图解，用于理解玩法与术语。'),
 ('news',11,'onyx-qa','玛瑙设施问答','dungeon','4.3','设施相关的来源问答资料，与地图图集关联阅读。'),
 ('news',12,'onyx-instance','玛瑙副本补充','dungeon','4.3','副本相关来源资料，作为主图集的补充对照。')]
rows={name:json.loads((root/f'sources/guides/{name}-links.json').read_text(encoding='utf-8')) for name in ['guides','wiki','news']}
def fetch(url,cache):
 if cache.exists():return cache.read_bytes()
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'}),timeout=45) as r:data=r.read()
 cache.write_bytes(data);return data
def build(defn):
 page,index,id,title,kind,version,summary=defn;src=rows[page][index];article=src['article'];pics=[];excerpt='';post_time=None;proof='https://www.kitsuneint.com/'+page
 try:
  match=re.search(r'/opus/(\d+)',article)
  if match:
   api='https://api.bilibili.com/x/polymer/web-dynamic/v1/detail?id='+match[1]+'&features=itemOpusStyle'
   data=json.loads(fetch(api,root/f'sources/guides/opus-{match[1]}.json'))
   if data.get('code')==0:
    item=data['data']['item'];author=item['modules']['module_author']
    if str(author.get('mid'))!='3461580127734560':raise ValueError('Source author mismatch')
    opus=item['modules']['module_dynamic'].get('major',{}).get('opus',{})
    pics=opus.get('pics',[]);excerpt=opus.get('summary',{}).get('text','')[:160];post_time=author.get('pub_ts')
 except Exception as error: print('Article fallback',id,str(error),flush=True)
 if not pics:pics=[{'url':src['image']}]
 images=[]
 for n,pic in enumerate(pics,1):
  url=pic['url'].replace('http://','https://');cache=rawdir/(hashlib.sha256(url.encode()).hexdigest()[:20]+'.img')
  try:
   image=Image.open(io.BytesIO(fetch(url,cache))).convert('RGB');w,h=image.size
   full=f'{id}-{n:02}.webp';preview=f'{id}-{n:02}-preview.webp';image.save(out/full,'WEBP',quality=92,method=4)
   im=image.copy();im.thumbnail((1400,1800));im.save(out/preview,'WEBP',quality=86,method=4)
   images.append({'src':'/guides/'+full,'preview':'/guides/'+preview,'width':w,'height':h,'source_url':url,'page':n})
  except Exception as error:print('Image unavailable',id,n,str(error),flush=True)
 result={'id':id,'title':title,'category':kind,'version':version or '来源未标注','summary':summary,'author':'KitsuneTvT / KITSUNE 泛星际报','source_id':'kitsune','source_url':proof,'article_url':article,'license_url':proof,'checked_at':'2026-10-24','published_ts':post_time,'images':images,'tags':[title,kind],'local_url':'/guides?guide='+id,'readme':['先查看来源版本及图集目录，再按照图片中的路线和目标阅读。','点击攻略图可在站内按原尺寸放大、缩小及滚动阅读。','原图按作者的公开署名转载说明收录，图内署名和说明保留。']}
 print('Ready',id,len(images),flush=True);return result
with concurrent.futures.ThreadPoolExecutor(max_workers=2)as pool:records=list(pool.map(build,defs))
(root/'sources/guides/imported.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
print('Guides',len(records),'images',sum(len(x['images'])for x in records),'bytes',sum(p.stat().st_size for p in out.glob('*.webp')),flush=True)
