import {play,filter,lookup,memo} from './play.js';
const $=q=>document.querySelector(q);
const input=$('input'),type=$('#type'),rows=$('#rows'),saved=$('#saved'),title=$('#title'),hint=$('#hint'),actions=$('#actions');
let week='',picks=[],list=new Set(),view=false,temporary=false,q='';
const entry='billyeobom-v2';
try{
 const stored=JSON.parse(localStorage.getItem(entry)||'[]');
 list=new Set(play.filter(p=>stored.includes(p.id)).map(p=>p.id));
}catch{temporary=true}
for(const p of play)type.add(new Option(p.type,p.type));
const pagePlay=play.find(p=>p.id===document.body.dataset.play);
if(pagePlay)type.value=pagePlay.type;
function el(tag,txt){const node=document.createElement(tag);node.textContent=txt;return node}
function searchLink(word){
 const a=el('a',word+' 검색 ↗');a.href=lookup(word);a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','서울장난감도서관에서 '+word+' 검색 (새 탭)');return a;
}
function update(btn,p){
 const on=list.has(p.id);
 btn.textContent=on?'♥':'♡';btn.setAttribute('aria-pressed',String(on));
 btn.setAttribute('aria-label',p.title+(on?' 담기 취소':' 담기'));
 saved.querySelector('b').textContent=list.size;
}
function item(p){
 const card=$('template').content.firstElementChild.cloneNode(true);
 const get=selector=>card.querySelector(selector);
 const match=picks.find(x=>x.id===p.id);
 const info=get('small');
 if(match){
  const source=el('a',match.name+' · AI 언급 '+match.rank+'위');
  source.href=$('.suggest a').href;source.target='_blank';source.rel='noopener noreferrer';
  source.setAttribute('aria-label',source.textContent+' · GenRank.com 기준 순위 보기 (새 탭)');
  info.append(source,' · '+week+' 주 / '+p.type);
 }else info.textContent='놀이 제안 / '+p.type;
 const more=el('a',p.title);more.href='./play-'+p.id+'.html#results';
 get('h3').append(more);get('p').textContent=p.how;
 get('.art').classList.add(p.icon);
 const terms=get('.terms');terms.append(searchLink(p.word),searchLink(p.alt));
 if(matchMedia('(max-width:720px)').matches)card.append(terms);
 const btn=get('button');update(btn,p);
 btn.onclick=()=>{
  if(list.has(p.id))list.delete(p.id);else list.add(p.id);
  try{localStorage.setItem(entry,JSON.stringify([...list]))}catch{temporary=true}
  update(btn,p);
  if(view){draw();title.focus()}else if(temporary)hint.textContent='이 창을 닫기 전까지만 저장돼요.';
 };
 rows.append(card);
}
function draw(){
 saved.setAttribute('aria-pressed',String(view));saved.querySelector('b').textContent=list.size;
 type.parentElement.hidden=view;rows.replaceChildren();actions.replaceChildren();
 if(view){
  title.textContent='담은 목록';
  const cards=play.filter(p=>list.has(p.id));
  hint.textContent=cards.length?(temporary?'이 창을 닫기 전까지만 저장돼요.':'이 기기에 저장했어요. 대여 전 보유 여부와 이용 연령을 확인하세요.'):'놀이 옆 하트를 눌러 나만의 방문 메모를 만드세요.';
  if(cards.length){
   const copy=el('button','방문 메모 복사');
   copy.onclick=async()=>{
    const text=memo(cards);
    try{await navigator.clipboard.writeText(text);hint.textContent='검색 링크를 담은 메모를 복사했어요.'}
    catch{
     if(!actions.querySelector('textarea')){
      const box=el('textarea','');box.readOnly=true;box.value=text;box.setAttribute('aria-label','복사할 방문 메모');actions.append(box);
     }
     actions.querySelector('textarea').select();hint.textContent='선택한 메모를 직접 복사해 주세요.';
    }
   };
   actions.append(copy);
  }
  cards.forEach(item);
  const back=el('button','다른 놀이 찾기');back.className='back';back.onclick=()=>{view=false;draw();input.focus()};rows.append(back);return;
 }
 const cards=filter(picks,q,type.value);
 title.textContent=q?'‘'+q+'’ 놀이 찾기':type.value||'AI 추천으로 해볼 놀이';
 if(!picks.length&&!q&&!type.value)title.textContent='놀이 고르기';
 hint.textContent=cards.length?'놀이 '+cards.length+'개 · 검색어를 누르면 도서관에서 보유 여부를 확인할 수 있어요.':'맞는 놀이가 없어요. 검색어를 바꾸거나 도서관에서 직접 찾아보세요.';
 if(q)actions.append(searchLink(q));
 cards.forEach(item);
}
function find(value){view=false;input.value=value.slice(0,64);q=input.value.trim();draw()}
$('form').onsubmit=e=>{e.preventDefault();find(input.value);title.focus();$('#results').scrollIntoView({block:'start'})};
input.oninput=()=>find(input.value);
type.onchange=()=>find(input.value);
saved.onclick=()=>{view=!view;draw();title.focus();$('#results').scrollIntoView()};
draw();
const loading=setTimeout(()=>{$('#source').textContent='추천을 읽고 있어요 · 먼저 놀이를 찾아보세요.'},1500);
try{
 const data=await fetch('./edition.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)}).then(r=>r.json());
 if(!Array.isArray(data.picks)||!data.picks.length||!/^\d{4}-\d\d-\d\d$/.test(data.week)||data.picks.some(x=>!x||!play.some(p=>p.id===x.id)||typeof x.name!=='string'||!Number.isInteger(x.rank)))throw Error();
 week=data.week;picks=data.picks;
 $('#source').textContent=(data.source==='backup'?'저장본 · ':'')+data.week+' 주';
 for(const pick of picks.slice(0,5)){
  const btn=el('button',pick.name);btn.onclick=()=>{type.value='';find(pick.name);title.focus();$('#results').scrollIntoView()};$('#brands').append(btn);
 }
}catch{$('#source').textContent='추천을 읽지 못했어요. 놀이를 검색하거나 새로고침해 주세요.'}finally{clearTimeout(loading)}
draw();
