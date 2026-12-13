const puppeteer=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' — '+i:''));
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
async function pg(vp){const p=await (await br.createBrowserContext()).newPage();p.on('pageerror',e=>errs.push(e.message));await p.setRequestInterception(true);p.on('request',r=>r.url().startsWith('http://localhost')?r.continue():r.abort());await p.setViewport(vp||{width:1366,height:850});await p.goto('http://localhost:3000/');await W(400);return p}
const A=await pg();await A.click('#lgSeg [data-r=admin]');await A.type('#lgPass','123');await A.click('#lgBtn');await W(900);
await A.click('#nav [data-v=doi]');await W(300);await A.$eval('[data-f=phone][data-t=quang]',e=>{e.value='0905123456';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(700);await A.select('#mSel','2026-11');await W(200);await A.click('#nav [data-v=tdv]');await W(300);
const f=await A.$$eval('#tMode tfoot td',t=>t.map(x=>x.textContent.trim()));ok('Tuần 4 T11 Tây Nguyên = 167,31; 88,1%',f[11]==='167,31'&&f[12]==='88,1%',f.join('|'));
const rH=await A.$$eval('#tMode tbody tr:nth-child(3) td',t=>t.map(x=>x.textContent.trim()));ok('Hương tuần 4 = -0,6',rH[11]==='-0,6',rH.join('|'));
await A.click('#nav [data-v=nhap]');await W(300);await A.click('#inSeg [data-k=mt]');await W(300);
ok('Tab Mục tiêu tuần: ẩn ngày & TDV, hiện tháng',!(await A.$eval('#inDateL',e=>e.offsetWidth))&&!(await A.$eval('#inTdvL',e=>e.offsetWidth))&&!!(await A.$eval('#inMonL',e=>e.offsetWidth)));
let tx=await A.$eval('#tIn',e=>e.textContent);ok('Có cột DS mục tiêu tuần / Thực tế / % HT',tx.includes('DS mục tiêu tuần')&&tx.includes('% HT'));
ok('Ô mục tiêu Lượng T4 = 50 (từ file)',await A.$eval('#tIn [data-wt=luong][data-i="3"]',e=>e.value)==='50');
await A.$eval('#tIn [data-wt=luong][data-i="3"]',e=>{e.value='60';e.dispatchEvent(new Event('input',{bubbles:true}))});await A.click('#inSave');await W(900);
ok('Lưu mục tiêu tuần; % Lượng T4 = 129,5%',(await A.$eval('#tIn',e=>e.textContent)).includes('129,5%'));
await A.screenshot({path:'/tmp/shots/40-muc-tieu-tuan.png'});
const B=await pg({width:390,height:844,isMobile:true});await B.type('#lgUser','0905123456');await B.type('#lgPass','0905123456');await B.click('#lgBtn');await W(900);
await B.click('#inSeg [data-k=mt]');await W(300);ok('TDV xem mục tiêu tuần nhưng không sửa',!(await B.$('#tIn [data-wt]'))&&!(await B.$eval('#inSave',e=>e.offsetWidth)));
await B.screenshot({path:'/tmp/shots/41-tdv-mt.png'});
ok('Không lỗi JS',!errs.length,errs.join('|'));console.log(R.join('\n'));await br.close()})();
