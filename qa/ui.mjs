import {chromium} from 'playwright-core';
import {app,loader} from '../server.mjs';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
delete process.env.GENRANK_API_KEY;
const s=app(loader()).listen(0,'127.0.0.1');
await once(s,'listening');
const host='http://127.0.0.1:'+s.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--disable-sync']});
try{
 await mkdir('qa/out',{recursive:true});
 for(const [width,height] of [[1360,940],[390,844],[320,740]]){
  const p=await browser.newPage({viewport:{width,height}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(host+'/')?r.continue():r.abort());
  await p.goto(host);
  await p.waitForSelector('#brands button',{timeout:5000});
  await p.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await fit();
  assert.equal(await p.locator('article').count(),8);
  assert.equal(await p.locator('.terms a').count(),16);
  assert((await p.locator('.suggest').innerText()).includes('출처: GenRank.com'));
  await p.screenshot({path:'qa/out/'+width+'.png'});
  const first=await p.locator('#brands button').first().innerText();
  await p.locator('#brands button').first().click();
  assert((await p.locator('article small').first().innerText()).includes(first));
  assert((await p.locator('.terms a').first().getAttribute('href')).startsWith('https://seoultoy.or.kr/renew/search/toy.php?'));
  await fit();await p.locator('.heart').first().click();
  await p.reload();await p.waitForSelector('#brands button',{timeout:5000});await p.locator('#saved').click();
  assert.equal(await p.locator('article').count(),1);
  await fit();await p.screenshot({path:'qa/out/saved-'+width+'.png'});
  await p.locator('.heart').click();assert.equal(await p.locator('article').count(),0);
  await p.locator('.back').click();
  await p.locator('input').fill('가'.repeat(64));assert.equal(await p.locator('article').count(),0);
  await fit();await p.locator('input').fill('');await p.locator('select').selectOption('균형');
  assert.equal(await p.locator('article').count(),1);assert.deepEqual(errors,[]);
  await p.locator('article h3 a').first().click();
  await p.waitForSelector('#brands button',{timeout:5000});
  assert.equal(await p.locator('article').count(),1);
  assert.equal(await p.locator('#type').inputValue(),'균형');
  assert.equal(await p.locator('article small a').getAttribute('href'),'https://www.genrank.com/ko-kr/c/products-baby-toys');
  await fit();await p.screenshot({path:'qa/out/detail-'+width+'.png'});
  console.log(width,'OK');await p.close();
 }
}finally{await browser.close();s.close()}
