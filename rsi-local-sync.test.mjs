import assert from 'node:assert/strict';
import http from 'node:http';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import {createServer} from './server.mjs';

const path='/api/rsi/local-sync';
const origin='http://127.0.0.1:8080';
const source='b'.repeat(64);
const startRoute=path+'?source='+source;
const chromeUA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/148.0.0.0 Safari/537.36';
const edgeUA=chromeUA+' Edg/148.0.0.0';
const snapshot={
 schema:1,bookmark_version:6,source:'RSI My Hangar',complete:true,bay:'all',bays:['hangar','buyback'],
 account_hash:'a'.repeat(64),checked_at:'2026-11-08T10:00:00Z',
 rows:[{bay:'hangar',id:'1',title:'Upgrade - A to B'},{bay:'buyback',id:'2',title:'Upgrade - B to C'}]
};

async function fixture(t,reader){
 const server=createServer(undefined,{rsiLocalSync:reader});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
 return (route,method='GET',overrides={},body)=>{
  const headers={host:'127.0.0.1:8080','sec-fetch-site':'same-origin','x-dsa-rsi-sync':'1','user-agent':edgeUA,...overrides};
  if(method==='POST'&&!('origin' in headers))headers.origin=origin;
  return new Promise((resolve,reject)=>{
   const req=http.request({host:'127.0.0.1',port:server.address().port,path:route,method,headers},res=>{
    let raw='';
    res.setEncoding('utf8');
    res.on('data',chunk=>{raw+=chunk;});
    res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data:JSON.parse(raw)}));
    res.on('error',reject);
   });
   req.on('error',reject);
   req.end(body);
  });
 };
}

test('只有启用的本地 DSA 同源页面能创建读取任务',async t=>{
 let starts=0;
 const request=await fixture(t,async()=>{starts++;return snapshot;});
 const publicRequest=await fixture(t);
 assert.equal((await publicRequest(startRoute,'POST')).status,404);
 for(const headers of [
  {origin:'http://other.test'}, {origin:''}, {host:'other.test'}, {'sec-fetch-site':'cross-site'},
  {'x-dsa-rsi-sync':'0'}, {'x-forwarded-for':'192.0.2.1'}, {forwarded:'for=192.0.2.1'}
 ]){
  const denied=await request(startRoute,'POST',headers);
  assert.equal(denied.status,404,JSON.stringify(headers));
 }
 assert.equal((await request(startRoute,'POST',{'content-length':'2'},'{}')).status,400);
 assert.equal((await request(path,'POST')).status,400);
 assert.equal((await request(path+'?source=bad','POST')).status,400);
 for(const browser of [
  {'user-agent':'Mozilla/5.0 Firefox/145.0'},
  {'user-agent':chromeUA,'sec-ch-ua':'"Chromium";v="148", "Not_A Brand";v="99"'},
  {'user-agent':chromeUA+' OPR/131.0.0.0'}
 ]){
  assert.equal((await request(startRoute+'&browser=edge','POST',browser)).status,400);
 }
 assert.equal(starts,0);
});

test('从发起页面识别 Chrome，机库和回购完整时自动向原页交付一次',async t=>{
 let finish;
 const request=await fixture(t,({onStatus,source:marker,browser})=>{
  assert.equal(marker,source);
  assert.equal(browser,'chrome');
  onStatus('reading','正在读机库');
  return new Promise(resolve=>{finish=resolve;});
 });
 const started=await request(startRoute,'POST',{'user-agent':chromeUA,'sec-ch-ua':'"Chromium";v="148", "Google Chrome";v="148", "Not_A Brand";v="99"'});
 assert.equal(started.status,202);
 assert.equal(started.data.state,'waiting');
 assert.match(started.data.id,/^[a-f0-9]{64}$/);
 assert.notEqual(source,started.data.id);
 const route=path+'?id='+started.data.id;
 assert.equal((await request(startRoute,'POST')).status,409);
 assert.equal((await request(path+'?id='+('0'.repeat(64)))).status,404);
 assert.equal((await request(route,'GET',{origin:'http://other.test'})).status,404);
 assert.equal((await request(path+'?id='+source)).status,404);
 assert.ok((await request(path+'/scan?id='+started.data.id,'POST')).status>=400);
 assert.deepEqual((await request(route)).data,{state:'reading',message:'正在读机库'});
 finish(snapshot);
 const done=await request(route);
 assert.equal(done.headers['cache-control'],'no-store');
 assert.equal(done.data.state,'complete');
 assert.deepEqual(done.data.snapshot,snapshot);
 assert.equal((await request(route)).status,404);
});

test('取消中止任务，缺失回购的结果保持失败',async t=>{
 let active,finish;
 const request=await fixture(t,({signal,browser})=>{
  assert.equal(browser,'edge');
  active=signal;
  return new Promise(resolve=>{finish=resolve;});
 });
 const {data:{id}}=await request(startRoute,'POST');
 assert.equal((await request(path+'/cancel?id='+id,'POST')).data.state,'error');
 assert.equal(active.aborted,true);
 finish(snapshot);
 await wait(0);
 const cancelled=(await request(path+'?id='+id)).data;
 assert.match(cancelled.message,/取消/);
 assert(!('snapshot' in cancelled));
 const retry=await request(startRoute,'POST');
 assert.equal(retry.status,202);
 finish({...snapshot,bays:['hangar'],rows:snapshot.rows.slice(0,1)});
 const error=(await request(path+'?id='+retry.data.id)).data;
 assert.equal(error.state,'error');
 assert.match(error.message,/机库与回购/);
 assert(!('snapshot' in error));
});

test('已经登录时只发起一次，浏览器类别由请求标识识别',async t=>{
 let starts=0;
 const request=await fixture(t,async({browser})=>{
  starts++;
  assert.equal(browser,'edge');
  return snapshot;
 });
 const headers={'user-agent':chromeUA,'sec-ch-ua':'"Chromium";v="148", "Microsoft Edge";v="148", "Not_A Brand";v="99"'};
 const {status,data:{id}}=await request(startRoute+'&browser=chrome','POST',headers);
 assert.equal(status,202);
 const result=await request(path+'?id='+id);
 assert.equal(starts,1);
 assert.equal(result.data.state,'complete');
 assert.deepEqual(result.data.snapshot,snapshot);
});

test('只在当前浏览器缺少授权连接时提供首次设置提示',async t=>{
 const message='当前 Edge 没有可授权的连接。原库存已保留。';
 const code='RSI_BROWSER_AUTHORIZATION_UNAVAILABLE';
 const unavailable=await fixture(t,async()=>{throw Object.assign(Error(message),{code});});
 const denied=await fixture(t,async()=>{throw Error('用户拒绝授权。原库存已保留。');});
 const start=await unavailable(startRoute,'POST');
 assert.deepEqual((await unavailable(path+'?id='+start.data.id)).data,{state:'error',message,code});
 const declined=await denied(startRoute,'POST');
 assert.deepEqual((await denied(path+'?id='+declined.data.id)).data,{state:'error',message:'用户拒绝授权。原库存已保留。'});
});
