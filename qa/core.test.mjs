import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {select,category,current} from '../refresh.mjs';
import {loader,app} from '../server.mjs';
import {play,filter,lookup,memo} from '../dist/play.js';
const sample={category:{key:category},week_start:'2026-12-20',rankings:[{name:'레고 시티',rank:1},{name:'레고',rank:3},{name:'레고 듀플로',rank:5},{name:'브리오',rank:7}]};
test('keeps first exact entry per play idea',()=>{
 assert.deepEqual(select(sample).picks,[{id:'build',name:'레고',rank:3},{id:'rail',name:'브리오',rank:7}]);
 assert.throws(()=>select({...sample,rankings:sample.rankings.slice(0,1)}));
});
test('rejects other categories and invalid editions',()=>{
 for(const bad of [{category:{}},{rankings:null},{week_start:'2026-02-30'},{week_start:[]}])assert.throws(()=>select({...sample,...bad}));
});
test('request coalescing, age and outage',async()=>{
 let tick=0,calls=0;
 const read=loader({key:'fixture',now:()=>tick,request:async(url,o)=>{
  assert.equal(o.headers.Authorization,'Bearer fixture');assert.equal(o.redirect,'error');
  assert.equal(url,'https://www.genrank.com/api/v2/categories/products-baby-toys/rankings?language=ko&limit=50');
  return ++calls===1?Response.json(sample):new Response('',{status:429});
 }});
 await Promise.all([read(),read()]);assert.equal(calls,1);
 assert.equal((await read()).source,'api');tick+=21600001;
 const backup=await read();assert.equal(backup.source,'backup');assert.equal(backup.picks.length,2);
 await read();assert.equal(calls,2);
});
test('no secrets or fabricated rankings',async()=>{
 await assert.rejects(()=>current('',()=>assert.fail('unexpected network')));
 const x=await loader({key:'testkey',request:async()=>{throw Error('testkey')}})();
 assert.equal(x.source,'backup');assert(!JSON.stringify(x).includes('testkey'));
});
test('all program-specific search terms and local list work offline',()=>{
 const picks=select(sample).picks;
 assert.equal(new Set(play.map(p=>p.id)).size,8);
 for(const p of play) for(const term of [p.word,p.alt,p.type]) assert(filter(picks,term,p.type).includes(p));
 assert.equal(filter(picks,'없는사례').length,0);
 assert.equal(filter(picks,'레고 시티').length,0);
 assert.equal(filter(picks,'브리오')[0].id,'rail');
 assert(memo([play[0]]).includes(lookup(play[0].word)));
});
test('safe encoding',()=>{
 const url=new URL(lookup(' 기차 &버스? '));assert.equal(url.hostname,'seoultoy.or.kr');
 assert.equal(url.searchParams.get('searchString'),'기차&버스?');
});
test('no local source, key or metadata access',async()=>{
 const s=app(loader()).listen(0,'127.0.0.1');await once(s,'listening');
 try{
 const base='http://127.0.0.1:'+s.address().port;
 for(const f of ['/.git/config','/server.mjs','/refresh.mjs','/.env','/qa/core.test.mjs','/../README.md'])assert.equal((await fetch(base+f)).status,404);
 assert.equal((await fetch(base,{method:'POST'})).status,405);
 const e=await (await fetch(base+'/edition.json')).json();assert.equal(e.source,'edition');
 for(const p of e.picks)assert.deepEqual(Object.keys(p).sort(),['id','name','rank']);
 }finally{s.close()}
});
