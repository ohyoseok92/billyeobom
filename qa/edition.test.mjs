import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
import {play} from '../dist/play.js';
import {app,loader} from '../server.mjs';
const get=file=>readFile(new URL('../dist/'+file,import.meta.url),'utf8');
const edition=JSON.parse(await get('edition.json'));
test('initial HTML, share tags, links and consistent weekly data',async()=>{
 const pages=['index.html',...play.map(p=>'play-'+p.id+'.html'),'demo/index.html'];
 const map=await get('sitemap.xml');
 const titles=new Set();
 for(const file of pages){
  const html=await get(file);
  assert(!html.match(/noindex|<!--(rows|meta|date|id)-->|�/i));
  const href=html.match(/rel="canonical" href="([^"]+)"/)[1];
  titles.add(html.match(/<title>([^<]*)<\/title>/)[1]);
  assert(map.includes('<loc>'+href+'</loc>'));
  assert(html.includes('name="description"'));assert(html.includes('property="og:image"'));
  assert(html.includes('출처: GenRank.com'));
  if(!file.startsWith('demo/')){
   assert(html.includes(edition.week));
   const expected=file==='index.html'?play:play.filter(p=>file==='play-'+p.id+'.html');
   assert.equal(html.split('<article>').length-1,expected.length+1);
   for(const p of expected){
    const item=edition.picks.find(x=>x.id===p.id);
    assert(html.includes(p.title));
    if(item)assert(html.includes('AI 언급 '+item.rank+'위'));
   }
  }
 }
 assert.equal(titles.size,pages.length);
});
test('video content type, byte-range seeking and Korean captions',async()=>{
 const server=app(loader()).listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  const movie=await fetch(origin+'/demo/billyeobom.mp4',{headers:{Range:'bytes=0-15'}});
  assert.equal(movie.status,206);assert.equal(movie.headers.get('content-type'),'video/mp4');
  assert.equal((await movie.arrayBuffer()).byteLength,16);
  const captions=await (await fetch(origin+'/demo/ko.vtt')).text();
  assert.equal(captions.split('-->').length-1,9);
  assert((await (await fetch(origin+'/demo/')).text()).includes('<video'));
 }finally{server.close()}
});
