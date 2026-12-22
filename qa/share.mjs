import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const train=await readFile('dist/train.svg','utf8');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--disable-sync']});
try{
 const page=await browser.newPage({viewport:{width:1200,height:630}});
 await page.route('**/*',r=>r.abort());
 await page.setContent(`<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><style>
 body{margin:0;background:#faf7ec;color:#10493f;font-family:'Malgun Gothic',sans-serif;letter-spacing:-.04em;overflow:hidden}
 main{padding:58px 64px;position:relative}
 h1{font-size:77px;letter-spacing:-.04em;line-height:1.21;margin:52px 0 76px;position:relative;z-index:1}
 strong{font-size:41px}i{font-style:normal;box-shadow:inset 0 -.18em #ffce54}
 main>svg{position:absolute;width:555px;height:auto;right:32px;top:121px}
 p{font-size:32px;padding:28px 0;margin:0;border-top:2px solid #c5cbbf;font-weight:700}
 </style><main><strong>빌려봄</strong><h1>사기 전에,<br>먼저 <i>빌려볼까?</i></h1>${train}<p>아이와 해 볼 놀이를 고르고 서울장난감도서관에서 찾아보세요.</p></main></html>`);
 await page.screenshot({path:'dist/preview.png'});
}finally{await browser.close()}
