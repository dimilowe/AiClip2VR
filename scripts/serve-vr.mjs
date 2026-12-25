import http from 'node:http';
import {readFile, stat, realpath} from 'node:fs/promises';
import {randomBytes, timingSafeEqual} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const routes = [
  ['/vendor/', path.join(root, 'node_modules/three')],
  ['/assets/', path.join(root, 'video-projects/vr-fight-prototype/assets')],
  ['/', path.join(root, 'vr-viewer')],
];
const assetPaths = new Set(['/assets/environment/naruto_sala_examen_chunnin.glb','/assets/characters/naruto_rigged.glb']);
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.glb':'model/gltf-binary', '.json':'application/json', '.png':'image/png'};
const equal = (a,b) => {const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length && timingSafeEqual(x,y);};
const pairingPage = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AiClip2VR · Pair headset</title><style>body{font:18px system-ui;background:#182128;color:#fff;max-width:430px;padding:70px 24px;margin:auto}h1{color:#f5a952}p{line-height:1.6;color:#b8c0c5}input,button{display:block;box-sizing:border-box;width:100%;font:inherit;padding:16px;border-radius:8px;margin-top:16px}input{background:#25343e;color:white;border:1px solid #8a979e}button{background:#f5a952;border:0;color:#182128}</style><h1>AiClip2VR</h1><p>Enter the access code shown on your Mac to open the private scene.</p><form method="post" action="/pair"><label for="code">Access code</label><input id="code" name="code" type="password" required maxlength="128" autocomplete="off" autocapitalize="none"><button>Open scene</button></form></html>`;

export function createVRServer({accessCode=''}={}) {
  const session=randomBytes(32).toString('hex');
  let attempts=0,windowStart=Date.now();
  return http.createServer(async (req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(accessCode) {
        if(pathname==='/pair' && req.method==='POST') {
          if(Date.now()-windowStart>60000){attempts=0;windowStart=Date.now();}
          if(attempts>=10){res.writeHead(429,{'Retry-After':'60'});res.end('Too many attempts. Wait one minute.');return;}
          let body='';
          for await(const chunk of req){body+=chunk.toString();if(body.length>512){res.writeHead(413);res.end();return;}}
          const code=new URLSearchParams(body).get('code') || '';
          if(!equal(code,accessCode)){attempts++;res.writeHead(401,{'Content-Type':'text/html'});res.end(pairingPage);return;}
          const secure=req.headers['x-forwarded-proto']==='https' ? '; Secure' : '';
          res.writeHead(303,{'Location':'/','Set-Cookie':`vr_session=${session}; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600${secure}`});res.end();return;
        }
        const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('vr_session='))?.slice(11)||'';
        if(!equal(cookie,session)) {
          if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(req.method==='HEAD'?undefined:pairingPage);}
          else {res.writeHead(401);res.end('Pair your headset at the site home page first.');}
          return;
        }
      }
      if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
      // Only the two active models are exposed, including in authenticated mode.
      if(pathname.startsWith('/assets/')&&!assetPaths.has(pathname)){res.writeHead(404);res.end('Not found');return;}
      const [prefix,base]=routes.find(([prefix])=>pathname.startsWith(prefix));
      const file=path.resolve(base,pathname.slice(prefix.length)||'index.html');
      if(!file.startsWith(base+path.sep)){res.writeHead(403);res.end();return;}
      const resolved=await realpath(file);
      if(!resolved.startsWith((await realpath(base))+path.sep)){res.writeHead(403);res.end();return;}
      if(!(await stat(resolved)).isFile())throw new Error('Not a file');
      const data=await readFile(resolved);
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':data.length});
      res.end(req.method==='HEAD'?undefined:data);
    } catch {res.writeHead(404);res.end('Not found');}
  });
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||4173),host=process.env.HOST||'127.0.0.1';
  const accessCode=process.env.VR_ACCESS_CODE||'';
  const server=createVRServer({accessCode});
  server.listen(port,host,()=>console.log(`AiClip2VR: http://${host}:${port}${accessCode?' (access code required)':''}`));
  server.on('error',error=>{console.error(error.message);process.exitCode=1;});
}
