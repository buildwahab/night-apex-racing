// Deterministic, silent screen recording. No image substitutions, camera poses
// or vehicle transforms. Inputs are sampled at the simulation's own 120 Hz.
import {parseArgs} from 'node:util';
import {strict as assert} from 'node:assert';
import {readFile,writeFile,mkdir,rename,open,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {dirname,resolve,basename,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {browser,log} from './browser.mjs';
import {showcase} from './showcase.mjs';
import {state,step,HZ} from '../src/sim.js';
import {road} from '../src/track.js';
import {wheelWater} from '../src/runoff.js';
import {verifyVideo} from './verify-video.mjs';

const opt=parseArgs({options:{
 size:{type:'string',default:'1920x1080'},seconds:{type:'string',default:'24.667'},
 intro:{type:'string',default:'0'},start:{type:'string',default:'12.55'},
 quality:{type:'string',default:'3'},fps:{type:'string',default:'30'},
 view:{type:'string',default:'both'},output:{type:'string',default:'capture/Night-Apex.mp4'},
 frames:{type:'string'},'frames-only':{type:'boolean'},'encode-only':{type:'boolean'},
 help:{type:'boolean'},
}}).values;
if(opt.help){
 console.log([
 'Run npm run build, then npm run capture. The default records the local standalone HTML.',
 'Options: --size 1920x1080  --fps 30  --seconds 24.667  --intro 0  --start 12.55',
 '         --quality 3  --view both|chase|cockpit  --output capture/Night-Apex.mp4',
 '         --frames directory  --frames-only  --encode-only',
 'Re-run the same command to resume missing frames. Use a new directory for different settings.',
 'Environment: BROWSER, FFMPEG, FFPROBE or GPU=1 for an available hardware GPU.',
 ].join('\n'));
 process.exit();
}
const [width,height]=opt.size.split('x').map(Number);
const seconds=Number(opt.seconds),fps=Number(opt.fps),q=Number(opt.quality);
const lead=Math.round(Number(opt.intro)*fps),length=Math.round(seconds*fps),startStep=Math.round(Number(opt.start)*HZ);
const perFrame=HZ/fps;
assert.ok(Number.isInteger(width)&&width>=320&&width<=4096&&width%2===0);
assert.ok(Number.isInteger(height)&&height>=180&&height<=2160&&height%2===0);
assert.ok(Number.isInteger(perFrame)&&fps>=1&&fps<=60,'fps must divide 120');
assert.ok(lead>=0&&length>lead&&length<=120*fps&&startStep>=0);
assert.ok(['both','cockpit','chase'].includes(opt.view)&&[0,1,2,3].includes(q));
assert.ok(!opt['frames-only']||!opt['encode-only']);
const output=resolve(opt.output);
assert.ok(output.toLowerCase().endsWith('.mp4'));
const frameDir=resolve(opt.frames||join(dirname(output),basename(output,'.mp4')+'-frames'));
const html=fileURLToPath(new URL('../dist/index.html',import.meta.url));
const bundled=await readFile(html);
// Only this single build is exposed, exclusively on the local loopback adapter.
const local=createServer((request,response)=>{
   if(request.method!=='GET'||request.url.split('?')[0]!=='/')return response.writeHead(404).end();
   response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bundled.length});
   response.end(bundled);
});
const ffmpeg=process.env.FFMPEG||'ffmpeg';
const probe=process.env.FFPROBE||'ffprobe';
async function exists(file){try{await access(file);return true;}catch{return false;}}
if(!opt['frames-only']){
  for(const app of [ffmpeg,probe]){
     const r=spawnSync(app,['-version'],{stdio:'ignore'});
     if(r.error||r.status!==0)throw new Error('Install '+app+' on PATH or set its environment variable.');
  }
}
await mkdir(frameDir,{recursive:true});
await mkdir(dirname(output),{recursive:true});
const hash=createHash('sha256');
hash.update(bundled);
for(const file of ['./capture.mjs','./showcase.mjs','./driver.mjs',
    '../src/sim.js','../src/math.js','../src/runoff.js','../src/track.js']){
 hash.update(await readFile(new URL(file,import.meta.url)));
}
const manifest={width,height,q,fps,length,lead,startStep,view:opt.view,version:hash.digest('hex')};
const config=join(frameDir,'take.json');
if(await exists(config)){
 assert.deepEqual(JSON.parse(await readFile(config,'utf8')),manifest,
    'This take uses different code or settings. Select another --frames directory.');
}else{
 assert.ok(!opt['encode-only'],'No take has been rendered yet.');
 await writeFile(config,JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
}
const framePath=i=>join(frameDir,'frame-'+String(i).padStart(5,'0')+'.png');
const sequence=[],expected=[];
const telemetry=['frame,video_seconds,clock_seconds,station_m,offset_m,speed_kmh,gear,steering,gas,brake,handbrake,body_slip_degrees,grade_percent,rail_contacts,camera,left_water,right_water'];
const a=state();
const needed=startStep+(length-lead)*perFrame;
const isInside=t=>opt.view==='cockpit'||opt.view==='both'&&(t>=7.83&&t<11.82||t>=21.52&&t<25.72);
for(let n=0;n<needed;n++){
 const input=showcase(a);
 if(a.finished)throw new Error('Take extends past the finish line. Reduce --seconds or --start.');
 sequence.push(input);step(a,input);
 if(n+1>startStep&&(n+1-startStep)%perFrame===0){
    const i=lead+expected.length;
    const water=wheelWater(a);
    expected.push({s:a.s,u:a.u,v:a.v,slip:a.slip});
    telemetry.push([i,(i/fps).toFixed(5),a.time.toFixed(5),a.s.toFixed(3),a.u.toFixed(3),
      (a.v*3.6).toFixed(2),a.gear,a.steer.toFixed(4),a.gas.toFixed(4),a.brake.toFixed(4),
      a.hand.toFixed(4),(a.slip*180/Math.PI).toFixed(3),(road(a.s).g*100).toFixed(2),a.contacts,
      isInside(a.time)?'cockpit':'chase',water.left.toFixed(4),water.right.toFixed(4)].join(','));
 }
}
assert.equal(a.contacts,0,'The showcase driver touched a barrier.');
// Start in motion at the braking zone. The bridge switches to the actual
// cockpit using the same C control as live driving. A take from the grid also
// uses the onboard view for the snow gallery.
assert.equal(expected.length,length-lead);
// A valid take can resume with holes anywhere in the sequence. Check both
// ends and the dimensions, so a truncated PNG is replaced on the next pass.
const signature=Buffer.from('89504e470d0a1a0a','hex');
const terminal=Buffer.from('0000000049454e44ae426082','hex');
async function pngOK(i){
 let file;
 try{
   file=await open(framePath(i),'r');
   const {size}=await file.stat();
   if(size<512)return false;
   const head=Buffer.alloc(24),tail=Buffer.alloc(terminal.length);
   await file.read(head,0,head.length,0);
   await file.read(tail,0,tail.length,size-tail.length);
   return head.subarray(0,8).equals(signature)&&head.toString('ascii',12,16)==='IHDR'&&
       head.readUInt32BE(16)===width&&head.readUInt32BE(20)===height&&tail.equals(terminal);
 }catch(error){
    if(error.code!=='ENOENT')throw error;
    return false;
 }finally{await file?.close();}
}
async function record(){
 const pending=[];
 for(let i=0;i<length;i++)if(!await pngOK(i))pending.push(i);
 if(!pending.length)return;
 const began=Date.now(),b=await browser();
 try{
   const page=await b.newPage({viewport:{width,height},deviceScaleFactor:1});
   page.setDefaultTimeout(180000);
   log(page);
   const problems=[];
   page.on('pageerror',e=>problems.push(e.message));
   page.on('console',msg=>{if(msg.type()==='error')problems.push(msg.text());});
   await page.goto('http://127.0.0.1:'+local.address().port+'/?capture&q='+q);
   await page.waitForFunction(()=>window.__apex);
   await page.keyboard.press('m');
   let started=false,interior=false,prevStep=0,menuStep=0,frame;
   for(const [j,i] of pending.entries()){
     if(i<lead){
        const target=i*perFrame;
        frame=await page.evaluate(n=>window.__apex.tick(n,undefined,true),target-menuStep);
        menuStep=target;
     }else{
        if(!started){
           await page.evaluate(n=>window.__apex.tick(n,undefined,false),lead*perFrame-menuStep);
           await page.keyboard.press('Enter');
           started=true;
        }
        const target=startStep+(i-lead+1)*perFrame;
        if(interior!==isInside(target/HZ)){
          await page.keyboard.press('c');
          interior=!interior;
        }
        frame=await page.evaluate(c=>window.__apex.tick(c.length,c,true),sequence.slice(prevStep,target));
        assert.equal(frame.tick,target);assert.equal(frame.cam,+interior);
        assert.equal(frame.contacts,0);assert.equal(frame.mode,'run');
        // Do not accept a stale HTML build, motion drift or a mismatched
        // recording after resuming. Only the commands cross into the browser.
        for(const [key,value]of Object.entries(expected[i-lead])){
          assert.ok(Math.abs(frame[key]-value)<.00001,'Physics mismatch at frame '+i+' / '+key);
        }
        prevStep=target;
     }
     assert.equal(frame.view.w,width);assert.equal(frame.view.h,height);
     const data=await page.screenshot({type:'png',timeout:180000});
     assert.deepEqual(problems,[]);
     assert.equal(data.readUInt32BE(16),width);assert.equal(data.readUInt32BE(20),height);
     const file=framePath(i);
     await writeFile(file+'.pending',data);await rename(file+'.pending',file);
     if(j<3||j%15===14||j+1===pending.length){
        const elapsed=(Date.now()-began)/1000;
        const eta=(pending.length-j-1)*elapsed/(j+1)/60;
        console.log('Frame',i+1,'/',length,' · ',frame.mode,frame.time.toFixed(3)+'s',frame.s.toFixed(1)+'m',
          ' · ',elapsed.toFixed(1)+'s elapsed',eta.toFixed(1)+' min remaining');
     }
   }
 }finally{await b.close();}
}
if(!opt['encode-only']){
 local.listen(0,'127.0.0.1');await once(local,'listening');
 try{
 for(let attempt=0;;attempt++){
   try{await record();break;}catch(error){
     if(attempt>=2||error.name==='AssertionError'||!/(Target.*closed|crashed|Timeout|temporarily unavailable)/i.test(error.message))throw error;
     console.warn('Restarting capture after browser interruption.',error.message);
   }
 }
 }finally{local.close();}
 await writeFile(join(frameDir,'telemetry.csv'),telemetry.join('\n')+'\n');
}
if(!opt['frames-only']){
  for(let i=0;i<length;i++)assert.ok(await pngOK(i),'Missing frame '+i);
  const temp=output+'.pending.mp4';
  const flags=['-v','warning','-nostdin','-y','-framerate',String(fps),'-start_number','0',
    '-i',join(frameDir,'frame-%05d.png'),'-frames:v',String(length),'-an',
    '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-c:v','libx264','-threads','4','-profile:v','high','-preset','slow',
    '-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709:fullrange=off',
    '-crf','15','-maxrate','18000k','-bufsize','4800k','-g',String(fps*2),
    '-pix_fmt','yuv420p','-movflags','+faststart',
    '-metadata','title=Night Apex | Kurose Pass',
    '-metadata','comment=Real WebGL2 gameplay, recorded with deterministic steering and pedal inputs.',
    temp];
  await new Promise((ok,fail)=>{
     const child=spawn(ffmpeg,flags,{stdio:'inherit'});
     child.on('error',fail);child.on('close',code=>code===0?ok():fail(new Error('FFmpeg returned '+code)));
  });
  console.log(await verifyVideo(temp,{width,height,fps,length,colorSpace:'bt709',primaries:'bt709',transfer:'bt709',range:'tv'}));
  await rename(temp,output);
  console.log('Saved',output);
}
