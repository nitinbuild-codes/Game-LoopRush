import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const name=decodeURIComponent(url.pathname)==='/'?'index.html':decodeURIComponent(url.pathname).slice(1);
  const file=path.resolve(root,name);
  if(!file.startsWith(path.resolve(root)+path.sep)||name.split(/[\\/]/).some(s=>s.startsWith('.'))){res.writeHead(403).end();return;}
  const body=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(body);
 }catch{res.writeHead(404).end('Not found');}
});
const port=Number(process.env.PORT)||4173;
function listen(candidate,lastCandidate=port+20){
 const onError=error=>{
  if(error.code==='EADDRINUSE'&&candidate<lastCandidate){listen(candidate+1,lastCandidate);return;}
  console.error('Could not start Loop Rush on ports '+port+'–'+lastCandidate+'. '+error.message);
  process.exitCode=1;
 };
 server.once('error',onError);
 server.listen(candidate,'127.0.0.1',()=>{
  server.removeListener('error',onError);
  console.log('Loop Rush: http://127.0.0.1:'+candidate);
 });
}
listen(port);

