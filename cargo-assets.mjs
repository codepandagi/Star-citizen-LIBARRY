import fs from 'node:fs';import path from 'node:path';
export function cargoAsset(root,req,res,u){
 if(u.pathname==='/cargo'){res.writeHead(302,{Location:'/cargo/'+u.search});res.end();return true;}
 if(!u.pathname.startsWith('/cargo/'))return false;
 const base=path.resolve(root,'public/cargo'),relative=decodeURIComponent(u.pathname.slice(7))||'index.html',file=path.resolve(base,relative);
 const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json'};
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return true;}
 res.writeHead(200,{'Content-Type':(types[path.extname(file)]||'application/octet-stream')+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);return true;
}
