import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const routes = [
  ['/vendor/', path.join(root, 'node_modules/three')],
  ['/assets/', path.join(root, 'video-projects/vr-fight-prototype/assets')],
  ['/', path.join(root, 'vr-viewer')],
];
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.glb':'model/gltf-binary', '.json':'application/json', '.png':'image/png'};
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const server = http.createServer(async (req, res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const [prefix, base] = routes.find(([prefix]) => pathname.startsWith(prefix));
    const file = path.resolve(base, pathname.slice(prefix.length) || 'index.html');
    if (!file.startsWith(base + path.sep)) { res.writeHead(403); res.end(); return; }
    if (!(await stat(file)).isFile()) throw new Error('Not a file');
    const data = await readFile(file);
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream', 'Content-Length':data.length, 'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(port, host, () => console.log(`AiClip2VR: http://${host}:${port}`));
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
