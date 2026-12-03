"""Build dated, exact upgrade pairs from archived community CCU watch tables.
Accept only rows with an explicit minimum upgrade cost matching the listed source.
Never substitute standalone-WB prices, resale asks or an ingestion date for sale evidence.
"""
from pathlib import Path
from urllib.parse import urlsplit
import json,re,hashlib,sqlite3
from wb_history_supplements import sync

ROOT=Path(__file__).resolve().parent
DIR=ROOT/'sources/wb-history-review-20261103'
# Resolve exact current identities from the same local catalog as the planner.
# Building the historical library must not depend on a running web server.
with sqlite3.connect(f'file:{ROOT / "storage/library.sqlite"}?mode=ro',uri=True) as db:
 catalog=json.loads(db.execute('SELECT value FROM ccu WHERE key=?',('catalog',)).fetchone()[0])
CHECKED='2026-11-04'
ACQUIRED='2026-11-03'
WINDOW_START='2023-11-04'
REVIEW_METHOD='2026-11-03 取得的公开线程摘录逐段归属及算术审计；2026-11-04 直连原线程返回403，未宣称重新下载或数据更新时间。'
def key(s):return re.sub(r'[^a-z0-9]','',s.lower())
names={key(s['name']):s for s in catalog['ships']}
aliases={'MSR':'Mercury','Mercury Star Runner':'Mercury','Spirit C1':'C1 Spirit','Spirit A1':'A1 Spirit','Banu MerchantMan':'Merchantman','BMM':'Merchantman','Constellation Taurus':'Constellation Mk IV Taurus','Constellation Andromeda':'Constellation Mk IV Andromeda','Constellation Aquila':'Constellation Mk IV Aquila','Khartu-Al':'Khartu-al','Terrapin Medic':'Terrapin Medic','Razor EX':'Razor EX','F7C Hornet':'F7C Hornet Mk I','F7C Hornet Wildfire':'F7C Hornet Wildfire Mk I','F7C-R Hornet Tracker':'F7C-R Hornet Tracker Mk I','F7C-M Super Hornet':'F7C-M Super Hornet Mk I','L21 Wolf':'L-21 Wolf','L-21 Wolf':'L-21 Wolf','Mole':'MOLE','Golem Ox':'Golem OX','Banu Defender':'Defender','Pirate Gladius':'Gladius Pirate Edition'}
for a,b in aliases.items():
 if key(b) in names:names[key(a)]=names[key(b)]
events=[('iae2023-search.txt',2023,11,'IAE 2953','https://testsquadron.com/threads/iae-2953-wb-ccu-watch.20705/'),('iae2024-search.txt',2024,11,'IAE 2954','https://testsquadron.com/threads/iae-2954-wb-ccu-watch.21503/'),('iae2025-search.txt',2025,11,'IAE 2955','https://testsquadron.com/threads/iae-2955-wb-ccu-watch.21888/'),('test-event-search.txt',2026,5,'DefenceCon 2956','https://testsquadron.com/threads/i-l-w-drake-defence-con-2956-wb-ccu-watch.22038/')]
offers=[];issues=[];seen=set()
def issue(data):
 if data not in issues:issues.append(data)
