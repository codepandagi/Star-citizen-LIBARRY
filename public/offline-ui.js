export async function installOfflineUI(){
 try{
  const config=await(await fetch('/api/config')).json();
  if(!config.offline)return;
  document.body.classList.add('offline-edition');
  for(const link of document.querySelectorAll('a[href^="https://"]')){
   link.title='外部网站，需要联网打开';
  }
 }catch{}
}
