import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const args=process.argv.slice(2);
const get = (key, fallback) => args.includes(key)?args[args.indexOf(key)+1]:fallback;
const host=get('--host','127.0.0.1'), port=Number(get('--port',3000));
const dev=args.includes('--dev');
const root=fileURLToPath(new URL('..',import.meta.url));
process.chdir(root);
const build = dev ? (await import('./build.mjs')).build : null;
const server = createServer(async(req,res)=>{
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  if(!['/', '/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end();
  try{
    const body=dev ? Buffer.from(await build(false)) : await readFile(resolve('dist/index.html'));
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':body.length,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
    res.end(req.method==='HEAD'?undefined:body);
  }catch(e){console.error(e);res.writeHead(500).end('Build failed. See server console.');}
});
server.listen(port,host,()=>console.log('NIGHT APEX ready on http://'+host+':'+server.address().port+'/'));
