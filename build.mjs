import {readFile,writeFile} from 'node:fs/promises';
import {play,filter,lookup} from './dist/play.js';
const base=new URL(process.env.PUBLIC_URL||'https://ohyoseok92.github.io/billyeobom/');
if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||!base.pathname.endsWith('/'))throw Error('Use the public https:// host and path ending in /');
const category='https://www.genrank.com/ko-kr/c/products-baby-toys';
const {week,picks}=JSON.parse(await readFile(new URL('dist/edition.json',import.meta.url)));
const escape=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const src=x=>new URL(x,base).href;
const shell=await readFile(new URL('index.template.html',import.meta.url),'utf8');
function meta(file,title,desc){
 const a=escape(title),b=escape(desc);
 return `<title>${a}</title>
<meta name="description" content="${b}"><meta name="theme-color" content="#10493f">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${a}"><meta property="og:description" content="${b}">
<meta property="og:image" content="${src('preview.png')}"><meta property="og:image:alt" content="빌려봄 장난감 기차와 블록">
<meta property="og:url" content="${src(file)}"><link rel="canonical" href="${src(file)}">
<meta name="twitter:card" content="summary_large_image">\n`;
}
const match=p=>picks.find(m=>m.id===p.id);
function row(p){
 const brand=match(p);
 const info=brand?`<a href="${category}">${escape(brand.name)} · AI 언급 ${escape(brand.rank)}위</a> · ${escape(week)} 주`:'놀이 제안';
 const terms=[p.word,p.alt].map(t=>`<a href="${escape(lookup(t))}" rel="noreferrer">${escape(t)} 검색 ↗</a>`).join('');
 return `<article><div class="art ${p.icon}"></div><div class="detail"><small>${info} / ${p.type}</small><h3><a href="./play-${p.id}.html#results">${p.title}</a></h3><p>${p.how}</p><div class="terms">${terms}</div></div></article>`;
}
for(const p of [null,...play]){
 const name=p?match(p)?.name:'';
 const file=p?'play-'+p.id+'.html':'';
 const title=p?[name,p.title,'빌려봄'].filter(Boolean).join(' · '):'빌려봄 · 서울 장난감 대여 길잡이';
 const desc=p?`${p.how} 서울장난감도서관에서 ‘${p.word}’ 또는 ‘${p.alt}’로 찾아보세요.`:'장난감을 사기 전에 AI 추천에서 아이와 해 볼 놀이를 고르고, 서울장난감도서관 검색 링크를 방문 메모로 챙겨 보세요.';
 const html=shell.replace('<!--meta-->',meta(file,title,desc)).replace('<!--id-->',p?.id||'').replace('<!--date-->',escape(week)+' 주').replace('<!--heading-->',p?.type||'AI 추천으로 해볼 놀이').replace('<!--rows-->',(p?[p]:filter(picks)).map(row).join('\n'));
 await writeFile(new URL('dist/'+(file||'index.html'),import.meta.url),html);
}
const demo=await readFile(new URL('demo.template.html',import.meta.url),'utf8');
await writeFile(new URL('dist/demo/index.html',import.meta.url),demo.replace('<!--meta-->',meta('demo/','빌려봄 사용법 · 두 놀이를 한 장의 메모에 담기','GenRank.com API로 찾은 추천에서 놀이를 골라 서울장난감도서관 검색 링크를 챙기는 35초 시연입니다.')));
await writeFile(new URL('dist/sitemap.xml',import.meta.url),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['','demo/',...play.map(p=>'play-'+p.id+'.html')].map(f=>'<url><loc>'+escape(src(f))+'</loc></url>').join('\n')+'</urlset>\n');
