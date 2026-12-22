// This is an original set of play prompts, not a library inventory.
export const play=[
 ['build','쌓기','block','넘어지지 않는 탑 만들기','네모 블록 다섯 개로 탑을 세워요. 바닥을 넓히면 얼마나 더 높아질까요?','블록','쌓기','레고|lego|듀플로|옥스포드|블럭|조립'],
 ['sound','소리','music','내가 낸 소리 따라 하기','짧게 두 번, 길게 한 번. 아이가 들려준 리듬을 어른이 따라 해요.','악기','실로폰','피셔프라이스|브이텍|하페|피아노|음악|소리'],
 ['read','이야기','shape','다음 장면 상상하기','소리 한 번을 듣고 등장인물을 상상해요. 그다음 이야기는 번갈아 지어 보세요.','사운드북','동화','스마트베어|블루래빗|어스본|그림책|책'],
 ['rail','길 만들기','train','기차역 두 곳 잇기','장난감 두 개를 역으로 정해요. 두 역을 잇는 가장 짧은 길과 돌아가는 길을 찾아봐요.','기차','레일','브리오|brio|기찻길|열차'],
 ['pretend','역할 놀이','pot','우리 집 작은 식당','아이가 메뉴를 정하고 어른이 주문해요. 손님과 요리사 역할도 바꿔 봐요.','주방','소꿉','하페|플랜토이즈|멜리사|립프로그|요리|식당'],
 ['wheel','굴리기','car','정류장에 멈춰요','종이 한 장을 정류장으로 정한 뒤 자동차를 밀어 봐요. 어디서 손을 놓아야 멈출까요?','자동차','버스','타요|헬로카봇|리틀타익스|붕붕카'],
 ['sort','분류','shape','두 가지 방법으로 나누기','모양대로 나눈 뒤 이번엔 색깔로 나눠요. 같은 조각의 짝이 어떻게 바뀌었나요?','도형','퍼즐','그림스|grimms|플랜토이즈|하베브릭스|정리|맞추기'],
 ['balance','균형','block','기울어진 다리 건너기','길쭉한 블록을 받침 위에 올려요. 양쪽에 번갈아 하나씩 더하면서 균형점을 찾아요.','균형','원목','숲소리|그림스|쌓기|나무|저울']
].map(([id,type,icon,title,how,word,alt,tags])=>({id,type,icon,title,how,word,alt,tags:tags.split('|')}));
export const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
export const lookup=q=>'https://seoultoy.or.kr/renew/search/toy.php?options=0&searchString='+encodeURIComponent(q.trim().replace(/\s/g,'').toWellFormed());
export function filter(picks,q='',kind=''){
 const t=norm(q), byId=new Map(picks.map(p=>[p.id,p]));
 const base=play.filter(p=>!kind||p.type===kind);
 return base.filter(p=>{
   const label=byId.get(p.id)?.name||'';
   return !q.trim() || !!t && ([p.title,p.word,p.alt,p.type,label,...p.tags].some(n=>norm(n).includes(t)));
 }).sort((x,y)=>(byId.get(x.id)?.rank??999)-(byId.get(y.id)?.rank??999));
}
export function memo(cards){
 return ['빌려봄 · 도서관 방문 메모',...cards.map(p=>'□ '+p.title+'  /  '+p.word+' 또는 '+p.alt+'\n'+lookup(p.word)), '방문 전 이용 대상·대여 상태·권장 연령 확인'].join('\n\n');
}
