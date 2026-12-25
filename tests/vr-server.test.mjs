import test from 'node:test';
import assert from 'node:assert/strict';
import {createVRServer} from '../scripts/serve-vr.mjs';

async function withServer(options,run){
  const server=createVRServer(options);
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  try{await run(`http://127.0.0.1:${server.address().port}`);}finally{await new Promise(resolve=>server.close(resolve));}
}
test('wireless viewer requires pairing before serving code or models',async()=>withServer({accessCode:'test-code'},async base=>{
  const home=await fetch(base);assert.match(await home.text(),/Access code/);
  for(const file of ['/app.js','/assets/characters/naruto_rigged.glb'])assert.equal((await fetch(base+file)).status,401);
  const wrong=await fetch(base+'/pair',{method:'POST',body:'code=incorrect'});assert.equal(wrong.status,401);
  const paired=await fetch(base+'/pair',{method:'POST',body:'code=test-code',redirect:'manual',headers:{'x-forwarded-proto':'https'}});
  assert.equal(paired.status,303);const cookie=paired.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);
  const headers={cookie:cookie.split(';')[0]};
  const app=await fetch(base+'/app.js',{headers});assert.equal(app.status,200);assert.match(await app.text(),/createChoreography/);
  assert.equal((await fetch(base+'/.env',{headers})).status,404);
  assert.equal((await fetch(base+'/assets/characters/naruto_sage.glb',{headers})).status,404);
  assert.equal((await fetch(base+'/pair',{method:'POST',body:'code='+'a'.repeat(600)})).status,413);
}));
test('wireless pairing rate limits failed access codes',async()=>withServer({accessCode:'test-code'},async base=>{
  for(let i=0;i<10;i++)assert.equal((await fetch(base+'/pair',{method:'POST',body:'code=incorrect'})).status,401);
  assert.equal((await fetch(base+'/pair',{method:'POST',body:'code=incorrect'})).status,429);
}));
test('local viewer stays available without pairing when no access code is configured',async()=>withServer({},async base=>{
  const home=await fetch(base);assert.equal(home.status,200);assert.match(await home.text(),/Interactive 3D scene/);
  assert.equal((await fetch(base+'/assets/characters/naruto_sage.glb')).status,404);
}));
