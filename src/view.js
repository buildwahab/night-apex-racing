import {trackingShot} from './director.js';
import {makeGhost} from './ghost.js';
import {makeCockpit} from './cockpit.js';
import * as T from 'three';
import {road,point} from './track.js';
import {chaseHeading,containChase} from './follow.js';
import {lerp,smooth,wrapAngle} from './math.js';
import {createCar} from './car.js';
const up=new T.Vector3(0,1,0);
const pos=(t,u,v=0,w=0)=>new T.Vector3(...point(t,u,v,w));
const axis=(t,yaw)=>{
 const normal=new T.Vector3(-t.cos*t.bank-t.sin*t.g,1,-t.sin*t.bank+t.cos*t.g).normalize();
 const direction=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)).projectOnPlane(normal).normalize();
 const right=direction.clone().cross(normal).normalize();
 return {normal,direction,right,basis:new T.Matrix4().makeBasis(right,normal,direction.clone().negate())};
};
function move(root,a){
 const t=road(a.s);
 const basis=axis(t,a.yaw);
 root.position.copy(pos(t,a.u));
 root.quaternion.setFromRotationMatrix(basis.basis);
 const {shell,wheels}=root.userData;
 if(shell){
   shell.rotation.z=a.lat*.0026;
   shell.rotation.x=a.accel*.0024;
   shell.position.y=.003*Math.sin(a.travel*2.02)*smooth(1,12,a.v);
   for(const m of wheels){
     m.rotation.order='YXZ';
     m.rotation.x=-a.travel/.345;
     if(m.position.z<0)m.rotation.y=-a.steer*lerp(.42,.135,smooth(2,29,a.v));
   }
 }
 return {t,...basis};
}
export function cameraRig(ctx){
 const {camera,U,scene}=ctx;
 const car=createCar(ctx);
 const interior=makeCockpit(ctx);
 const rival=makeGhost(ctx,car);
 function set(a,{time,menu=0,mode='home',cameraMode=0,ghostPose=null,blend=1,custom=null}){
   car.userData.detail(ctx.res.detail);
   const {t,normal,direction,right}=move(car,a);
   U.rigTravel.value=1;
   const {position:origin}=car;
   U.uOrigin.value.copy(origin);U.uUp.value.copy(normal);
   U.uF.value.copy(direction);U.uR.value.copy(right);U.uTime.value=time;
   U.yawRate.value=a.rate;U.bodySlip.value=a.slip;
   U.uSpeed.value=a.v;U.uBrake.value=menu||mode==='finish'?1:Math.max(a.brake,a.hand);
   rival.update(a,ghostPose,move);
   const speed=smooth(0,46,a.v);
   const landscape=smooth(.75,1.61,camera.aspect);
   const cam=pos(t,a.u),aim=pos(t,a.u);
   const start=road(0);
   const from=(x,y,z)=>pos(start,x,y,z);
   const glide=U.uMotion.value*(.446-.5*Math.cos(time*.371+.533));
   const portraitShift=1-landscape;
   const homePos=from(2.72-.63*glide-.98*portraitShift,1.095+.29*glide,-5.21-.43*glide-1.42*portraitShift);
   const homeAim=from(-.134+.47*glide+.08*portraitShift,1.036+.07*glide,.46+.72*glide);
   let fov=53.6+5.2*speed+portraitShift*17;
   const follow=axis(t,chaseHeading(a,t));
   const trailing=5.85+.62*speed+portraitShift*.58;
   cam.addScaledVector(follow.direction,-trailing)
      .addScaledVector(normal,1.99+.14*speed).addScaledVector(follow.right,a.lat*.019);
   aim.addScaledVector(follow.direction,4.18+.62*speed)
      .addScaledVector(normal,.48+.22*speed).addScaledVector(follow.right,.012*a.lat);
   const phase=wrapAngle(road(a.s+14+a.v*.21).h-t.h);
   aim.addScaledVector(follow.right,phase*.90);
   containChase(cam,aim,a.s-trailing);
   let roll=-.33*t.bank+.002*a.lat;
   car.visible=true;
   const inside=cameraMode===1&&blend>=.999&&!menu;
   car.userData.halos.visible=!inside;
   if(inside){
      cam.copy(origin).addScaledVector(direction,.12).addScaledVector(normal,1.109).addScaledVector(right,.299);
      aim.copy(cam).addScaledVector(direction,8.1).addScaledVector(normal,-.34).addScaledVector(right,.38*phase);
      fov=65.+speed*3.+portraitShift*18;
      roll=-t.bank+.002*a.lat;
   }
   if(menu||blend<1){
     const x=menu?0:smooth(0,1,blend);
     cam.lerp(homePos,1-x);aim.lerp(homeAim,1-x);
     fov=lerp(43.6+portraitShift*29.,fov,x);roll*=x;
   }
   if(mode==='replay'&&cameraMode===2){
     const shot=trackingShot(a,camera.aspect);
     cam.set(...shot.position);aim.set(...shot.target);
     fov=shot.fov;roll=shot.roll;U.rigTravel.value=shot.fixed?0:1;
   }
   if(mode==='finish'){
     const orbit=U.uMotion.value*(.5-.5*Math.cos(time*.244));
     const front=(x,y,z)=>pos(t,a.u+x,y,z);
     cam.copy(front(1.104+.39*orbit-.52*portraitShift,1.026+.24*orbit,5.51+.17*orbit+1.18*portraitShift));
     aim.copy(front((-2.184-.034*orbit)*landscape,1.078+.104*orbit,-.11));
     fov=45.33+portraitShift*30.5;
     roll=0;
   }
   if(custom){
      const {x=0,y=1.72,z=-5.1,tx=0,ty=1,tz=3.4}=custom;
      cam.copy(pos(t,+x,+y,+z));aim.copy(pos(t,+tx,+ty,+tz));fov=Number(custom.fov||56);
   }
   camera.position.copy(cam);
   camera.up.copy(up);
   camera.lookAt(aim);
   const shake=(a.hit*.04*Math.sin(a.time*103)+.00092*speed*Math.sin(time*56))*U.rigTravel.value;
   camera.rotateZ((roll+shake)*U.uMotion.value);camera.rotateX(shake*.31*U.uMotion.value);
   camera.fov=fov;camera.updateProjectionMatrix();
   interior.update(a,inside,time);
   document.body.classList.toggle('inside',inside);
 }
 return {set,car,ghost:rival.group};
}
