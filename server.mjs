import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {current} from './refresh.mjs';
const files=new Map([['/','text/html'],['/index.html','text/html'],['/style.css','text/css'],['/app.js','text/javascript'],['/play.js','text/javascript'],['/train.svg','image/svg+xml'],['/edition.json','application/json']]);
for(const id of ['build','sound','read','rail','pretend','wheel','sort','balance'])files.set('/play-'+id+'.html','text/html');
for(const [path,mime] of [['/preview.png','image/png'],['/sitemap.xml','application/xml'],['/demo/index.html','text/html'],['/demo/ko.vtt','text/vtt'],['/demo/billyeobom.mp4','video/mp4']])files.set(path,mime);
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
   let path=new URL(req.url,'http://localhost').pathname;
   if(path==='/demo')return res.writeHead(301,{Location:'/demo/'}).end();
   if(path==='/demo/')path='/demo/index.html';
   if(path==='/demo/index.html')res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
   if(!files.has(path))return res.writeHead(404).end();
   const content=path==='/edition.json'?JSON.stringify(await read()):await readFile(new URL('dist'+(path==='/'?'/index.html':path),import.meta.url));
   if(path.endsWith('.mp4')){
    const h={'Content-Type':'video/mp4','Accept-Ranges':'bytes'};
    const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
    if(m){
     const start=Number(m[1]),end=Math.min(content.length-1,Number(m[2]||content.length-1));
     if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+content.length}).end();
     return res.writeHead(206,{...h,'Content-Range':'bytes '+start+'-'+end+'/'+content.length,'Content-Length':end-start+1}).end(content.subarray(start,end+1));
    }
    return res.writeHead(200,{...h,'Content-Length':content.length}).end(content);
   }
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
