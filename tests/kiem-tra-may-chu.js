const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
class Range{constructor(s,r,c,nr,nc){Object.assign(this,{s,r,c,nr,nc})}
 getValue(){return (this.s.d[this.r-1]||[])[this.c-1]??''} setValue(v){this.s.set(this.r,this.c,v);return this}
 setValues(vs){vs.forEach((row,i)=>row.forEach((v,j)=>this.s.set(this.r+i,this.c+j,v)));return this}
 getValues(){const o=[];for(let i=0;i<this.nr;i++){const row=[];for(let j=0;j<this.nc;j++)row.push((this.s.d[this.r-1+i]||[])[this.c-1+j]??'');o.push(row)}return o}
 setNumberFormat(){return this}}
class Sheet{constructor(n){this.n=n;this.d=[]}
 set(r,c,v){while(this.d.length<r)this.d.push([]);this.d[r-1][c-1]=v}
 getLastRow(){return this.d.length} getLastColumn(){return Math.max(0,...this.d.map(r=>r.length))}
 appendRow(a){this.d.push([...a])}
 getRange(a,b,c,d){if(typeof a==='string'){if(a==='A1')return new Range(this,1,1,1,1);return new Range(this,1,2,1,1)}return new Range(this,a,b,c||1,d||1)}
 getDataRange(){return new Range(this,1,1,Math.max(1,this.d.length),Math.max(1,this.getLastColumn()))}
 deleteRow(i){this.d.splice(i-1,1)} clearContents(){this.d=[]} setFrozenRows(){}}
const sheets={};const ss={getSheetByName:n=>sheets[n]||null,insertSheet:n=>sheets[n]=new Sheet(n)};
const cache={};
const ctx={SpreadsheetApp:{getActiveSpreadsheet:()=>ss},
 Utilities:{getUuid:()=>crypto.randomUUID(),computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()],base64Encode:b=>Buffer.from(b.map(x=>x&255)).toString('base64'),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},formatDate:(d)=>d.toISOString().slice(0,10)},
 CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>cache[k]=v})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Session:{getScriptTimeZone:()=>'Asia/Ho_Chi_Minh'},
 HtmlService:{createHtmlOutputFromFile:()=>({setTitle(){return this},addMetaTag(){return this}})},
 ContentService:{createTextOutput:s=>({s,setMimeType(){return this}}),MimeType:{JSON:1}},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('/mnt/project-files/sanofrance-dashboard/google-apps-script/Code.gs','utf8')+';this.API={doGet,setup,login,getAll,saveBatch,deleteEntry,importRows,saveConfig,saveAvatar,changePass,resetPass,doPost};',ctx);
