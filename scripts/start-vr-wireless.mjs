import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createVRServer} from './serve-vr.mjs';

const binary=process.env.CLOUDFLARED_PATH;
if(!binary){console.error('Set CLOUDFLARED_PATH to the cloudflared executable.');process.exit(1);}
const code=randomBytes(4).toString('hex');
const server=createVRServer({accessCode:code});
let tunnel;
const stop=()=>{tunnel?.kill('SIGTERM');server.close();};
process.on('SIGINT',stop);process.on('SIGTERM',stop);
server.on('error',error=>{console.error(error.message);process.exitCode=1;});
server.listen(0,'127.0.0.1',()=>{
  console.log(`Headset access code: ${code}`);
  console.log('Temporary Cloudflare relay active. Only share the URL and code with your headset.');
  tunnel=spawn(binary,['tunnel','--no-autoupdate','--url',`http://127.0.0.1:${server.address().port}`,'--protocol','http2'],{stdio:['ignore','pipe','pipe']});
  const output=data=>{
    const text=data.toString();
    const urls=text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/g);
    if(urls)console.log(`Headset URL: ${urls[0]}`);
    process.stderr.write(text);
  };
  tunnel.stdout.on('data',output);tunnel.stderr.on('data',output);
  tunnel.on('error',error=>{console.error(error.message);server.close();process.exitCode=1;});
  tunnel.on('exit',status=>{server.close();if(status)process.exitCode=status;});
});
