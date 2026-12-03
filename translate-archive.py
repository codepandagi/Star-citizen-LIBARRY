import pathlib,json,urllib.request,urllib.parse,time,re
root=pathlib.Path('sources/i18n');target=root/'archive-translations.json';cached=json.loads(target.read_text(encoding='utf-8')) if target.exists() else {};words=[x for x in json.loads((root/'archive-phrases.json').read_text(encoding='utf-8')) if x not in cached];jobs=[];batch=[];size=0
for text in words:
 if size+len(text)>1200 or len(batch)>=15:jobs.append(batch);batch=[];size=0
 batch.append(text);size+=len(text)
if batch:jobs.append(batch)
print('archive batches',len(jobs),'phrases',len(words),flush=True)
for i,group in enumerate(jobs):
 q='\n[DSA]\n'.join(x.replace('\n',' ') for x in group);url='https://translate.googleapis.com/translate_a/single?'+urllib.parse.urlencode({'client':'gtx','sl':'en','tl':'zh-CN','dt':'t','q':q})
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=20) as response:data=json.load(response)
  result=''.join(s[0] or '' for s in data[0]);parts=re.split(r'\s*\[\s*DSA\s*\]\s*',result,flags=re.I)
  if len(parts)!=len(group):print('separator mismatch',i,flush=True);continue
  for text,translated in zip(group,parts):
   if translated.strip():cached[text]=translated.strip()
  target.write_text(json.dumps(cached,ensure_ascii=False),encoding='utf-8')
  if i%10==0:print('progress',i+1,'/',len(jobs),'cached',len(cached),flush=True)
 except Exception as e:
  print('stopped, prior cache preserved',type(e).__name__,str(e),flush=True);break
 time.sleep(.4)
print('archive translations',len(cached),flush=True)
