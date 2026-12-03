import pathlib,json,urllib.request,urllib.parse,concurrent.futures,time,threading
root=pathlib.Path('sources/i18n');lock=threading.Lock();cachefile=root/'translation-cache.json';cache=json.loads(cachefile.read_text(encoding='utf-8')) if cachefile.exists() else {}
jobs=[]
for filename,sl,tl in [('en-terms.json','zh-CN','en'),('zh-names.json','en','zh-CN')]:
 vals=json.loads((root/filename).read_text(encoding='utf-8'));group=[];size=0
 for text in vals:
  if sl+'|'+text in cache:continue
  if size+len(text)>1500 or len(group)>=25:
   jobs.append((sl,tl,group));group=[];size=0
  group.append(text);size+=len(text)
 if group:jobs.append((sl,tl,group))
print('translation batches',len(jobs),'cached',len(cache),flush=True)
def translate(sl,tl,text):
 data=urllib.parse.urlencode({'client':'gtx','sl':sl,'tl':tl,'dt':'t','q':text}).encode()
 # A simple public text endpoint; no account or site-private data is used.
 url='https://translate.googleapis.com/translate_a/single?'+data.decode()
 for attempt in range(4):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'DSA-Translation-Catalog/1.0'}),timeout=35) as r:x=json.load(r)
   return ''.join(p[0] or '' for p in x[0])
  except Exception:
   if attempt==3:raise
   time.sleep(1+attempt*2)
def run(job):
 sl,tl,words=job
 try:
  result=translate(sl,tl,'\n'.join(words)).split('\n')
  if len(result)!=len(words):result=[translate(sl,tl,t) for t in words]
  with lock:
   for a,b in zip(words,result):
    if b.strip():cache[sl+'|'+a]=b.strip()
   cachefile.write_text(json.dumps(cache,ensure_ascii=False),encoding='utf-8')
  return len(words)
 except Exception as ex:print('failed',sl,len(words),str(ex),flush=True);return 0
done=0
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 for i,n in enumerate(pool.map(run,jobs)):
  done+=n
  if i%10==0:print('batches',i+1,'/',len(jobs),'phrases',done,flush=True)
print('translated',len(cache),flush=True)
