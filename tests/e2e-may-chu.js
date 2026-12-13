const puppeteer=require('puppeteer-core');const fs=require('fs');const XLSX=require('xlsx');
const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' — '+i:''));
const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const errs=[];
async function page(ctx){const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
 await pg.setRequestInterception(true);
 pg.on('request',r=>{const u=r.url();
  if(u.includes('Chart.js'))return r.respond({contentType:'text/javascript',body:fs.readFileSync('node_modules/chart.js/dist/chart.umd.js')});
  if(u.includes('xlsx.full'))return r.respond({contentType:'text/javascript',body:fs.readFileSync('node_modules/xlsx/dist/xlsx.full.min.js')});
  if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
 await pg.setViewport({width:1366,height:850});await pg.goto('http://localhost:3000/');await W(400);return pg}
const A=await page(await br.createBrowserContext());
const $t=(p,s)=>p.$eval(s,e=>e.textContent);const vis=(p,s)=>p.$eval(s,e=>!!(e.offsetWidth||e.offsetHeight));
await A.click('#lgSeg [data-r=admin]');await A.type('#lgPass','123');await A.click('#lgBtn');await W(800);
ok('Admin đăng nhập qua máy chủ',!(await vis(A,'#login')),await $t(A,'#lgErr'));
ok('Ẩn cảnh báo "bản chạy thử"',!(await vis(A,'#modeNoteLocal')));
ok('Hiện trạng thái Trực tuyến',(await $t(A,'#sync')).includes('Trực tuyến'),await $t(A,'#sync'));
ok('Số liệu gốc T11 = 546,1 tr',(await $t(A,'#hNum')).includes('546,1'));
await A.click('#nav [data-v=doi]');await W(300);
await A.$eval('[data-f=phone][data-t=quang]',e=>{e.value='0905123456';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(800);
// TDV trên "điện thoại"
const B=await page(await br.createBrowserContext());await B.setViewport({width:390,height:844,isMobile:true});
await B.type('#lgUser','0905123456');await B.type('#lgPass','0905123456');await B.click('#lgBtn');await W(900);
ok('TDV đăng nhập trên điện thoại',!(await vis(B,'#login')),await $t(B,'#lgErr'));
await B.$eval('#inDate',e=>{e.value='2026-12-10';e.dispatchEvent(new Event('change'))});await W(100);
await B.$eval('#tIn input[data-a="Bảo Lộc"]',e=>{e.value='7.25';e.dispatchEvent(new Event('input',{bubbles:true}))});
await B.click('#inSave');await W(900);
ok('TDV lưu doanh số lên máy chủ',(await B.$$eval('#tEnt tbody tr',r=>r.length))===1);
// admin thấy ngay
await A.click('#nav [data-v=tong]');await A.select('#mSel','2026-12');await W(200);
const t0=Date.now();let seen=false;
for(let i=0;i<24&&!seen;i++){await W(500);seen=(await $t(A,'#hNum')).includes('7,3')||(await $t(A,'#hNum')).includes('7,2')}
ok('Quản trị thấy số mới không cần tải lại trang',seen,((Date.now()-t0)/1000).toFixed(1)+' giây');
// admin đang gõ không bị mất dữ liệu khi có cập nhật
await A.click('#nav [data-v=nhap]');await W(300);
await A.$eval('#inDate',e=>{e.value='2026-12-11';e.dispatchEvent(new Event('change'))});
await A.select('#inTdv','luu');await W(200);
await A.click('#tIn input[data-a="Lâm Hà"]');await A.type('#tIn input[data-a="Lâm Hà"]','3');
await B.$eval('#inDate',e=>{e.value='2026-12-11';e.dispatchEvent(new Event('change'))});await W(100);
await B.$eval('#tIn input[data-a="Bảo Lâm"]',e=>{e.value='1';e.dispatchEvent(new Event('input',{bubbles:true}))});await B.click('#inSave');await W(10000);
ok('Ô đang gõ không bị xóa khi người khác cập nhật',await A.$eval('#tIn input[data-a="Lâm Hà"]',e=>e.value)==='3');
await A.click('#inSave');await W(900);
// TDV thấy số admin nhập cho người khác ở tổng quan
await B.click('#nav [data-v=tong]');await W(9000);
ok('TDV thấy số của đồng đội cập nhật',(await $t(B,'#hNum')).includes('11,3'),await $t(B,'#hNum'));
// phân quyền ở máy chủ (gọi API trực tiếp bằng phiên TDV)
const tk=await B.evaluate(()=>JSON.parse(sessionStorage.getItem('sf_ses')).token);
const call=async(fn,args)=>(await fetch('http://localhost:3000/api/rpc',{method:'POST',body:JSON.stringify({fn,args})})).json();
let r=await call('saveBatch',[tk,{tdv:'luu',date:'2026-12-12',kind:'ngay',rows:[{area:'Lâm Hà',amt:99}]}]);ok('Máy chủ chặn TDV nhập cho người khác',!r.ok&&r.error.includes('chính mình'));
r=await call('saveConfig',[tk,'{"tdv":[]}']);ok('Máy chủ chặn TDV sửa chỉ tiêu',!r.ok);
r=await call('getAll',[tk]);ok('TDV không nhận được SĐT người khác',JSON.parse(r.data).tdv.filter(t=>t.id!=='quang').every(t=>!t.phone));
r=await call('getAll',[tk.slice(0,-3)+'abc']);ok('Phiên giả mạo bị từ chối',!r.ok);
r=await call('saveBatch',[tk,{tdv:'quang',date:'x',kind:'ngay',rows:[]}]);ok('Chặn ngày sai định dạng',!r.ok);
for(let i=0;i<11;i++)await call('login',['admin','','sai'+i]);r=await call('login',['admin','','123']);ok('Khóa 10 phút sau 10 lần sai mật khẩu',!r.ok&&r.error.includes('quá nhiều'),r.error);
// Excel qua máy chủ
const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Ngày','TDV','Địa bàn','Doanh số'],['12/12/2026','Hà','Ngọc Hồi',2],['12/12/2026','Quyền','Ea Kar',3]]),'S');XLSX.writeFile(wb,'/tmp/imp2.xlsx');
await A.click('#nav [data-v=nhap]');await W(200);const fi=await A.$('#fImp');await fi.uploadFile('/tmp/imp2.xlsx');await W(1500);
ok('Nhập Excel lên máy chủ',(await $t(A,'#impRep')).includes('Đã nhập 2 dòng'));
// ảnh đại diện
fs.writeFileSync('/tmp/av.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==','base64'));
await B.click('#nav [data-v=tk]');await W(200);const av=await B.$('#myAv input[type=file]');await av.uploadFile('/tmp/av.png');await W(1500);
r=await call('getAll',[tk]);ok('TDV đổi ảnh, lưu trên máy chủ',JSON.parse(r.data).tdv.find(t=>t.id==='quang').avatar.startsWith('data:image/jpeg'));
// đổi mật khẩu & tải lại trang
await B.type('#pwOld','0905123456');await B.type('#pwNew','q123');await B.type('#pwNew2','q123');await B.click('#pwForm button');await W(2000);console.log('pwdbg',await $t(B,'#toast'));
ok('TDV đổi mật khẩu trên máy chủ',(await $t(B,'#pwErr'))==='');
await B.reload();await W(1200);ok('Tải lại trang giữ đăng nhập',!(await vis(B,'#login')));
await B.click('#bOut');await B.$eval('#lgUser',e=>e.value='0905123456');await B.$eval('#lgPass',e=>e.value='q123');await B.click('#lgBtn');await W(900);
ok('Đăng nhập lại bằng mật khẩu mới',!(await vis(B,'#login')),await $t(B,'#lgErr'));
await A.screenshot({path:'/tmp/shots/20-admin-online.png'});await B.screenshot({path:'/tmp/shots/21-tdv-online.png'});
ok('Không lỗi JavaScript',errs.length===0,errs.join('|'));
console.log(R.join('\n'));await br.close();
})().catch(e=>{console.log(R.join('\n'));console.log('CRASH',e);process.exit(1)});
