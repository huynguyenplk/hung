const puppeteer=require('puppeteer-core');const fs=require('fs');const XLSX=require('xlsx');
const R=[];const ok=(name,cond,info='')=>{R.push((cond?'PASS ':'FAIL ')+name+(info?' — '+info:''));};
(async()=>{
const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
const pg=await br.newPage();const errs=[];
pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
await pg.setRequestInterception(true);
pg.on('request',r=>{const u=r.url();
 if(u.includes('Chart.js'))return r.respond({contentType:'text/javascript',body:fs.readFileSync('node_modules/chart.js/dist/chart.umd.js')});
 if(u.includes('xlsx.full'))return r.respond({contentType:'text/javascript',body:fs.readFileSync('node_modules/xlsx/dist/xlsx.full.min.js')});
 if(u.startsWith('file:'))return r.continue();return r.abort()});
const shot=n=>pg.screenshot({path:'/tmp/shots/'+n+'.png'});
const $t=s=>pg.$eval(s,e=>e.textContent);const vis=s=>pg.$eval(s,e=>!!(e.offsetWidth||e.offsetHeight));
const W=ms=>new Promise(r=>setTimeout(r,ms));
await pg.setViewport({width:1440,height:900});
await pg.goto('file:///tmp/site/index.html');await W(500);
await shot('01-login-desktop');
// login bg must be opaque
const bg=await pg.$eval('#login',e=>getComputedStyle(e).backgroundColor);ok('Nền màn hình đăng nhập không trong suốt',bg!=='rgba(0, 0, 0, 0)',bg);
const tabBg=await pg.$eval('.lg-tabs',e=>getComputedStyle(e).backgroundColor);ok('Thanh chọn loại tài khoản có màu nền',tabBg!=='rgba(0, 0, 0, 0)',tabBg);
await pg.click('#lgSeg [data-r=admin]');await W(100);ok('Tab Quản trị ẩn ô số điện thoại',!(await vis('#lgUserL')));
await shot('02-login-admin');
await pg.type('#lgPass','12');await pg.click('#lgBtn');await W(200);ok('Sai mật khẩu quản trị báo lỗi',(await $t('#lgErr')).includes('Sai'));
await pg.$eval('#lgPass',e=>e.value='');await pg.type('#lgPass','123');
await pg.click('#lgEye');ok('Nút con mắt hiện mật khẩu',await pg.$eval('#lgPass',e=>e.type)==='text');
await pg.click('#lgBtn');await W(500);ok('Đăng nhập quản trị 123',!(await vis('#login')));
await shot('03-tong-quan');
ok('Tổng quan T11 = 546,1 tr',(await $t('#hNum')).includes('546,1'),await $t('#hNum'));
for(const v of ['tdv','diaban','thang','nhap','doi','tk']){await pg.click(`#nav [data-v=${v}]`);await W(300);await shot('04-'+v)}
// --- Nhập theo ngày
await pg.click('#nav [data-v=nhap]');await W(200);
await pg.$eval('#inDate',e=>{e.value='2026-12-10';e.dispatchEvent(new Event('change'))});await W(100);
const setIn=async(area,val)=>pg.$eval(`#tIn input[data-a="${area}"]`,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},val);
await setIn('Bảo Lộc','5.5');await setIn('Bảo Lâm','2');await setIn('','1');
ok('Dòng tổng đang nhập cập nhật',(await $t('#inSum')).includes('8,5'),await $t('#inSum'));
await pg.$eval('#tIn input[data-n="Bảo Lộc"]',e=>e.value='NT Minh Châu');
await pg.click('#inSave');await W(400);
let rows=await pg.$$eval('#tEnt tbody tr',r=>r.length);ok('Lưu ngày 10/12 tạo 3 dòng',rows===3,rows+' dòng');
ok('Tháng báo cáo tự chuyển sang T12',(await pg.$eval('#mSel',e=>e.value))==='2026-12');
await pg.$eval('#inDate',e=>{e.value='2026-12-11';e.dispatchEvent(new Event('change'))});await W(100);
await pg.$eval('#inDate',e=>{e.value='2026-12-10';e.dispatchEvent(new Event('change'))});await W(100);
ok('Mở lại ngày cũ hiện đúng số đã nhập',await pg.$eval('#tIn input[data-a="Bảo Lộc"]',e=>e.value)==='5.5');
ok('Ghi chú được giữ',await pg.$eval('#tIn input[data-n="Bảo Lộc"]',e=>e.value)==='NT Minh Châu');
await setIn('Bảo Lộc','6');await pg.click('#inSave');await W(400);
rows=await pg.$$eval('#tEnt tbody tr',r=>r.length);ok('Sửa lại ngày không tạo trùng dòng',rows===3,rows+' dòng');
// ngày thứ 2 (tuần 3)
await pg.$eval('#inDate',e=>{e.value='2026-12-15';e.dispatchEvent(new Event('change'))});await W(100);
await setIn('Di Linh','4');await pg.click('#inSave');await W(400);
// đơn vị sai
await pg.$eval('#inDate',e=>{e.value='2026-12-16';e.dispatchEvent(new Event('change'))});await W(100);
await setIn('Di Linh','1500000');await pg.click('#inSave');await W(300);
ok('Chặn nhập số tiền đồng thay vì triệu',(await $t('#toast')).includes('triệu'),await $t('#toast'));
await setIn('Di Linh','');
// Cả tháng
await pg.click('#inSeg [data-k=thang]');await W(150);
ok('Chế độ cả tháng hiện chọn tháng',await vis('#inMonL'));
await setIn('Di Linh','10');await pg.click('#inSave');await W(400);
// báo cáo
await pg.click('#nav [data-v=tdv]');await W(200);
await pg.click('#modeSeg [data-m=ngay]');await W(200);
let tx=await $t('#tMode');ok('Bảng theo ngày có 9 tr của Quang ngày 10/12',/Quang.*9/.test(tx.replace(/\s+/g,' ')));
await pg.click('#modeSeg [data-m=tuan]');await W(200);
const wk=await pg.$$eval('#tMode tbody tr:first-child td',t=>t.map(x=>x.textContent.trim()));
ok('Bảng theo tuần: tuần 2 = 9, tuần 3 = 4',wk[2]==='9'&&wk[3]==='4',wk.join('|'));
ok('Ghi chú số nhập cả tháng không vào tuần',(await $t('#modeNote')).includes('10'));
await pg.click('#modeSeg [data-m=thang]');await W(200);
const mrow=await pg.$$eval('#tMode tbody tr:first-child td',t=>t.map(x=>x.textContent.trim()));
ok('Bảng theo tháng: Quang T12 = 23',mrow.includes('23'),mrow.join('|'));
await shot('05-tdv-thang');
await pg.click('#nav [data-v=diaban]');await W(200);
tx=(await $t('#tDb')).replace(/\s+/g,' ');
ok('Địa bàn Bảo Lộc 6/28,8 = 20,8%',tx.includes('Bảo Lộc24%28,8620,8%')||/Bảo Lộc.*28,8.*6.*20,8%/.test(tx),tx.slice(0,120));
ok('Địa bàn Di Linh 14/19,2 = 72,9%',/Di Linh.*19,2.*14.*72,9%/.test(tx));
ok('Dòng chưa chia huyện = 1',/Chưa chia huyện.*1/.test(tx));
ok('Tổng Quang 23/120 = 19,2%',/Tổng.*120.*23.*19,2%/.test(tx));
await shot('06-diaban');
await pg.click('#nav [data-v=thang]');await W(300);await shot('07-thang');
tx=(await $t('#tMonth')).replace(/\s+/g,' ');ok('So sánh tháng có cột T12',tx.includes('T12/2026'));
// mục tiêu tuần
await pg.click('#nav [data-v=nhap]');await W(200);
await pg.$eval('#tWkT input[data-wt=quang][data-i="1"]',e=>{e.value='30';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(300);
let st=await pg.evaluate(()=>JSON.parse(localStorage.getItem('sanofrance_tdv_v1')));
ok('Lưu mục tiêu tuần',st.wt['2026-12']?.quang?.[1]===30);
// Excel import
const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Báo cáo'],['Ngày','TDV','Địa bàn','Doanh số','Ghi chú'],
 ['12/12/2026','Lưu','Lâm Hà',3.2,''],['12/12/2026','Đậu Thị Lưu','huyện Đức Trọng',1500000,'tiền đồng'],[new Date(2026,11,12),'Quyền','Buôn Ma Thuột',2,'tên khác'],
 ['12/12/2026','Hà','TP Kon Tum',1,''],['12/12/2026','Ngà','Pleiku',5,''],['12/12/2026','Lượng','Pleku',2,'gõ sai'],['','Quang','Bảo Lộc',1,'']]),'S');
