import {writeFile,rename} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {norm} from './dist/play.js';
export const category='products-baby-toys';
const endpoint='https://www.genrank.com/api/v2/categories/'+category+'/rankings?language=ko&limit=50';
// Each public label is a local mapping. Never publish the full response or arbitrary provider text.
const labels=[
 ['build','레고','레고|lego|레고lego|레고듀플로|레고듀플로legoduplo'],['build','옥스포드','옥스포드|oxford'],
 ['sound','피셔프라이스','피셔프라이스|fisherprice|피셔프라이스fisherprice'],['sound','브이텍','브이텍|vtech'],
 ['read','튤립 사운드북','스마트베어튤립사운드북|튤립사운드북'],['read','블루래빗','블루래빗'],
 ['pretend','하페','하페|hape'],['pretend','멜리사 & 더그','멜리사더그|melissadoug'],
 ['rail','브리오','brio|브리오|브리오brio'],['wheel','타요 클래식 붕붕카','타요클래식붕붕카'],['wheel','헬로카봇','헬로카봇'],
 ['sort','플랜토이즈','플랜토이즈|plantoys|플랜토이즈plantoys'],['sort','하베브릭스','하베브릭스'],
 ['balance','그림스','그림스|grimms|grimms그림스'],['balance','숲소리','숲소리']
];
export function select(raw){
 const week=raw?.week_start;
 if(raw?.category?.key!==category||typeof week!=='string'||!/^\d{4}-\d\d-\d\d$/.test(week)||!Number.isFinite(Date.parse(week))||new Date(week).toISOString().slice(0,10)!==week||!Array.isArray(raw.rankings))throw Error('응답 형식 오류');
 const rows=raw.rankings.filter(r=>Number.isInteger(r?.rank)&&r.rank>0&&r.rank<=50&&typeof r.name==='string').sort((a,b)=>a.rank-b.rank);
 const picks=[];
 for(const row of rows){
  const hit=labels.find(([, ,aliases])=>aliases.split('|').includes(norm(row.name)));
  if(!hit||picks.some(p=>p.id===hit[0]))continue;
  picks.push({id:hit[0],name:hit[1],rank:row.rank});
 }
 if(!picks.length)throw Error('연결된 놀이 없음');
 return {week,picks};
}
export async function current(key,request=fetch){
 if(!key)throw Error('서버 키 없음');
 const response=await request(endpoint,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(9000),redirect:'error'});
 if(!response.ok)throw Error('HTTP '+response.status);
 return select(await response.json());
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const value=await current(process.env.GENRANK_API_KEY);
  const url=new URL('dist/edition.json',import.meta.url);
  const temp=new URL('edition.tmp',import.meta.url);
  await writeFile(temp,JSON.stringify(value,null,2)+'\n');
  await rename(temp,url);
  console.log('GenRank OK',value.week,value.picks.length);
 }catch{console.error('GenRank 갱신 실패. 기존 파일을 유지합니다.');process.exitCode=1}
}
