import {execFileSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import {pathToFileURL} from 'node:url';
import {stat} from 'node:fs/promises';

// Decode the exported frames as well as probing the H.264 headers. A small
// luminance image catches missing renders, opaque black screens and repeated
// frames without keeping hundreds of full-resolution pictures in RAM.
function inspectMotion(path,frames){
 const w=192,h=108,stride=w*h;
 const raw=execFileSync(process.env.FFMPEG||'ffmpeg',[
    '-v','error','-xerror','-nostdin','-i',path,'-map','0:v:0','-an',
    '-vf','scale=192:108:flags=area,format=gray','-f','rawvideo','pipe:1',
 ],{maxBuffer:(frames+1)*stride});
 assert.equal(raw.length,frames*stride,'The decoder did not return every frame.');
 let minLuma=255,maxLuma=0,leastChange=255,largestChange=0;
 let change=0,duplicates=0;
 for(let f=0;f<frames;f++){
    const start=f*stride,end=start+stride;
    let total=0,delta=0;
    for(let k=start;k<end;k++){
       total+=raw[k];
       if(f)delta+=Math.abs(raw[k]-raw[k-stride]);
    }
    minLuma=Math.min(minLuma,total/stride);
    maxLuma=Math.max(maxLuma,total/stride);
    if(f){
       if(!delta)duplicates++;
       leastChange=Math.min(leastChange,delta/stride);
       largestChange=Math.max(largestChange,delta/stride);
       change+=delta/stride;
    }
 }
 assert.ok(minLuma>3&&maxLuma<250,'A black or white frame was detected.');
 const round=n=>+n.toFixed(3);
 return {minLuma:round(minLuma),maxLuma:round(maxLuma),duplicates,
   smallestDelta:frames===1?null:round(leastChange),largestDelta:round(largestChange),
   meanDelta:frames===1?null:round(change/(frames-1))};
}

export async function verifyVideo(path,expectations={}){
 const probe=process.env.FFPROBE||'ffprobe';
 const get=args=>JSON.parse(execFileSync(probe,['-v','error',...args,'-of','json',path],{encoding:'utf8',maxBuffer:16*1024*1024}));
 const {streams,format}=get(['-show_format','-show_streams','-count_frames']);
 assert.equal(streams.length,1,'Expected a single silent video stream.');
 const [s]=streams;
 const [p,q]=s.avg_frame_rate.split('/').map(Number);
 const fps=p/q,frames=Number(s.nb_read_frames);
 const [r,t]=s.r_frame_rate.split('/').map(Number);
 assert.equal(r/t,fps);
 assert.equal(s.codec_type,'video');assert.equal(s.codec_name,'h264');assert.equal(s.pix_fmt,'yuv420p');
 assert.equal(s.sample_aspect_ratio,'1:1','Pixels must be square.');
 assert.equal(s.field_order,'progressive');
 assert.equal(s.codec_tag_string,'avc1');
 const measured={width:s.width,height:s.height,fps,length:frames,profile:s.profile,
   colorSpace:s.color_space,primaries:s.color_primaries,transfer:s.color_transfer,range:s.color_range,
   scan:s.field_order,aspect:s.display_aspect_ratio};
 for(const [k,v] of Object.entries(expectations))assert.equal(measured[k],v,k);
 assert.ok(Math.abs(Number(format.duration)-frames/fps)<.005,'Unexpected time base.');
 const {packets}=get(['-select_streams','v:0','-show_entries','packet=pts_time,size']);
 const byTime=packets.sort((a,b)=>Number(a.pts_time)-Number(b.pts_time));
 assert.equal(packets.length,frames);
 let bits=0,peak=0;
 for(let i=0;i<byTime.length;i++){
   assert.ok(Math.abs(Number(byTime[i].pts_time)-i/fps)<.001,'Irregular frame timestamps.');
   bits+=Number(byTime[i].size)*8;
   if(i>=fps)bits-=Number(byTime[i-fps].size)*8;
   peak=Math.max(peak,bits);
 }
 assert.ok(Number(format.bit_rate)<25000000&&peak<25000000,'Exceeded the delivery bitrate.');
 return {...measured,duration:format.duration,format:s.codec_name+' '+s.pix_fmt,streams:streams.length,
   averageBitrate:Number(format.bit_rate),peakOneSecond:peak,bytes:(await stat(path)).size,
   decoded:inspectMotion(path,frames)};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const info=await verifyVideo(process.argv[2],{width:1920,height:1080,fps:30,profile:'High',colorSpace:'bt709',primaries:'bt709',transfer:'bt709',range:'tv'});
 assert.ok(Number(info.duration)>=15&&Number(info.duration)<=25);
 assert.equal(info.decoded.duplicates,0,'Consecutive duplicate frames detected.');
 assert.ok(info.decoded.meanDelta>1,'Very little motion in this gameplay export.');
 console.log(info);
}
