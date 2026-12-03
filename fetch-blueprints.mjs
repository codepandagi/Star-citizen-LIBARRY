import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync('sources/'+f,'utf8').replace(/^\uFEFF/,''));
const rows=[read('blueprints.json'),...Array.from({length:16},(_,i)=>read(`blueprints-${i+2}.json`))].flatMap(x=>x.data);
if(rows.length!==1617||new Set(rows.map(x=>x.uuid)).size!==1617)throw Error('配方分页不完整');
fs.mkdirSync('sources/blueprint-details',{recursive:true});let index=0,done=0,failed=0;
async function worker(){while(index<rows.length){const x=rows[index++],target=`sources/blueprint-details/${x.uuid}.json`;if(fs.existsSync(target)){done++;continue;}let ok=false;for(let attempt=0;attempt<3;attempt++){try{const r=await fetch(x.link,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(String(r.status));const data=await r.json();if(data.data?.uuid!==x.uuid)throw Error('错误配方');fs.writeFileSync(target,JSON.stringify(data));ok=true;break;}catch{await new Promise(r=>setTimeout(r,500*(attempt+1)));}}if(ok)done++;else failed++;if((done+failed)%100===0)console.log(`${done} completed, ${failed} failed / ${rows.length}`);}}
await Promise.all(Array.from({length:4},worker));console.log(JSON.stringify({total:rows.length,done,failed}));
