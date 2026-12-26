import {clock} from './sim.js';
import {$} from './hud.js';

// The native range handles keyboard, mouse, pen and touch. Scrubbing briefly
// suspends playback and preserves an intentional pause.
export function transport({get,close,unlock}){
 const scrub=$('scrub'),play=$('playback');
 const bar=$('reviewHUD');
 function clean(){
    if(!get())return;
    bar.classList.toggle('clean');
    if(bar.classList.contains('clean'))document.activeElement?.blur();
 }
 $('reviewClean').onclick=clean;
 bar.addEventListener('click',event=>{
   if(event.target===bar&&bar.classList.contains('clean'))clean();
 });
 let draggedWhilePlaying=false;
 function sync(vehicle){
    const viewer=get();
    if(viewer.position===viewer.duration&&viewer.paused)bar.classList.remove('clean');
    const name=['Chase','Cockpit','Director'][viewer.camera];
    if($('shotName').textContent!==name)$('shotName').textContent=name;
    $('reviewTime').textContent=clock(viewer.position);
    $('reviewSpeed').textContent=String(Math.round(vehicle.v*3.6));
    scrub.value=String(viewer.position);
    scrub.style.setProperty('--pos',(viewer.position/viewer.duration*100).toFixed(3)+'%');
    scrub.setAttribute('aria-valuetext',clock(viewer.position));
    play.firstElementChild.firstElementChild.setAttribute('href',viewer.paused?'#resumeIcon':'#pause');
    play.setAttribute('aria-label',viewer.paused?'Play replay':'Pause replay');
 }
 function init(){
    const viewer=get();
    draggedWhilePlaying=false;
    bar.classList.remove('clean');
    $('replayType').textContent=viewer.from==='finish'?'Run replay':'Personal best';
    $('reviewDuration').textContent=clock(viewer.duration);
    scrub.max=String(viewer.duration);
 }
 function toggle(){
   const viewer=get();
   if(!viewer)return;
   viewer.toggle();unlock();
 }
 play.onclick=toggle;
 $('reviewCamera').onclick=()=>get()?.changeCamera();
 $('reviewExit').onclick=close;
 scrub.onpointerdown=()=>{
    const view=get();
    if(!view)return;
    draggedWhilePlaying=!view.paused;
    view.paused=true;view.dirty=true;
 };
 scrub.oninput=()=>get()?.seek(+scrub.value);
 function release(){
    const view=get();
    if(draggedWhilePlaying&&view&&view.position<view.duration){
       view.paused=false;view.dirty=true;
    }
    draggedWhilePlaying=false;
 }
 scrub.onpointerup=scrub.onpointercancel=scrub.onchange=release;
 return {sync,init,toggle,clean};
}
