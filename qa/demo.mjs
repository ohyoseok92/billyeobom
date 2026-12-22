import {chromium} from 'playwright-core';
import {app,loader} from '../server.mjs';

import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
delete process.env.GENRANK_API_KEY;
const s=app(loader()).listen(0,'127.0.0.1');
await once(s,'listening');
const origin='http://127.0.0.1:'+s.address().port;
const {week,picks}=await (await fetch(origin+'/edition.json')).json();
assert(picks.length>=2);
const file='billyeobom-demo.mp4';
const ff=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-threads','2','-f','image2pipe','-framerate','12','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-threads','2','-crf','21','-movflags','+faststart',file],{stdio:['pipe','inherit','inherit']});
const encoded=once(ff,'close');
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--disable-sync','--disable-component-update','--disable-gpu']});
 const p=await browser.newPage({viewport:{width:1280,height:860},bypassCSP:true});
 await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await p.goto(origin);
 await p.waitForSelector('#brands button');
 assert((await p.locator('#source').innerText()).includes(week));
 await p.evaluate(week=>{
  document.getAnimations().forEach(a=>a.finish());
  const cap=document.createElement('div');cap.id='stage';
  cap.style.cssText='position:fixed;inset:auto 0 0;height:70px;background:#103d34;color:white;padding:17px 55px;font-weight:700;font-size:23px;z-index:1000;pointer-events:none;';
  cap.innerHTML='<span></span><b style="float:right;color:#ffce54;font-size:18px;padding-top:4px">빌려봄</b>';
  if(week)cap.querySelector('b').textContent='출처: GenRank.com · '+week+' 주';
  const cur=document.createElement('div');cur.id='pointer';
  cur.style.cssText='position:fixed;z-index:2000;pointer-events:none;width:24px;height:24px;border-radius:50%;background:#df502b;border:3px solid white;box-shadow:0 0 0 6px #f3503d33;left:-80px';
  document.body.append(cap,cur);
 },week);
 const subtitle=t=>p.locator('#stage span').evaluate((e,t)=>e.textContent=t,t);
 async function frame(n=1){
  const img=await p.screenshot({type:'jpeg',quality:90});
  for(let i=0;i<n;i++)if(!ff.stdin.write(img))await once(ff.stdin,'drain');
 }
 let x=782,y=377;
 async function point(a,b,count=10){
  for(let i=1;i<=count;i++){
   const k=1-Math.pow(1-i/count,3);
   await p.locator('#pointer').evaluate((el,pt)=>{el.style.left=pt[0]-12+'px';el.style.top=pt[1]-12+'px'},[x+(a-x)*k,y+(b-y)*k]);
   await frame();
  }
  x=a;y=b;
 }
 async function tap(loc){
  const box=await loc.boundingBox();
  await point(box.x+box.width/2,box.y+box.height/2);
  await loc.click();
 }
 const scroll=async (dest)=>{
  const a=await p.evaluate(()=>scrollY);
  for(let i=1;i<=11;i++){
   await p.evaluate(v=>scrollTo(0,v),a+(dest-a)*(1-(1-i/11)**3));await frame();
  }
 };
 await subtitle('아이가 갖고 싶어 하는 장난감, 사기 전에 빌려볼까요?');await frame(40);
 await subtitle('GenRank.com API에서 가져온 추천을 골라요.');await tap(p.locator('#brands button').first());await point(866,75,6);await frame(35);
 await subtitle('제품을 고르기 전에 아이와 무엇을 해 볼지 살펴보세요.');await frame(37);
 await subtitle('도서관에서 찾기 쉽게 검색어를 두 개씩 준비했어요.');
 const terms=p.locator('.terms a');
 for(const i of [0,1]){
  const btn=terms.nth(i);assert((await btn.getAttribute('href')).startsWith('https://seoultoy.or.kr/'));
  const r=await btn.boundingBox();await point(r.x+17,r.y+r.height+14,7);await frame(13);
 }
 await subtitle('해 보고 싶은 놀이를 하트로 담아 두세요.');
 await tap(p.locator('.heart').first());await frame(21);await scroll(0);
 await subtitle('다른 놀이도 하나 더 골라 볼게요.');
 await tap(p.locator('#brands button').nth(1));await point(950,188,5);await frame(26);await tap(p.locator('.heart').first());
 await scroll(0);await tap(p.locator('#saved'));
 assert.equal(await p.locator('article').count(),2);
 await point(853,279,7);await subtitle('두 놀이의 검색어를 한 번에 챙길 수 있어요.');await frame(44);
 const box=await p.locator('#actions button').boundingBox();
 await point(box.x+box.width+15,box.y+18);
 await subtitle('방문 메모에는 놀이별 검색 링크가 들어갑니다.');await frame(42);
 await subtitle('대여 상태와 이용 연령은 서울장난감도서관에서 확인하세요.');await frame(40);
}finally{ff.stdin.end();await browser?.close();s?.close()}
const [exit]=await encoded;assert.equal(exit,0);
console.log('demo ready',file);
