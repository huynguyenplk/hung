const puppeteer=require('puppeteer-core'),fs=require('fs');const W=ms=>new Promise(r=>setTimeout(r,ms));
const LIB={'chart.umd.min.js':'/tmp/t/node_modules/chart.js/dist/chart.umd.js'};
const OUT=process.argv[2]||'/tmp/mob';fs.mkdirSync(OUT,{recursive:true});
const DEV={phone:{width:390,height:844,deviceScaleFactor:1,isMobile:true,hasTouch:true},ipad:{width:820,height:1180,deviceScaleFactor:1,isMobile:true,hasTouch:true},ipadL:{width:1180,height:820,deviceScaleFactor:1,isMobile:true,hasTouch:true}};
(async()=>{const br=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const errs=[];
for(const [dn,vp] of Object.entries(DEV)){
 const p=await (await br.createBrowserContext()).newPage();p.on('pageerror',e=>errs.push(e.message));await p.setRequestInterception(true);
 p.on('request',r=>{const u=r.url();if(u.startsWith('http://localhost'))return r.continue();const k=Object.keys(LIB).find(k=>u.endsWith(k));if(k)return r.respond({status:200,contentType:'application/javascript',body:fs.readFileSync(LIB[k])});r.abort()});
 await p.setViewport(vp);await p.goto('http://localhost:3000/');await W(500);
 await p.screenshot({path:`${OUT}/${dn}-00-login.png`});
 await p.click('#lgSeg [data-r=admin]');await p.type('#lgPass','123');await p.click('#lgBtn');await W(1200);
 await p.select('#mSel','2026-11');await W(300);
 const ov=[];
 for(const v of ['tong','tdv','diaban','thang','nhap','doi','bc','tk']){
  await p.$eval(`#nav [data-v=${v}]`,b=>b.click());await W(700);
  await p.screenshot({path:`${OUT}/${dn}-${v}.png`,fullPage:true});
  const w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(w>1)ov.push(v+':'+w);
 }
 for(const k of ['ngay','tuan','ht','thang','mt']){await p.$eval(`#inSeg [data-k=${k}]`,b=>b.click()).catch(()=>{});}
 await p.$eval('#nav [data-v=nhap]',b=>b.click());await W(300);
 for(const k of ['tuan','ht','mt']){await p.$eval(`#inSeg [data-k=${k}]`,b=>b.click());await W(400);await p.screenshot({path:`${OUT}/${dn}-nhap-${k}.png`,fullPage:true})}
 console.log(dn,'tràn ngang:',ov.join(',')||'không');
}
console.log('errs',errs.join('|')||'none');await br.close()})();
