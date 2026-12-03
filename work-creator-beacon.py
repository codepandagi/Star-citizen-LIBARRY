import urllib.request,pathlib,io,json
from PIL import Image
url='https://img.lapernum.site/png/Star_Citizen_00300.png'
try:
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=30) as r:data=r.read()
 image=Image.open(io.BytesIO(data)).convert('RGB');size=image.size;image.thumbnail((1920,1920));image.save('public/creators/beacon.webp','WEBP',quality=86)
 pathlib.Path('sources/creators/beacon.json').write_text(json.dumps({'photo_id':300,'source':url,'url':'https://lapernum.site/?targetId=300','author':'Bilibili 拉邦那Lapernum','original_size':size,'local':'/creators/beacon.webp'},ensure_ascii=False,indent=2),encoding='utf-8')
 print('beacon',size,len(data))
except Exception as e: print(e)
