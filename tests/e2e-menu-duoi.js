const puppeteer=require('puppeteer-core'),fs=require('fs');const W=ms=>new Promise(r=>setTimeout(r,ms));const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' — '+i:''));
const LIB={'chart.umd.min.js':'/tmp/t/node_modules/chart.js/dist/chart.umd.js'};
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
async function pg(vp){const p=await (await br.createBrowserContext()).newPage();p.on('pageerror',e=>errs.push(e.message));await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url();if(u.startsWith('http://localhost'))return r.continue();const k=Object.keys(LIB).find(k=>u.endsWith(k));if(k)return r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(LIB[k])});r.abort()});
 await p.setViewport(vp);await p.goto('http://localhost:3000/');await W(500);return p}
const vis=(p,s)=>p.$eval(s,e=>!!(e.offsetWidth||e.offsetHeight)).catch(()=>false);
const P={width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true};
const A=await pg(P);
ok('Màn đăng nhập không có thanh dưới',!(await vis(A,'#tabbar')));
await A.click('#lgSeg [data-r=admin]');await A.type('#lgPass','123');await A.click('#lgBtn');await W(1200);
ok('Admin: thanh dưới hiện, menu trên ẩn',(await vis(A,'#tabbar'))&&!(await vis(A,'#nav')));
const labs=await A.$$eval('#tabbar button',b=>b.map(x=>x.textContent.trim()));ok('Admin 5 nút',labs.join('|')==='Tổng quan|Doanh số|Nhập|Báo cáo|Thêm',labs.join('|'));
await A.screenshot({path:'/tmp/shots/80-tabbar-tongquan.png'});
await A.click('#tabbar [data-go=nhap]');await W(500);ok('Nút Nhập mở trang nhập',await vis(A,'#v-nhap')&&await A.$eval('#tabbar [data-go=nhap]',e=>e.classList.contains('on')));
await A.screenshot({path:'/tmp/shots/81-tabbar-nhap.png'});
await A.click('#tabbar [data-go=more]');await W(400);ok('Thêm mở bảng',await vis(A,'#sheet'));
const ml=await A.$$eval('#sheetP button',b=>b.map(x=>x.textContent.trim()));ok('Bảng Thêm có 4 mục + Đăng xuất',ml.length===5,ml.join('|'));
await A.screenshot({path:'/tmp/shots/82-tabbar-them.png'});
await A.click('#sheetP [data-go=doi]');await W(500);ok('Chọn Đội ngũ, bảng đóng, nút Thêm sáng',!(await vis(A,'#sheet'))&&await vis(A,'#v-doi')&&await A.$eval('#tabbar [data-go=more]',e=>e.classList.contains('on')));
// nút nằm trên nội dung không che nút Lưu: cuộn cuối trang
await A.click('#tabbar [data-go=nhap]');await W(400);
const sb=await A.evaluate(()=>{scrollTo(0,document.body.scrollHeight);const r=document.querySelector('#tabbar').getBoundingClientRect();return {tb:r.top,h:innerHeight}});ok('Thanh dưới bám đáy màn hình',Math.abs(sb.h-sb.tb-((await A.$eval('#tabbar',e=>e.offsetHeight))))<2,JSON.stringify(sb));
await A.click('#tabbar [data-go=more]');await W(300);await A.click('#sheetP [data-go=out]');await W(600);ok('Đăng xuất từ bảng Thêm',await vis(A,'#login')&&!(await vis(A,'#tabbar')));
// TDV
await A.click('#lgSeg [data-r=admin]');await A.type('#lgPass','123');await A.click('#lgBtn');await W(1000);
await A.click('#tabbar [data-go=more]');await W(300);await A.click('#sheetP [data-go=doi]');await W(400);
await A.$eval('[data-f=phone][data-t=quang]',e=>{e.value='0905123456';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(700);
const B=await pg(P);await B.type('#lgUser','0905123456');await B.type('#lgPass','0905123456');await B.click('#lgBtn');await W(1200);
const tl=await B.$$eval('#tabbar button',b=>b.map(x=>x.textContent.trim()));ok('TDV 5 nút',tl.join('|')==='Tổng quan|Hiện tại|Nhập|Doanh số|Thêm',tl.join('|'));
await B.click('#tabbar [data-go=ht]');await W(400);ok('Hiện tại mở tab Doanh số hiện tại',await B.$eval('#inSeg [data-k=ht]',e=>e.getAttribute('aria-pressed'))==='true'&&await B.$eval('#tabbar [data-go=ht]',e=>e.classList.contains('on')));
await B.screenshot({path:'/tmp/shots/83-tdv-hientai.png'});
await B.click('#tabbar [data-go=nhap]');await W(400);ok('Nhập về Theo ngày',await B.$eval('#inSeg [data-k=ngay]',e=>e.getAttribute('aria-pressed'))==='true'&&await B.$eval('#tabbar [data-go=nhap]',e=>e.classList.contains('on')));
const D=await pg({width:820,height:1180,isMobile:true});await D.click('#lgSeg [data-r=admin]');await D.type('#lgPass','123');await D.click('#lgBtn');await W(1000);
ok('iPad: giữ menu trên, không có thanh dưới',(await vis(D,'#nav'))&&!(await vis(D,'#tabbar')));
const E=await pg({width:1366,height:850});await E.click('#lgSeg [data-r=admin]');await E.type('#lgPass','123');await E.click('#lgBtn');await W(1000);
ok('Máy tính: giữ menu trên',(await vis(E,'#nav'))&&!(await vis(E,'#tabbar')));
ok('Không lỗi JS',!errs.length,errs.join('|'));console.log(R.join('\n'));await br.close()})();