XLSX.writeFile(wb,'/tmp/imp.xlsx');
const fi=await pg.$('#fImp');await fi.uploadFile('/tmp/imp.xlsx');await W(800);
tx=await $t('#impRep');ok('Nhập Excel 5 dòng hợp lệ',tx.includes('Đã nhập 5 dòng'),tx);
ok('Báo TDV không nhận ra (Ngà)',tx.includes('Ngà'));ok('Báo huyện sai chính tả (Pleku)',tx.includes('Pleku'));ok('Báo dòng thiếu ngày',tx.includes('Dòng thiếu ngày'));
st=await pg.evaluate(()=>JSON.parse(localStorage.getItem('sanofrance_tdv_v1')));
const f=(t,a)=>st.entries.find(e=>e.tdv===t&&e.area===a&&e.date==='2026-12-12');
ok('Đổi 1.500.000đ thành 1,5 tr',f('luu','Đức Trọng')?.amt===1.5);
ok('Nhận "Buôn Ma Thuột" = Buôn Mê Thuột',!!f('quyen','Buôn Mê Thuột'));ok('Nhận "TP Kon Tum"',!!f('ha','TP. Kon Tum'));
ok('Ngày dạng Date đúng 12/12',!!f('quyen','Buôn Mê Thuột'));
await shot('08-nhap-sau-import');
// Đội ngũ
await pg.click('#nav [data-v=doi]');await W(200);
await pg.$eval('[data-f=phone][data-t=quang]',e=>{e.value='0905 123 456';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(300);
await pg.$eval('[data-pct=quang][data-i="0"]',e=>{e.value='30';e.dispatchEvent(new Event('change',{bubbles:true}))});await W(300);
tx=await pg.$eval('#team .card',e=>e.textContent.replace(/\s+/g,' '));ok('Đổi tỉ trọng → chỉ tiêu Bảo Lộc 36, cảnh báo tổng 106%',tx.includes('36')&&tx.includes('106%'));
await pg.click('#bReset');await W(300);
tx=await pg.$eval('#team .card',e=>e.textContent.replace(/\s+/g,' '));ok('Khôi phục chỉ tiêu gốc',tx.includes('100%')&&tx.includes('28,8'));
ok('Khôi phục chỉ tiêu không xóa số điện thoại',await pg.$eval('[data-f=phone][data-t=quang]',e=>e.value)==='0905 123 456');
// avatar upload
fs.writeFileSync('/tmp/av.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==','base64'));
const avIn=await pg.$('input[data-av=quang]');await avIn.uploadFile('/tmp/av.png');await W(800);
st=await pg.evaluate(()=>JSON.parse(localStorage.getItem('sanofrance_tdv_v1')));ok('Đổi ảnh đại diện TDV',st.tdv.find(t=>t.id==='quang').avatar.startsWith('data:image/jpeg'));
await shot('09-doi-ngu');
// admin đổi mật khẩu
await pg.click('#nav [data-v=tk]');await W(150);
await pg.type('#pwOld','123');await pg.type('#pwNew','abc1');await pg.type('#pwNew2','abc2');await pg.click('#pwForm button');await W(200);
ok('Báo lỗi 2 lần nhập mật khẩu khác nhau',(await $t('#pwErr')).includes('không giống'));
await pg.$eval('#pwNew2',e=>e.value='abc1');await pg.click('#pwForm button');await W(300);
ok('Đổi mật khẩu quản trị',(await $t('#pwErr'))==='');
// session persist
await pg.reload();await W(600);ok('Tải lại trang vẫn giữ đăng nhập',!(await vis('#login')));
await pg.click('#bOut');await W(200);
await pg.click('#lgSeg [data-r=admin]');await pg.type('#lgPass','123');await pg.click('#lgBtn');await W(300);ok('Mật khẩu 123 cũ bị từ chối sau khi đổi',(await $t('#lgErr')).includes('Sai'));
// TDV login
await pg.click('#lgSeg [data-r=tdv]');await W(100);
await pg.type('#lgUser','0905-123-456');await pg.$eval('#lgPass',e=>e.value='');await pg.type('#lgPass','0905123456');await pg.click('#lgRem');await pg.click('#lgBtn');await W(500);
ok('TDV đăng nhập bằng SĐT (có dấu gạch)',!(await vis('#login')),await $t('#lgErr'));
ok('TDV vào thẳng trang nhập',await vis('#v-nhap'));
ok('TDV không thấy tab Đội ngũ',!(await vis('#nav [data-v=doi]')));
ok('TDV không thấy nhập Excel',!(await vis('#fImp')));
ok('Ô chọn TDV bị khóa',await pg.$eval('#inTdv',e=>e.disabled&&e.options.length===1&&e.value==='quang'));
const others=await pg.$$eval('#tEnt tbody td:nth-child(3)',t=>t.map(x=>x.textContent));ok('TDV chỉ thấy dòng của mình',others.every(x=>x==='Quang'),[...new Set(others)].join(','));
await shot('10-tdv-nhap');
await pg.setViewport({width:390,height:844,isMobile:true});await W(300);await shot('11-tdv-nhap-mobile');
await pg.click('#nav [data-v=tong]');await W(300);await shot('12-tong-mobile');
await pg.setViewport({width:1440,height:900});
// TDV đổi mật khẩu
await pg.click('#nav [data-v=tk]');await W(200);
await pg.type('#pwOld','0905123456');await pg.type('#pwNew','quang99');await pg.type('#pwNew2','quang99');await pg.click('#pwForm button');await W(300);
ok('TDV đổi mật khẩu',(await $t('#pwErr'))==='');
await pg.click('#bOut');await W(200);
ok('Ghi nhớ số điện thoại',await pg.$eval('#lgUser',e=>e.value)==='0905-123-456');
await pg.$eval('#lgPass',e=>e.value='');await pg.type('#lgPass','0905123456');await pg.click('#lgBtn');await W(300);ok('Mật khẩu cũ của TDV bị từ chối',(await $t('#lgErr')).includes('Sai'));
await pg.$eval('#lgPass',e=>e.value='');await pg.type('#lgPass','quang99');await pg.click('#lgBtn');await W(300);ok('Mật khẩu mới của TDV dùng được',!(await vis('#login')));
await pg.click('#bOut');await W(200);
await pg.$eval('#lgUser',e=>e.value='0999999999');await pg.$eval('#lgPass',e=>e.value='0999999999');await pg.click('#lgBtn');await W(300);ok('SĐT chưa đăng ký bị từ chối',(await $t('#lgErr')).includes('chưa được'));
// admin reset TDV password
await pg.click('#lgSeg [data-r=admin]');await pg.$eval('#lgPass',e=>e.value='');await pg.type('#lgPass','abc1');await pg.click('#lgBtn');await W(400);
await pg.click('#nav [data-v=doi]');await W(200);await pg.click('[data-rs=quang]');await W(300);
await pg.click('#bOut');await W(200);await pg.click('#lgSeg [data-r=tdv]');
await pg.$eval('#lgUser',e=>e.value='0905123456');await pg.$eval('#lgPass',e=>e.value='0905123456');await pg.click('#lgBtn');await W(400);
ok('Quản trị đặt lại mật khẩu TDV về SĐT',!(await vis('#login')));
await pg.click('#bOut');
// xóa dòng (admin)
await pg.click('#lgSeg [data-r=admin]');await pg.$eval('#lgPass',e=>e.value='abc1');await pg.click('#lgBtn');await W(400);
await pg.click('#nav [data-v=nhap]');await W(200);
const before=await pg.$$eval('#tEnt tbody tr',r=>r.length);await pg.click('#tEnt [data-del]');await W(300);
ok('Xóa một dòng',(await pg.$$eval('#tEnt tbody tr',r=>r.length))===before-1);
// backup/restore
await pg.click('#bBak');await W(200);const bak=await pg.$eval('#bak',e=>e.value);ok('Tạo bản sao lưu',bak.length>500);
await pg.$eval('#bak',(e,v)=>e.value=v,bak);await pg.click('#bRes');await W(300);ok('Khôi phục sao lưu',(await $t('#toast')).includes('khôi phục'));
// dark
await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);await pg.click('#nav [data-v=tong]');await W(300);await shot('13-dark');
await pg.click('#bOut');await W(200);await shot('14-login-dark');
await pg.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);
await pg.setViewport({width:390,height:844,isMobile:true});await W(200);await shot('15-login-mobile');
ok('Không có lỗi JavaScript',errs.filter(e=>!/net::ERR|Failed to load resource/.test(e)).length===0,errs.join(' | '));
console.log(R.join('\n'));await br.close();
})().catch(e=>{console.log(R.join('\n'));console.log('CRASH',e);process.exit(1)});
