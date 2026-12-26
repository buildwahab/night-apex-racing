import {Viewer} from './replay.js';
import {transport} from './transport.js';
import {AutoQuality,budgets} from './quality.js';
import {controller} from './gamepad.js';
import {END,road} from './track.js';
import {read,persist,bestKey,settingsKey,validatedRun,preferencesFrom} from './profile.js';
import './styles.css';
import wordmark from './wordmark.svg';
import {makeRenderer} from './renderer.js';
import {makeWorld} from './world.js';
import {makeWeather} from './weather.js';
import {cameraRig} from './view.js';
import {state,step,zero,DT,clock,sample,record} from './sim.js';
import {clamp,smooth} from './math.js';
import {$,updateHUD,finishHUD} from './hud.js';
import {Motor} from './sound.js';
document.querySelectorAll('.logo').forEach((el,i)=>{el.innerHTML=wordmark.replaceAll('ivory','ivory'+i).replaceAll('ember','ember'+i);});
const query=new URLSearchParams(location.search);
const manual=query.has('capture')||query.has('test');
async function startGame(){
 // Canvas text is drawn immediately when a saved cockpit profile launches.
 // Explicitly load the instrument faces even while the race HUD is hidden.
 const fonts=Promise.allSettled(['italic 700 48px Gauge','500 24px Mono','500 16px Barlow','700 16px Barlow']
    .map(font=>document.fonts.load(font)));
 const ctx=await makeRenderer($('view'));
 const world=makeWorld(ctx),weather=makeWeather(ctx);
 const rig=cameraRig(ctx),motor=new Motor();
 let touch=matchMedia('(pointer:coarse)').matches;
 const useTouch=on=>{
    if(touch===on)return;
    touch=on;
    document.body.classList.toggle('touch',on);
    if(mode==='run'&&ready)launchPrompt();
 };
 document.body.classList.toggle('touch',touch);
 let best=validatedRun(read(bestKey));
 const stored=read(settingsKey);
 const prefs=preferencesFrom(stored);
 if(typeof stored?.motion!=='boolean'&&matchMedia('(prefers-reduced-motion: reduce)').matches)prefs.motion=false;
 // Presentation after the timing line uses a separate parked vehicle pose.
 // The player's time, tape and crossing state stay frozen for the results.
 const park=road(END+16.23);
 const resultPose={...state(),s:park.s,u:2.666,dir:park.h,yaw:park.h,brake:1};
 let a=state(),tape=[],mode='load',time=0,ready=true,elapsed=0,blend=0,flashTime=0,menuTime=0;
 let viewer=null;
 const player=transport({get:()=>viewer,close:leaveReview,unlock:()=>motor.unlock()});
 const auto=new AutoQuality(touch);
 let quality=2,lastFrame,accumulator=0,interrupted=false,reloadDelay;
 let holdTitle=false,measureLaunch=true,deviceVersion=0;
 const keys=new Set(),pointers=new Map();
 const pollPad=controller(()=>navigator.getGamepads?.());
 let pad={gas:0,brake:0,steer:0,slide:false},usingPad=false;
 function padMode(on){
   if(usingPad===on)return;
   usingPad=on;
   document.body.classList.toggle('gamepad',on);
   if(mode==='run'&&ready)launchPrompt();
 }
 const presets=['Auto','Low','Balanced','High','Ultra'];
 const viz=()=>document.body.dataset.mode=mode;
 const is=(...codes)=>codes.some(c=>keys.has(c));
 const button=(name)=>[...pointers.values()].includes(name);
 function clear(){
   keys.clear();pointers.clear();
   document.querySelectorAll('[data-input]').forEach(b=>b.classList.remove('pressed'));
 }
 function controls(){
    return {
     gas:is('KeyW','ArrowUp')||button('gas')?1:pad.gas,
     brake:is('KeyS','ArrowDown')||button('brake')?1:pad.brake,
     steer:(+(is('KeyD','ArrowRight')||button('right'))- +(is('KeyA','ArrowLeft')||button('left')))||pad.steer,
     slide:is('Space')||button('slide')||pad.slide
    };
 }
 function resize(){
   holdTitle=false;
   const level=manual&&query.has('q')?Number(query.get('q')):prefs.quality?prefs.quality-1:auto.detail;
   quality=Number.isInteger(level)?clamp(level,0,3):auto.detail;
   const cap=prefs.quality?budgets[quality]:auto.budget;
   const scale=manual?1:Math.min(Math.max(1,devicePixelRatio),Math.sqrt(cap/(innerWidth*innerHeight)));
   ctx.resize(innerWidth,innerHeight,scale,quality);
   auto.reset();
 }
 function preferences(){
   motor.enabled=prefs.sound;
   ctx.U.uMotion.value=+prefs.motion;
   document.body.classList.toggle('still',!prefs.motion);
   $('motion').lastElementChild.textContent=prefs.motion?'Full':'Low';
   $('assist').lastElementChild.textContent=prefs.assist?'On':'Off';
   $('soundBtn').firstChild.firstChild.setAttribute('href',prefs.sound?'#sound':'#mute');
   $('soundBtn').setAttribute('aria-pressed',String(prefs.sound));
   $('graphics').lastElementChild.textContent=presets[prefs.quality];
   $('cameraOption').lastElementChild.textContent=prefs.camera?'Cockpit':'Chase';
   $('ghost').lastElementChild.textContent=prefs.ghost?'On':'Off';
   $('audioOption').lastElementChild.textContent=prefs.sound?'On':'Off';
   $('pb').hidden=!best;
   if(best)$('pb').textContent='Best  '+clock(best.time);
 }
 function pref(key,value){
    prefs[key]=value;preferences();
    if(key==='quality')resize();
    if(mode==='pause')draw();
    persist(settingsKey,prefs);
 }
 function toggleSound(){
    pref('sound',!prefs.sound);
    if(prefs.sound)motor.unlock();
    motor.update(a,mode==='run',prefs.camera,time,ctx.U.uCover.value);
 }
 function show(message,duration=1.7){
   $('message').textContent=message;$('message').hidden=!message;
   flashTime=duration;
 }
 function panel(which){
   mode=which;clear();viz();
   const finish=mode==='finish',setup=mode==='setup';
   $('settings').hidden=finish;$('results').hidden=!finish;
   $('again').parentElement.hidden=setup&&!best;
   $('again').hidden=finish||setup;$('menu').hidden=setup;
   $('review').hidden=!finish&&!(setup&&best);
   $('review').textContent=setup?'Replay best':'Watch replay';
   if(!finish){
      $('panelTitle').textContent=setup?'Setup':'Paused';
      $('subTitle').textContent='Kurose Pass';
   }
   $('primary').textContent=finish?'Retry trial':setup?'Back':'Resume';
   preferences();motor.update(a,false,0);
 }
 function watch(){
    const source=mode==='finish'?{time:a.time,tape,splits:a.splits}:best;
    if(!source||!['finish','setup'].includes(mode))return;
    viewer=new Viewer(source,prefs.camera,mode);
    clear();mode='replay';viz();player.init();
    motor.unlock();lastFrame=undefined;accumulator=0;
 }
 function leaveReview(){
    if(!viewer)return;
    const back=viewer.from;
    viewer=null;
    panel(back);lastFrame=undefined;accumulator=0;
 }
 function home(){
    clear();a=state();mode='home';viz();ready=true;blend=0;menuTime=0;
    preferences();motor.update(a,false,0);
 }
 function launchPrompt(){
   show(usingPad?'Hold RT to launch':touch?'Hold GAS to launch':'Hold W or ↑ to launch',6000);
 }
 function begin(restart=false){
    viewer=null;a=state();tape=[];record(tape,a);
    mode='run';viz();ready=true;elapsed=0;blend=restart||!prefs.motion?1:0;accumulator=0;
    launchPrompt();
    motor.unlock();
    updateHUD(a,best,null);
 }
 function pause(){
   if(mode==='run')panel('pause');
   else if(viewer){viewer.paused=true;viewer.dirty=true;motor.update(a,false,0);}
 }
 function primary(){
   if(mode==='finish')begin(true);
   else if(mode==='setup')home();
   else if(mode==='pause'){
     mode='run';viz();accumulator=0;lastFrame=undefined;
     motor.unlock();motor.update(a,true,prefs.camera,time,ctx.U.uCover.value);
   }
 }
 function readPad(){
    pad=pollPad();
    if(pad.lost){
       if(usingPad)pause();
       padMode(false);return;
    }
    if(!pad.available||!pad.active)return;
    useTouch(false);padMode(true);
    const {confirm,back,camera,retry,pause:menu,up,down,left,right}=pad.press;
    if(viewer){
       if(back)leaveReview();
       else if(menu||confirm)player.toggle();
       else if(camera)viewer.changeCamera();
       else if(pad.press.clean)player.clean();
       else if(left||right)viewer.seek(viewer.position+(left?-5:5));
       else if(retry)begin(true);
       return;
    }
    if(mode==='run'){
       if(menu||back)pause();
       else if(retry)begin(true);
       else if(camera)pref('camera',1-prefs.camera);
       return;
    }
    if(menu)return mode==='home'?begin():primary();
    if(retry&&mode!=='setup')return begin(true);
    if(back){
       if(mode==='home')panel('setup');
       else if(mode==='finish')home();
       else primary();
       return;
    }
    const panelRoot=mode==='home'?$('home'):$('overlay');
    if(up||down||left||right){
       const actions=[...panelRoot.querySelectorAll('button')].filter(e=>e.getClientRects().length);
       const old=actions.indexOf(document.activeElement);
       const dir=(up||left)?-1:1;
       const i=old<0?(dir>0?0:actions.length-1):(old+dir+actions.length)%actions.length;
       actions[i]?.focus();
    }else if(confirm){
       const focused=document.activeElement;
       if(focused instanceof HTMLButtonElement&&panelRoot.contains(focused))focused.click();
       else if(mode==='home')begin();
       else primary();
    }else if(mode==='home'&&pad.gas>.12)begin();
 }
 function advance(dt,cmd=controls()){
    if(mode==='pause')return;
    if(viewer){viewer.advance(dt);return;}
    time+=dt;
    if(mode==='finish')return;
    if(mode==='home'||mode==='setup'){menuTime+=dt;return;}
    if(mode!=='run')return;
    elapsed+=dt;blend=clamp(blend+dt*1.19);
    if(ready&&cmd.gas>.02){ready=false;show('');}
    if(ready)return;
    const count=a.splits.length;
    step(a,cmd,prefs.assist);
    record(tape,a);
    if(a.finished){
      finishHUD(a,best);
      if(!best||a.time<best.time){
        best={time:a.time,tape,splits:a.splits};
        if(!persist(bestKey,best))$('subTitle').textContent='Session best · save unavailable';
      }
      panel('finish');
    }else if(a.splits.length>count){
      show('Sector 0'+(count+1)+'   '+clock(a.splits[count]-(a.splits[count-1]||0)),2.1);
    }
    if(flashTime>0&&(flashTime-=dt)<=0)show('');
 }
 function draw(custom){
    if(interrupted)return;
    const isMenu=mode==='home'||mode==='setup';
    const opponent=best&&prefs.ghost&&a.time<=best.time&&!isMenu&&!viewer&&mode!=='finish'?sample(best.tape,a.time):null;
    const parked=mode==='finish';
    const vehicle=viewer?viewer.pose():parked?resultPose:a;
    const cameraMode=viewer?viewer.camera:parked?0:prefs.camera;
    const now=viewer?viewer.position:time;
    world(vehicle.s,quality);
    rig.set(vehicle,{mode,menu:isMenu,time:now,cameraMode,blend:viewer?1:blend,ghostPose:opponent,custom});
    weather(vehicle,quality);ctx.render(world);
    if(mode==='run')updateHUD(a,best,best&&a.s>2?sample(best.tape,a.s,1):null,opponent);
    if(viewer)player.sync(vehicle);
    motor.update(vehicle,viewer?!viewer.paused:mode==='run',cameraMode===1,now,ctx.U.uCover.value);
 }
 function loop(now){
   if(interrupted){requestAnimationFrame(loop);return;}
   const raw=lastFrame===undefined?1/60:Math.max(0,(now-lastFrame)*.001);
   lastFrame=now;
   const dt=Math.min(raw,.125);
   if(!document.hidden)readPad();
   // After two severe stalls, retain the completed title at its original
   // resolution until launch. Menus and all input remain interactive.
   if(holdTitle){
     if(mode==='home'||mode==='setup'){requestAnimationFrame(loop);return;}
     resize();lastFrame=undefined;
   }
   if(!document.hidden&&mode!=='pause'&&(!viewer?.paused||viewer.dirty)){
     if(!prefs.quality&&mode!=='setup'&&auto.observe(raw))resize();
     accumulator+=dt;
     const input=controls();
     while(accumulator>=DT){advance(DT,input);accumulator-=DT;}
     draw();
   }
   requestAnimationFrame(loop);
 }
 const codeSet=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyM','KeyC','KeyP','KeyG','KeyR','Escape','Enter','Space','Home','End','KeyH'];
 window.addEventListener('keydown',e=>{
   if(interrupted||!codeSet.includes(e.code)||e.metaKey||e.altKey||e.ctrlKey)return;
   if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;
   e.preventDefault();
   useTouch(false);padMode(false);
   keys.add(e.code);
   if(e.repeat)return;
   if(e.code==='KeyM')return toggleSound();
   if(viewer){
      if(e.code==='Escape')leaveReview();
      else if(e.code==='KeyC')viewer.changeCamera();
      else if(e.code==='KeyH')player.clean();
      else if(e.code==='KeyR')begin(true);
      else if(['Space','KeyP','Enter'].includes(e.code))player.toggle();
      else if(e.code==='Home')viewer.seek(0);
      else if(e.code==='End')viewer.seek(viewer.duration);
      else if(['ArrowLeft','ArrowRight'].includes(e.code))viewer.seek(viewer.position+(e.code==='ArrowLeft'?-5:5));
      return;
   }
   if(e.code==='KeyC'&&mode!=='finish')return pref('camera',1-prefs.camera);
   if(e.code==='KeyG')return pref('ghost',!prefs.ghost);
   if(mode==='home'){
     if(['Enter','Space','KeyW','ArrowUp'].includes(e.code))begin();
     else if(e.code==='Escape')panel('setup');
   }else if(e.code==='KeyR'&&mode!=='setup')begin(true);
   else if(mode==='run'){
     if(e.code==='Escape'||e.code==='KeyP')pause();
   }else if(e.code==='Escape'&&mode==='finish')home();
   else if(e.code==='Escape'||e.code==='Enter'||e.code==='KeyP')primary();
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 // A pointer click on the camera must not make the next handbrake press
 // operate the focused button. Tab and controller focus remain actionable.
 document.addEventListener('click',e=>{
    const clicked=e.target.closest?.('button');
    if(e.detail&&clicked===document.activeElement)clicked.blur();
 });
 window.addEventListener('pointerdown',e=>{
   padMode(false);
   if(e.pointerType==='touch')useTouch(true);
   else if(e.pointerType==='mouse'&&mode==='home')useTouch(false);
 },{capture:true});
 window.addEventListener('blur',()=>{clear();if(!manual)pause();});
 window.addEventListener('resize',()=>{measureLaunch=false;if(!interrupted){resize();draw();}});
 // Three restores targets, textures and shaders after a device reset.
 // Hold the game clock and the replay, then leave driving paused for safety.
 const screens=[...document.querySelectorAll('.screen')];
 const interruption=$('interruption'),reload=$('reconnect');
 reload.onclick=()=>window.location.reload();
 $('view').addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    deviceVersion++;interrupted=true;pause();clear();
    for(const s of screens)s.inert=true;
    interruption.hidden=false;
    reloadDelay=setTimeout(()=>{
       reload.hidden=false;
       interruption.querySelector('span').textContent='Reconnecting is taking longer than usual. Reloading ends this run.';
    },12000);
 });
 $('view').addEventListener('webglcontextrestored',()=>{
    clearTimeout(reloadDelay);
    reload.hidden=true;interruption.hidden=true;
    interruption.querySelector('span').textContent='Your run is on hold while the browser reconnects.';
    for(const s of screens)s.inert=false;
    interrupted=false;lastFrame=undefined;accumulator=0;
    resize();draw();
 });
 document.addEventListener('visibilitychange',()=>{measureLaunch=false;if(document.hidden){pause();clear();}lastFrame=undefined;});
 const touchButtons=[...document.querySelectorAll('[data-input]')];
 function touchState(id,next){
    if(next)pointers.set(id,next);
    else pointers.delete(id);
    for(const b of touchButtons)b.classList.toggle('pressed',button(b.dataset.input));
 }
 for(const b of touchButtons){
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      touchState(e.pointerId,b.dataset.input);
    });
    b.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-input]');
      if(el&&el.parentNode===b.parentNode&&el.dataset.input!==pointers.get(e.pointerId)){
         touchState(e.pointerId,el.dataset.input);
      }
    });
    for(const evt of ['pointerup','pointercancel','lostpointercapture']){
       b.addEventListener(evt,e=>touchState(e.pointerId,null));
    }
 }
 $('start').onclick=()=>begin();$('pauseBtn').onclick=pause;$('setup').onclick=()=>panel('setup');
 $('review').onclick=watch;
 $('primary').onclick=primary;$('menu').onclick=home;$('again').onclick=()=>begin(true);
 $('cameraBtn').onclick=$('cameraOption').onclick=()=>pref('camera',1-prefs.camera);
 $('soundBtn').onclick=$('audioOption').onclick=toggleSound;
 $('graphics').onclick=()=>pref('quality',(prefs.quality+1)%presets.length);
 $('ghost').onclick=()=>pref('ghost',!prefs.ghost);
 $('motion').onclick=()=>pref('motion',!prefs.motion);
 $('assist').onclick=()=>pref('assist',!prefs.assist);
 window.addEventListener('contextmenu',e=>e.preventDefault());
 preferences();resize();
 await fonts;await document.fonts.ready;
 home();
 const launchAt=performance.now();
 draw();
 window.ready=true;
 if(manual){
    window.__apex={
       get state(){return {...a,mode,ready,quality,replay:viewer?.summary()||null,settings:{...prefs},controller:usingPad,timeScene:time,best:best?.time,ghost:rig.ghost.visible,cam:prefs.camera,view:ctx.res,
          eye:{position:ctx.camera.position.toArray(),forward:ctx.camera.getWorldDirection(ctx.camera.position.clone()).toArray(),fov:ctx.camera.fov},
          renderer:{...ctx.renderer.info.render}};},
       tick(count,commands,render=true){
          readPad();
          for(let i=0;i<count;i++)advance(DT,Array.isArray(commands)?commands[i]:commands);
          if(render)draw();
          return this.state;
       },
       frame(){draw();return this.state;},
    };
    if(__DEV__)window.draw=o=>{
      a={...state(),...o};mode='run';viz();blend=1;time=o.time||0;draw(o);return {...ctx.renderer.info.render};
    };
 }else{
    // Starting with a fill of the reflection cache can saturate a software
    // GPU. Pace the initial work while controls are live. Never wait on
    // the graphics thread or query device strings. One very slow compile
    // alone does not trigger a graphics change.
    const gl=ctx.renderer.getContext();
    let fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    let submitted=performance.now(),started=launchAt,probe=false;
    const version=deviceVersion;
    measureLaunch=measureLaunch&&!document.hidden;
    function firstFrame(){
       if(version!==deviceVersion||interrupted||gl.isContextLost()){
          requestAnimationFrame(loop);
          return;
       }
       const age=performance.now()-submitted;
       if(fence&&age<4000&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
          requestAnimationFrame(firstFrame);
          return;
       }
       if(fence)gl.deleteSync(fence);
       const elapsed=performance.now()-started;
       if(measureLaunch&&!document.hidden&&!prefs.quality&&mode!=='pause'){
          if(!probe&&elapsed>540){
             started=performance.now();
             if(quality>1)ctx.prefetch(world);
             else draw();
             fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
             submitted=performance.now();probe=true;
             requestAnimationFrame(firstFrame);
             return;
          }
          if(probe&&elapsed>210&&auto.change(0)){
             holdTitle=mode==='home'||mode==='setup';
             if(!holdTitle)resize();
          }
       }
       lastFrame=undefined;
       requestAnimationFrame(loop);
    }
    requestAnimationFrame(firstFrame);
 }
}
startGame().catch(err=>{
 console.error(err);
 $('loadText').textContent='Could not start WebGL 2. Enable hardware acceleration and reload.';
 $('loadingLine').hidden=true;
});
