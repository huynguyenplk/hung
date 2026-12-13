const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=require('path').join(__dirname,'..');const h=require(ROOT+'/api/rpc.js');
http.createServer(async(req,res)=>{
 if(req.url.startsWith('/api/rpc'))return h(req,res);
 let f=path.join(ROOT,req.url==='/'?'index.html':req.url.split('?')[0]);
 if(!f.startsWith(ROOT)||!fs.existsSync(f)){res.statusCode=404;return res.end('nf')}
 res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':'text/html; charset=utf-8');fs.createReadStream(f).pipe(res);
}).listen(3000,()=>console.log('ok'));
