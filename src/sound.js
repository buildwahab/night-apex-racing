import {wheelWater} from './runoff.js';
// Real-time non-musical effects. Each exhaust bank is a pressure waveform
// for three ignition events per two crank rotations. Throttle affects intake,
// exhaust and filtration, while tyre/wiper and impact noises use independent
// portions of a deterministic aperiodic buffer. No samples are downloaded.
import {TAU,random,clamp,smooth} from './math.js';
function bankPulse(ctx,bank){
 const count=93,real=new Float32Array(count),imag=new Float32Array(count);
 const firings=bank?[[.165,.967],[.501,.84],[.832,1.04]]:[[0,1.07],[.336,.862],[.663,.972]];
 for(let k=1;k<count;k++){
    const low=.21+.79*smooth(.5,4,k);
    const amp=low*Math.pow(k,-.54)*Math.exp(-.014*k);
    for(const [phase,power]of firings){
       const a=TAU*phase*k+.64*Math.atan(.126*k);
       real[k]+=power*amp*Math.cos(a);
       imag[k]+=power*amp*Math.sin(a);
    }
 }
 return ctx.createPeriodicWave(real,imag);
}
export class Motor{
 constructor(){this.enabled=true;}
 unlock(){
   if(!this.enabled||!window.AudioContext||this.unavailable)return;
   try{
     if(!this.ctx)this.connect(new AudioContext({latencyHint:'interactive'}));
     if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
   }catch{
     // Audio permission or a missing output device cannot prevent a launch.
     this.unavailable=true;this.ctx=null;
   }
 }
 connect(ctx){
   const gain=(output,v=0)=>{
      const g=ctx.createGain();g.gain.value=v;g.connect(output);return g;
   };
   const filter=(output,type,frequency,q=.62)=>{
      const f=ctx.createBiquadFilter();
      f.type=type;f.frequency.value=frequency;f.Q.value=q;
      f.connect(output);return f;
   };
   const stereo=(output,pan)=>{
      const node=ctx.createStereoPanner();node.pan.value=pan;node.connect(output);return node;
   };
   const compressor=ctx.createDynamicsCompressor();
   compressor.threshold.value=-8;compressor.knee.value=7;compressor.ratio.value=8;
   compressor.attack.value=.003;compressor.release.value=.161;
   compressor.connect(ctx.destination);
   const master=this.master=gain(compressor);
   const bus=this.cabin=filter(master,'lowpass',16200,.59);
   const dry=gain(bus,1);
   const randomValue=random(17872);
   const duration=4.311;
   const air=ctx.createBuffer(1,Math.floor(duration*ctx.sampleRate),ctx.sampleRate);
   const stream=air.getChannelData(0);
   for(let i=0;i<stream.length;i++)stream[i]=randomValue()*2-1;
   const noise=(f,q,pan)=>{
      const source=ctx.createBufferSource(),balance=stereo(dry,pan),volume=gain(balance);
      source.buffer=air;source.loop=true;
      const band=filter(volume,'bandpass',f,q);
      source.connect(band);source.start(0,randomValue()*duration);
      return {band,balance,volume:volume.gain};
   };
   this.rain=[noise(4310,.61,-.81),noise(3880,.51,.79)];
   this.road=[noise(2130,.55,-.62),noise(2060,.53,.59)];
   this.wind=noise(336,.46,0);
   this.grip=noise(1010,3.14,.04);
   this.thump=noise(127,.85,0);
   this.scrape=noise(2180,1.14,0);
   this.gear=noise(720,1.23,0);
   this.wipe=noise(1290,1.35,0);
   this.wash=[noise(1160,.91,-.87),noise(1188,.94,.85)];
   const exhaust=this.exhaust=filter(dry,'lowpass',770,.55);
   this.banks=[0,1].map(i=>{
      const src=ctx.createOscillator();
      const volume=gain(stereo(exhaust,i?.38:-.38));
      src.setPeriodicWave(bankPulse(ctx,i));
      src.frequency.value=9;
      src.connect(volume);src.start();
      return {frequency:src.frequency,volume:volume.gain};
   });
   const intake=ctx.createOscillator(),inlet=gain(exhaust);
   intake.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(8),
     new Float32Array([0,1,.29,.41,.18,.11,.054,.018])));
   intake.frequency.value=54;intake.connect(inlet);intake.start();
   this.intake={frequency:intake.frequency,volume:inlet.gain};
   // Two filtered early echoes with separate reflection times for the open
   // gallery or the enclosed rock tunnel. Neither feeds the dry engine path.
   this.echo=gain(bus);
   for(const [delay,pan]of [[.044,-.68],[.071,.72]]){
      const node=ctx.createDelay(.2);node.delayTime.value=delay;
      dry.connect(node);
      const low=filter(stereo(this.echo,pan),'lowpass',2750,.43);
      node.connect(low);
      const feedback=gain(node,.349);
      low.connect(feedback);
   }
   this.ctx=ctx;
 }
 update(a,running,cockpit,time=0,cover=0,at){
   if(!this.ctx)return;
   const when=at??this.ctx.currentTime;
   const set=(param,v,k=.042)=>param.setTargetAtTime(v,when,k);
   set(this.master.gain,this.enabled&&running?.683:0,.026);
   if(!running||!this.enabled)return;
   const speed=clamp(a.v/46),load=a.gas,cut=a.shift>0?.48:1;
   const rpm=a.rpm*(1.+(.0021+.0029*(1.-speed))*Math.sin(time*21.1));
   const cabin=cockpit?1:0;
   const wet=Number.isFinite(a.s)?wheelWater(a):{left:0,right:0};
   const growl=(.208+.184*load+.037*speed)*cut;
   set(this.cabin.frequency,16200-cabin*11400,.094);
   set(this.echo.gain,cover*(.342-cabin*.085),.11);
   set(this.exhaust.frequency,(cockpit?341:522)+rpm*(.064+.24*load),.043);
   for(let j=0;j<2;j++){
      const motor=this.banks[j];
      const depth=j?wet.right:wet.left;
      set(this.wash[j].band.frequency,741+1398*speed,.061);
      set(this.wash[j].volume,depth*speed*.365,.038);
      set(motor.frequency,rpm/120,.018);
      set(motor.volume,growl*(j?.90:1.),.024);
      set(this.road[j].band.frequency,1240+speed*1290+105*j,.06);
      set(this.road[j].volume,(.017+speed*.113+.047*a.slide)*(1.-.32*cover),.057);
      set(this.rain[j].volume,(.037+.018*speed)*(1.-.93*cover),.12);
   }
   set(this.intake.frequency,rpm/20,.021);
   set(this.intake.volume,(.025+.117*load)*cut*(.59+.44*speed),.031);
   set(this.wind.volume,speed*(.331-.141*cabin),.17);
   set(this.grip.band.frequency,795+a.slide*645+speed*273);
   set(this.grip.balance.pan,clamp(a.lat*.041,-.67,.67));
   set(this.grip.volume,.28*smooth(.16,.99,a.slide)+.048*a.brake*speed,.06);
   set(this.gear.volume,a.shift>0?.11:0,.017);
   set(this.thump.balance.pan,a.hitSide*.43,.018);
   set(this.scrape.balance.pan,a.hitSide*.78,.017);
   set(this.thump.volume,1.86*a.hit*a.hit,.01);
   set(this.scrape.volume,.31*a.hit*speed,.016);
   const phase=clamp((time%2.36)/1.87);
   const blade=Math.abs(Math.sin(TAU*phase));
   set(this.wipe.volume,cabin*(.057*blade+.036*blade**.3),.043);
   set(this.wipe.balance.pan,.53*Math.cos(TAU*phase),.069);
 }
}
