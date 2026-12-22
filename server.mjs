import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {current} from './refresh.mjs';
const files=new Map([['/','text/html'],['/index.html','text/html'],['/style.css','text/css'],['/app.js','text/javascript'],['/play.js','text/javascript'],['/train.svg','image/svg+xml'],['/edition.json','application/json']]);
export function loader({key,now=Date.now,request=fetch}={}){
 let data,expiry=0,inFlight;
 async function get(){
  if(!data)data={...JSON.parse(await readFile(new URL('dist/edition.json',import.meta.url),'utf8')),source:'edition'};
  if(key){
   try{data={...await current(key,request),source:'api'};expiry=now()+21600000}
   catch{data={...data,source:'backup'};expiry=now()+600000}
  }else expiry=now()+60000;
  return data;
 }
 return ()=>now()<expiry?Promise.resolve(data):(inFlight??=get().finally(()=>{inFlight=null}));
}
export function app(read=loader({key:process.env.GENRANK_API_KEY})){
 return createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  try{
   if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
   const path=new URL(req.url,'http://localhost').pathname;
   if(!files.has(path))return res.writeHead(404).end();
   const content=path==='/edition.json'?JSON.stringify(await read()):await readFile(new URL('dist'+(path==='/'?'/index.html':path),import.meta.url));
   res.writeHead(200,{'Content-Type':files.get(path)+'; charset=utf-8','Cache-Control':'no-cache'});
   res.end(content);
  }catch{res.writeHead(500).end()}
 });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=Number(process.env.PORT||3127),host=process.env.HOST||'127.0.0.1';
 const server=app();delete process.env.GENRANK_API_KEY;
 server.listen(port,host,()=>console.log('http://'+host+':'+port));
}
