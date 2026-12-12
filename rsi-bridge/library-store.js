// Public data only. Inventory, saved chains and player drafts live outside this database.
export async function openLibraryStore(factory=globalThis.indexedDB) {
  const db=await new Promise((resolve,reject)=>{
    const request=factory.open('dsa-public-library',1);
    request.onupgradeneeded=()=>{
      const db=request.result;
      db.createObjectStore('meta');
      db.createObjectStore('records',{keyPath:'key'});
      db.createObjectStore('images',{keyPath:'key'});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error('请关闭旧版本的扩展工作台后重试'));
  });
  db.onversionchange=()=>db.close();
  const names=['meta','records','images'];
  return {
    read(){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction(names,'readonly');
        const meta=tx.objectStore('meta').get('active'),records=tx.objectStore('records').getAll(),images=tx.objectStore('images').getAll();
        tx.oncomplete=()=>resolve({meta:meta.result,records:new Map(records.result.map(row=>[row.key,row.value])),images:new Map(images.result.map(row=>[row.key,row]))});
        tx.onabort=()=>reject(tx.error||Error('读取本地资料失败'));
      });
    },
    commit(expected,meta,records,images){
      return new Promise((resolve,reject)=>{
        const tx=db.transaction(names,'readwrite'),state=tx.objectStore('meta'),current=state.get('active');
        let conflict=false;
        current.onsuccess=()=>{
          if((current.result?.token??null)!==expected){conflict=true;tx.abort();return;}
          for(const [store,delta] of [['records',records],['images',images]]){
            const target=tx.objectStore(store);
            for(const key of delta.remove)target.delete(key);
            for(const row of delta.write)target.put(row);
          }
          state.put(meta,'active');
        };
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(conflict?Error('另一工作台已更新资料，请再检查一次'):tx.error||Error('浏览器无法保存资料'));
      });
    }
  };
}
