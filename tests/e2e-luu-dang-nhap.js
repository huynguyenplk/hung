const puppeteer=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));const R=[];const ok=(n,c,i='')=>R.push((c?'PASS ':'FAIL ')+n+(i?' — '+i:''));
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
const ctx=await br.createBrowserContext();
async function pg(c,vp){const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.setRequestInterception(true);p.on('request',r=>r.url().startsWith('http://localhost')?r.continue():r.abort());await p.setViewport(vp||{width:390,height:844,isMobile:true});await p.goto('http://localhost:3000/');await W(700);return p}
const loggedIn=async p=>p.$eval('#login',e=>e.hidden);
let A=await pg(ctx);await A.click('#lgSeg [data-r=admin]');await A.type('#lgPass','123');await A.click('#lgBtn');await W(1000);
ok('Đăng nhập admin',await loggedIn(A));
const ses=await A.evaluate(()=>localStorage.getItem('sf_ses'));ok('Phiên lưu trong localStorage',!!ses);
const tok=JSON.parse(ses).token;const exp=JSON.parse(Buffer.from(tok.split('.')[0],'base64url').toString()).exp;ok('Hạn phiên ~180 ngày',Math.round((exp-Date.now())/864e5)===180,Math.round((exp-Date.now())/864e5)+' ngày');
const ck=(await ctx.cookies?await ctx.cookies():await A.cookies()).find(c=>c.name==='sf_tok');ok('Cookie HttpOnly sf_tok',ck&&ck.httpOnly,JSON.stringify(ck&&{h:ck.httpOnly,exp:ck.expires}));
await A.close();
// đóng tab mở lại
let B=await pg(ctx);ok('Đóng tab mở lại vẫn đăng nhập',await loggedIn(B));
// Safari xóa localStorage → khôi phục từ cookie
await B.evaluate(()=>localStorage.clear());await B.reload();await W(1200);ok('Xóa bộ nhớ trình duyệt vẫn vào được nhờ cookie',await loggedIn(B));
// đăng xuất xóa cookie
await B.click('#bOut');await W(600);await B.reload();await W(1000);ok('Đăng xuất thì phải đăng nhập lại',!(await loggedIn(B)));
// đổi mật khẩu trên máy 1 → máy 2 bị đăng xuất
const c2=await br.createBrowserContext();
await B.click('#lgSeg [data-r=admin]');await B.type('#lgPass','123');await B.click('#lgBtn');await W(1000);
let D=await pg(c2,{width:820,height:1180,isMobile:true});await D.click('#lgSeg [data-r=admin]');await D.type('#lgPass','123');await D.click('#lgBtn');await W(1000);ok('Máy 2 (iPad) đăng nhập',await loggedIn(D));
await B.click('#nav [data-v=tk]');await W(300);await B.type('#pwOld','123');await B.type('#pwNew','456');await B.type('#pwNew2','456');await B.click('#pwForm button[type=submit]');await W(1200);
await B.reload();await W(1200);ok('Máy đổi mật khẩu vẫn đăng nhập',await loggedIn(B));
await D.reload();await W(1500);ok('Máy khác bị yêu cầu đăng nhập lại',!(await loggedIn(D)));
// trả lại mật khẩu
await B.click('#nav [data-v=tk]');await W(300);await B.type('#pwOld','456');await B.type('#pwNew','123');await B.type('#pwNew2','123');await B.click('#pwForm button[type=submit]');await W(1000);
ok('Không lỗi JS',!errs.length,errs.join('|'));console.log(R.join('\n'));await br.close()})();
