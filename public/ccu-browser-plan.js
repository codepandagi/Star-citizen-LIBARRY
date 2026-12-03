async function readData(path){
 const response=await fetch(path);
 if(!response.ok)throw Error('规划资料暂不可用，请刷新后重试。');
 return response.json();
}

export function createBrowserPlanner(catalog){
 async function calculate(kind,input){
  // Only public reference data is fetched. The private input stays in the browser worker.
  const data=kind==='fleet'
   ?await Promise.all([readData('/api/ccu/fleet-evidence'),readData('/api/ccu/upgrade-observations').catch(()=>null)]).then(([{officialOffers,historicalOffers,flightMilestones},snapshot])=>({
    ships:catalog.ships,officialOffers:[...(officialOffers||[]),...(historicalOffers||[])],
    recentUpgradeOffers:(snapshot?.rows||[]).map(([from,to,type,price,sku,limitedTimeOffer,stock,checkedAt])=>({from,to,type,price,sku,
     limitedTimeOffer,stock,checked_at:checkedAt||snapshot.coverage?.originsCheckedAt?.[from]||snapshot.checkedAt,availableNow:true})),
    flightMilestones:flightMilestones?.ships||{}
   }))
   :{ships:catalog.ships,offers:input.includeMarket===false?[]:(await readData('/api/ccu/catalog?scope=offers')).offers};

  return new Promise((resolve,reject)=>{
   const worker=new Worker('/ccu-engine/worker.js',{type:'module'});
   const finish=(callback,value)=>{
    clearTimeout(timer);
    worker.terminate();
    callback(value);
   };
   const fail=()=>finish(reject,Error('浏览器内规划暂不可用，请刷新后重试。'));
   const timer=setTimeout(()=>finish(reject,Error('浏览器内规划超时，请缩小规划范围后重试。')),90000);
   worker.onmessage=({data})=>data.error?finish(reject,Error(data.error)):finish(resolve,data.result);
   worker.onerror=fail;
   worker.onmessageerror=fail;
   try{worker.postMessage({kind,catalog:data,input});}catch{fail();}
  });
 }
 return {single:input=>calculate('single',input),fleet:body=>calculate('fleet',JSON.parse(body))};
}