for filename,year,month,event,url in events:
 # Search extracts can return different portions of the same forum thread.
 # Accept each extract only when its own heading identifies this exact thread.
 chunks=(DIR/filename).read_text(encoding='utf-8').split('\n--------------------------------------------------------------------------------')
 texts=[]
 for chunk in chunks:
  heading=chunk.strip().splitlines()[0] if chunk.strip() else ''
  links=re.findall(r'https://[^\s)]+',heading)
  if any(urlsplit(link).hostname==urlsplit(url).hostname and urlsplit(link).path.rstrip('/')==urlsplit(url).path.rstrip('/') for link in links):texts.append(chunk)
 text='\n'.join(texts)
 # A row starts with a day and has separate normal, WB and savings columns.
 lines=text.splitlines()
 for i,line in enumerate(lines):
  cells=line.replace('~~','').split('|')
  if len(cells)<6 or not re.match(r'^\s*\d+(?:st|nd|rd|th)',cells[0]) or not all(re.match(r'^\s*\$\d',c) for c in cells[2:5]):continue
  block=[line];j=i+1
  while j<len(lines) and (lines[j].replace('~~','').startswith('$') or re.match(r'^\d+%|^\d+\.\d+%',lines[j])):block.append(lines[j]);j+=1
  c='\n'.join(block).replace('~~','').split('|')
  if len(c)!=8:continue
  expired='~~' in line.split('|')[0]
  # A crossed-out date denotes an expired daily sale in these tables. A
  # crossed-out price without that marker may be a correction: quarantine it.
  if not expired and any('~~' in part for part in '\n'.join(block).split('|')[1:7]):
   issue({'event':event,'target':c[1].strip(),'reason':'crossed-out price or endpoint requires manual correction review'});continue
  # BIS packages carry a specific edition. Do not silently turn that package
  # into a quote for the base model when no exact edition exists locally.
  if 'BIS' in c[0] or '(BIS)' in c[1]:
   issue({'event':event,'target':c[1].strip(),'reason':'BIS edition is not an exact current catalog identity'});continue
  target=names.get(key(c[1].strip()))
  if not target:issue({'event':event,'target':c[1].strip(),'reason':'exact model alias missing'});continue
  day=int(re.search(r'\d+',c[0]).group());m=12 if month==11 and day<=5 else month
  date=f'{year}-{m:02d}-{day:02d}'
  if not WINDOW_START<=date<=CHECKED:continue
  normal=float(re.search(r'\$([\d.]+)',c[2]).group(1));wb=float(re.search(r'\$([\d.]+)',c[3]).group(1))
  groups=re.findall(r'\$([\d.]+)\s*\(([^)]+)\)\s*-?\s*([^\n]+)',c[5])
  fees=[float(x) for x in re.findall(r'\$([\d.]+)',c[6])]
  if len(groups)!=len(fees):issue({'event':event,'date':date,'target':target['name'],'reason':'source groups and quoted minimum fees differ'});continue
  for (value,availability,group),fee in zip(groups,fees):
   value=float(value)
   if abs(wb-value-fee)>.001 or not 0<fee<normal-value:issue({'event':event,'date':date,'target':target['name'],'reason':'quoted upgrade arithmetic mismatch'});continue
   for raw in group.split(','):
    source=names.get(key(raw.strip()))
    if not source:issue({'event':event,'source':raw.strip(),'reason':'exact model alias missing'});continue
    # Historical package endpoints must still ascend under the present catalog.
    if not 0<source['msrp']<target['msrp']<1000:continue
    marker=(str(source['id']),str(target['id']),date,fee)
    if marker in seen:continue
    seen.add(marker);ident='wb-'+hashlib.sha256('|'.join(map(str,marker)).encode()).hexdigest()[:18]
    offers.append({'id':ident,'from':str(source['id']),'to':str(target['id']),'from_name':source['name'],'to_name':target['name'],'kind':'history','type':'WB','isUpgrade':True,'price':fee,'quantity':24,'currency':'USD','taxIncluded':False,'sale_date':date,'date_basis':'community_daily_ccu_watch','history_expired':expired,'from_msrp_at_sale':value,'to_msrp_at_sale':normal,'wb_upgrade_value_at_sale':wb,'source':'TEST Squadron / FZD & Brictoria · '+event,'source_url':url,'verification':'community_documented','acquired_at':ACQUIRED,'checked_at':CHECKED,'evidence_file':'sources/wb-history-review-20261103/'+filename,'evidence_row':'\n'.join(block),'availableNow':False,'conditions':'历史活动原售价，非当前可购买承诺；WB 需新资金，历史包须另行取得。'})
out={'schema':1,'window':{'start':WINDOW_START,'end':CHECKED},'acquired_at':ACQUIRED,'checked_at':CHECKED,'review_method':REVIEW_METHOD,'scope':'逐日活动表中明确列出的准确起点、终点和最低升级费用；未声称三年全量覆盖。','offers':sorted(offers,key=lambda r:(r['sale_date'],r['from'],r['to'])),'pending':issues}
print(json.dumps(sync(ROOT,rebuilt=out,catalog=catalog),ensure_ascii=True))