const A=ctx.API;const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' — '+i:''));
const thr=(f)=>{try{f();return ''}catch(e){return e.message}};
A.doGet();ok('setup tạo 4 trang tính',['DoanhSo','CauHinh','Avatar','MatKhau'].every(n=>sheets[n]));
ok('Nạp 24 dòng số liệu tuần',sheets.DoanhSo.d.length===25);
ok('Sai mật khẩu admin',thr(()=>A.login('admin','','1')).includes('Sai'));
const ad=A.login('admin','','123');ok('Đăng nhập admin',ad.role==='admin'&&!!ad.token);
let all=JSON.parse(A.getAll(ad.token));ok('getAll trả 6 TDV, 24 dòng',all.tdv.length===6&&all.entries.length===24);
const s0=all.entries.reduce((a,e)=>a+e.amt,0);ok('Tổng dữ liệu gốc 687,4',Math.abs(s0-687.42)<0.1,String(s0));
ok('Phiên giả bị từ chối',thr(()=>A.getAll('xx')).includes('hết hạn'));
all.tdv[0].phone='0905123456';A.saveConfig(ad.token,JSON.stringify({tdv:all.tdv,wt:all.wt}));
ok('Số chưa đăng ký bị từ chối',thr(()=>A.login('tdv','0911','0911')).includes('chưa'));
const q=A.login('tdv','0905 123 456','0905123456');ok('TDV đăng nhập bằng SĐT',q.tdv==='quang');
A.saveBatch(q.token,{tdv:'quang',date:'2026-12-10',kind:'ngay',rows:[{area:'Bảo Lộc',amt:5.5,note:'a'},{area:'',amt:1}]});
A.saveBatch(q.token,{tdv:'quang',date:'2026-12-10',kind:'ngay',rows:[{area:'Bảo Lộc',amt:6}]});
all=JSON.parse(A.getAll(q.token));const d10=all.entries.filter(e=>e.date==='2026-12-10');
ok('Lưu lại ngày thay thế, không trùng',d10.length===1&&d10[0].amt===6&&d10[0].by==='quang');
ok('TDV không nhập được cho người khác',thr(()=>A.saveBatch(q.token,{tdv:'luu',date:'2026-12-10',kind:'ngay',rows:[]})).includes('chính mình'));
ok('TDV không thấy SĐT người khác',all.tdv.filter(t=>t.id!=='quang').every(t=>!t.phone)&&all.tdv[0].phone==='0905123456');
ok('TDV không sửa được cấu hình',thr(()=>A.saveConfig(q.token,'{}')).includes('quản trị'));
ok('TDV không nhập Excel được',thr(()=>A.importRows(q.token,[])).includes('quản trị'));
A.saveBatch(ad.token,{tdv:'luu',date:'2026-12-01',kind:'thang',rows:[{area:'Lâm Hà',amt:20}]});
ok('Admin nhập cả tháng cho Lưu',JSON.parse(A.getAll(ad.token)).entries.some(e=>e.tdv==='luu'&&e.kind==='thang'&&e.amt===20));
const lid=JSON.parse(A.getAll(ad.token)).entries.find(e=>e.tdv==='luu'&&e.kind==='thang').id;
ok('TDV không xóa được dòng người khác',thr(()=>A.deleteEntry(q.token,lid)).includes('chính mình'));
ok('Admin xóa dòng',A.deleteEntry(ad.token,lid)===true);
ok('Admin nhập Excel',A.importRows(ad.token,[{date:'2026-12-12',tdv:'ha',area:'Ngọc Hồi',amt:2}])===1);
ok('Ảnh quá lớn bị chặn',thr(()=>A.saveAvatar(q.token,'quang','x'.repeat(60000))).includes('lớn'));
A.saveAvatar(q.token,'quang','data:image/jpeg;base64,AAA');ok('TDV đổi ảnh của mình',JSON.parse(A.getAll(ad.token)).tdv[0].avatar.includes('AAA'));
ok('TDV không đổi ảnh người khác',thr(()=>A.saveAvatar(q.token,'luu','')).includes('chính mình'));
ok('Đổi mật khẩu sai mật khẩu cũ',thr(()=>A.changePass(q.token,'x','newpw')).includes('không đúng'));
A.changePass(q.token,'0905123456','newpw');ok('Mật khẩu cũ bị từ chối',thr(()=>A.login('tdv','0905123456','0905123456')).includes('Sai'));
ok('Mật khẩu mới dùng được',A.login('tdv','0905123456','newpw').tdv==='quang');
A.resetPass(ad.token,'quang');ok('Admin đặt lại → về SĐT',A.login('tdv','0905123456','0905123456').tdv==='quang');
A.changePass(ad.token,'123','admin@1');ok('Admin đổi mật khẩu',thr(()=>A.login('admin','','123')).includes('Sai')&&A.login('admin','','admin@1').role==='admin');
const p=A.doPost({postData:{contents:JSON.stringify({fn:'login',args:['admin','','admin@1']})}});const pj=JSON.parse(p.s);ok('doPost login (cho Vercel)',pj.ok&&pj.data.role==='admin');
const p2=JSON.parse(A.doPost({postData:{contents:JSON.stringify({fn:'setup',args:[]})}}).s);ok('doPost chặn hàm không cho phép',!p2.ok);
const p3=JSON.parse(A.doPost({postData:{contents:JSON.stringify({fn:'getAll',args:[pj.data.token]})}}).s);ok('doPost getAll',p3.ok&&JSON.parse(p3.data).entries.length>20);
ok('Trang tính mật khẩu chỉ lưu mã băm',sheets.MatKhau.d.slice(1).every(r=>!String(r[1]).includes('admin@1')));
console.log(R.join('\n'));
