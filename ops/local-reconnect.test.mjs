import assert from 'node:assert/strict';
import {once} from 'node:events';
import {test} from 'node:test';
import {createLocalDashboard} from './local.mjs';

test('managed connection starts once, resumes read-only sync immediately, and never replays an uncertain action', async()=>{
 let offline=true,loseAction=false,phase='before';
 const actions=[],requests=[];
 const token='local-reconnect-test-only-secret';
 const fetchImpl=async(url,options={})=>{
  requests.push(url.pathname);
  assert.equal(options.headers.Authorization,'Bearer '+token);
  if(offline)throw Error('simulated network loss '+token);
  if(url.pathname==='/api/action'){
   actions.push(JSON.parse(options.body));
   if(loseAction)throw Error('simulated lost response '+token);
   return Response.json({accepted:true,id:1});
  }
  if(url.pathname==='/api/summary')return Response.json({scheduleEnabled:true,paused:false,marker:phase});
  if(url.pathname==='/api/activities')return Response.json({events:[],versions:[],coverage:[]});
  if(url.pathname==='/api/runs')return Response.json({items:[],earliestId:null,latestId:null,nextCursor:null});
  throw Error('Unexpected route '+url.pathname);
 };
 let callbacks,starts=0,stops=0,wakes=0;
 const guardState={state:'connecting',attempt:0,nextRetryAt:null};
 const local=createLocalDashboard({pollMinutes:60,remoteUrl:new URL('http://127.0.0.1:18092'),
  token,sshTunnel:{enabled:true},publicUrls:[]},{database:':memory:',fetchImpl,
  createTunnel:(config,options)=>{callbacks=options;return {start(){starts++;},stop(){stops++;},wake(){wakes++;},status:()=>({...guardState})};}});
 const ready=once(local.server,'listening');local.server.listen(0,'127.0.0.1');await ready;
 const origin='http://127.0.0.1:'+local.server.address().port;
 const get=async route=>(await fetch(origin+route)).json();
 const post=async(route,payload)=>(await fetch(origin+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(payload)})).json();
 try{
  local.startBackground();local.startBackground();await local.sync({force:true});
  assert.equal(starts,1);assert(wakes>0);
  const down=await get('/api/local-status');assert.equal(down.mode,'offline');assert.equal(down.connection.state,'connecting');
  offline=false;phase='recovered';guardState.state='connected';
  callbacks.onConnected();await local.sync({force:true});
  const connected=await get('/api/local-status');assert.equal(connected.mode,'connected');
  assert.equal((await get('/api/summary')).marker,'recovered');
  assert.equal((await get('/api/local-config')).autoReconnect,true);
  assert.doesNotMatch(JSON.stringify(connected),/local-reconnect-test-only-secret/);
  loseAction=true;
  assert.equal((await post('/api/action',{action:'run',kind:'health'})).error.code,'ACTION_UNCERTAIN');
  assert.equal(actions.length,1);
  const beforeDisconnect=await get('/api/local-status');
  guardState.state='retrying';callbacks.onDisconnected();
  const lost=await get('/api/local-status');assert.equal(lost.mode,'offline');
  assert.equal(lost.lastSyncAt,beforeDisconnect.lastSyncAt);assert.equal(lost.connection.state,'retrying');
  phase='after-second-recovery';guardState.state='connected';callbacks.onConnected();await local.sync({force:true});
  assert.equal((await get('/api/summary')).marker,phase);
  assert.equal(actions.length,1,'reconnecting must only re-read status, never replay an action');
  assert(requests.filter(route=>route==='/api/summary').length>=3);
 }finally{local.server.closeAllConnections();await new Promise(resolve=>local.server.close(resolve));await new Promise(resolve=>setImmediate(resolve));}
 assert.equal(stops,1);
});
