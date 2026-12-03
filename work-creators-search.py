import json,urllib.request,urllib.parse,pathlib
url='https://api.bilibili.com/x/web-interface/search/type?search_type=bili_user&keyword='+urllib.parse.quote('星际快报')
try:
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'}),timeout=15) as r:x=json.load(r)
 pathlib.Path('sources/creators/search-news.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
 print(x.get('code'),[(a.get('mid'),a.get('uname'),a.get('upic')) for a in x.get('data',{}).get('result',[])][:8])
except Exception as e:print(e)
