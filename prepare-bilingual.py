import pathlib,re,json,sqlite3
root=pathlib.Path('.');out=root/'sources/i18n';out.mkdir(exist_ok=True)
db=sqlite3.connect('file:storage/library.sqlite?mode=ro',uri=True)
terms=set();names={};paragraphs=set()
pattern=re.compile(r'[\u3400-\u9fff]+(?:[ ·、（），：；！？。—/\-A-Za-z0-9%²³µ]+[\u3400-\u9fff]+)*')
def extract(text):
 for p in pattern.findall(text):
  p=p.strip()
  if len(p)>1: terms.add(p)
for f in list(pathlib.Path('public').glob('*.js'))+[pathlib.Path('public/index.html'),pathlib.Path('workshop-api.mjs')]+[pathlib.Path('public/'+x+'/catalog.json') for x in ['creators','guides']]+[pathlib.Path('public/wikelo-data.json'),pathlib.Path('public/refining-data.json')]:
 if f.exists():extract(f.read_text(encoding='utf-8'))
for slug,payload in db.execute("SELECT slug,payload FROM details WHERE kind IN ('items','ships')"):
 x=json.loads(payload);en=x.get('name') or x.get('n');zh=x.get('zh') or ''
 if en and (not re.search(r'[\u3400-\u9fff]',zh) or zh.startswith(en+' ·')):names[en]=None
 # Names have exact original-English counterparts and are handled by API localization.
 raw=x.get('raw') or {}; description=raw.get('description') or raw.get('description_data')
 if isinstance(description,dict):description=description.get('en_EN') or description.get('en_US')
 if not description or not isinstance(description,str) or re.search(r'[\u3400-\u9fff]',description):extract(x.get('desc') or '')
 # English raw descriptions remain source text; site prose uses the local dictionary.
for f in pathlib.Path('public').glob('*.json'):
 if f.stat().st_size<1000000:extract(f.read_text(encoding='utf-8'))
terms={p for t in terms for p in re.split('[。！？；，：]',t) if len(p.strip())>1}
(out/'en-terms.json').write_text(json.dumps(sorted(terms),ensure_ascii=False),encoding='utf-8')
(out/'zh-names.json').write_text(json.dumps(sorted(names),ensure_ascii=False),encoding='utf-8')
print('UI / content phrases',len(terms),'untranslated item names',len(names),flush=True)
for (payload,) in db.execute('SELECT payload FROM details LIMIT 1'):
 x=json.loads(payload);print('raw desc',str(x.get('raw',{}).get('description'))[:500],'desc data',str(x.get('raw',{}).get('description_data'))[:300],flush=True)
flow=pathlib.Path('sources/community/flow-bundle.txt').read_text(encoding='utf-8')
paths=sorted(set(re.findall(r'[^\s`"\']{0,60}(?:blueprint|crafting)[^\s`"\']{0,100}',flow,re.I)))
print('flow references',json.dumps(paths[:40],ensure_ascii=False),flush=True)
