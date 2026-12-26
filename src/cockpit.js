// The cockpit has its own near-camera layer. Dashboard, rim, wipers, mirror and
// instrument binnacle are real 3D parts. The forward bonnet uses the exterior loft.
import * as T from 'three';
import {drivingGloves} from './gloves.js';
import {Batch,add,mul,mix3,X,Y,Z} from './geometry.js';
import {TAU,clamp,lerp,smooth} from './math.js';
const shell=0x171b23,soft=0x272d36,hard=0x10141a,alloy=0x858d93;
const cabinVS=`
attribute float kind;attribute vec3 tone;
varying vec3 vN,vP,vC,vLocal;
varying vec2 vUv;
varying float k;
void main(){
 vN=normalMatrix*normal;vP=(modelViewMatrix*vec4(position,1.)).xyz;
 vLocal=position;vC=tone;vUv=uv;k=kind;gl_Position=projectionMatrix*vec4(vP,1.);
}`;
const cabinFS=`
varying vec3 vN,vP,vC,vLocal;
varying vec2 vUv;
varying float k;
uniform sampler2D dash,rearGlass;
uniform vec3 cabinLight,lightDir;
void main(){
 vec3 N=facing(normalize(vN),-vP);
 vec3 view=normalize(-vP);
 float fresnel=pow5(1.-sat(dot(view,N)));
 float up=max(0.,N.y);
 vec3 light=vec3(.205,.29,.40)*(.32+.76*up)+cabinLight*(.18+.39*up);
 float gloss=mix(.13,.85,smoothstep(0.,2.,k));
 vec2 grainUV=(vLocal.xy+vLocal.z*vec2(.47,.85))*3.86;
 float leather=texture2D(weather,grainUV).a;
 vec3 c=vC*light*(.74+leather*.54);
 c+=vec3(.074,.12,.185)*(.011+.74*fresnel)*gloss;
 c+=pow(sat(dot(reflect(-view,N),normalize(vec3(-.1,1.,.3)))),24.)*gloss*(vec3(.035,.049,.071)+.18*cabinLight);
 vec3 R=reflect(-view,N);
 float sheen=pow(sat(dot(R,lightDir)),19.);
 c+=sheen*gloss*.132*cabinLight;
 if(k>2.5)c=vC;
 if(k>3.5&&k<4.5){
    c=pow(texture2D(dash,vUv).rgb,vec3(2.15))*1.16+vec3(.001,.003,.005);
    c+=(.003+.004*cabinLight)*smoothstep(.18,.9,vUv.y+.21*vUv.x);
 }
 if(k>4.5&&k<5.5){
    vec2 uv=vUv*2.-1.;
    vec2 corner=max(vec2(0.),abs(uv)*vec2(3.56,1.)-vec2(3.41,.85));
    if(dot(corner,corner)>.0225)discard;
    float edge=max(abs(uv.x),abs(uv.y));
    vec2 lookup=.5+vec2(-uv.x,uv.y)*(.47+.023*dot(uv,uv));
    c=texture2D(rearGlass,lookup).rgb*vec3(.55,.64,.74)*(1.-.44*edge*edge);
    c+=vec3(.008,.013,.019)*(.5+.8*uv.y);
    c+=cabinLight*.023*pow(sat(uv.x*.27+.65*uv.y+.33),4.);
 }
 if(k>5.5&&k<6.5){
    vec3 tuft=texture2D(weather,vUv*2.127).rgb;
    float edge=1.-sat(dot(N,view));
    vec3 dashGlow=vec3(.092,.113,.154)*(.29+.66*sat(-N.x*sign(vP.x)));
    vec3 fabric=vec3(.296,.389,.511)*(.37+.78*up)+cabinLight*(.42+.43*up);
    c=vC*(dashGlow+fabric)*(.67+.58*tuft.y+.11*tuft.z);
    c+=vec3(.023,.032,.049)*edge*edge*(.4+.63*tuft.x);
 }
 if(k>6.5){
    // Perforated wrap on the rim and textured upper dash.
    float holes=0.;
    if(k>7.5){
      vec2 pattern=vec2(vUv.x*195.,vUv.y*23.);
      pattern.x+=.5*step(.5,fract(.5*pattern.y));
      float f=smoothstep(.07,.267,length(fract(pattern)-.5));
      holes=(1.-f)*.87;
    }
    vec3 facingLight=vec3(.26,.36,.49)*(.37+.85*up);
    facingLight+=cabinLight*(.14+.39*sat(dot(lightDir,N)));
    float pore=texture2D(weather,grainUV*2.9).a;
    c=vC*facingLight*(.42+.48*leather+.63*pore);
    c+=vec3(.061,.081,.11)*fresnel*(.31+.47*leather);
    c+=(cabinLight*.016+vec3(.008,.014,.024))*sheen*(.32+pore);
    c*=1.-holes;
 }
 gl_FragColor=vec4(c,0.);
}`;
function panel(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=354;
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.anisotropy=4;
 const text=(t,x,y,s,col='#e8eef3',font='Gauge',align='center')=>{
    g.fillStyle=col;g.font=(font==='Gauge'?'italic 700 ':'500 ')+s+'px '+font+', sans-serif';
    g.textAlign=align;g.fillText(t,x,y);
 };
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 let previous='';
 const update=(a,compact)=>{
    let speed=Math.round(a.v*3.6),level=Math.round(a.rpm/215),code=[compact,speed,a.gear,level,Math.round(a.gas*12),Math.round(a.brake*12)].join('/');
    if(code===previous)return;
    previous=code;
    rect(0,0,1024,354,'#02070a');
    const fire='#ff621f',warm='#ffb26a',cool='#9cddf8',dim='#526473';
    for(let i=0;i<40;i++){
      const x=54+i*23;
      const color=i<level?(i>=34?fire:i>=28?warm:'#e4f6ff'):'#1c2a31';
      rect(x,64,16,20,color);
      if(i%5===0)text(String(i/5+1),x+8,51,30,i<level?'#e1f9ff':dim,'Mono');
    }
    if(compact){
       text(String(speed),469,251,145,'#f3fbff');
       text('KM/H',482,311,39,cool,'Mono');
       rect(588,134,77,108,fire);
       text(String(a.gear),624,229,107,'#fff');
    }else{
       text(String(speed),494,260,186,'#f3fbff');
       text('KM/H',498,317,36,cool,'Mono');
       rect(645,111,109,141,fire);
       text(String(a.gear),696,236,139,'#fff');
    }
    text('R / 7',194,184,60,fire);
    text('SPORT',199,235,35,'#dceefa','Mono');
    rect(313,124,2,146,dim);rect(806,124,2,146,dim);
    for(const [v,j] of [[a.brake,0],[a.gas,1]]){
      for(let i=0;i<12;i++)rect(846+j*52,250-i*11,33,7,i<Math.round(v*12)?(j?cool:fire):'#253742');
    }
    text('B   T',885,293,24,dim,'Mono');
    texture.needsUpdate=true;
 };
 return {texture,update};
}
function dashboard(g){
 // Instrument hood and grain-textured upper crash pad.
 for(const side of [-1,1]){
   g.grid(40,17,(u,v)=>{
      const x=1.50*u;
      const hood=.086*(1.-smooth(.133,.295,x));
      const edge=.05*Math.max(0,x-.58);
      return [side*x,-.263+edge+.028*Math.sin(v*3.12)+hood*smooth(0,.66,v),-.99+.44*v-.06*u];
   },0x292d34,7);
   // A stitched joint follows the instrument cowl, in front of the vents.
   const seam=(x,depth=0)=>{
      const v=.904+depth;
      const h=.086*(1.-smooth(.133,.295,x))*smooth(0,.66,v);
      return [side*x,-.260+.05*Math.max(0,x-.58)+.028*Math.sin(v*3.12)+h,-.99+.44*v-.04*x];
   };
   const path=Array.from({length:45},(_,i)=>seam(.16+i*.015));
   g.pipe(path,.0029,0x11171f,1,5);
   for(let i=0;i<52;i++){
      const x=.168+i*.012;
      g.tube(seam(x,.015),seam(x+.007,.015),.00081,0xb05c44,1,4);
   }
   for(let i=0;i<27;i++){
      const x=.205+i*.019;
      const a=[side*x,-.242+.05*Math.max(0,x-.58),-.886];
      g.box(a,.015,.006,.049,hard,1);
   }
   g.grid(40,8,(u,v)=>{
      const x=1.5*u,z=-.55-.06*u;
      const h=.086*(1.-smooth(.133,.295,x));
      return [side*x,-.262+h+.05*Math.max(0,x-.58)-v*.022,z+.018*Math.sin(v*1.54)];
   },shell,1);
   g.box([side*.78,-.505,-.693],1.20,.48,.305,hard);
   g.box([side*.73,-.291,-.525],.94,.081,.033,soft);
   g.box([side*.793,-.307,-.505],1.06,.016,.005,alloy,2);
   g.tube([side*.278,-.314,-.491],[side*1.4,-.314,-.491],.003,[.56,.056,.015],3,5);
   // Gasket and satin woven A-pillar trim.
   const base=[side*.95,-.36,-.78],top=[side*.443,.446,-.504];
   g.tube(base,top,.071,hard,1,12,.061);
   g.tube(add(base,[side*.037,0,.04]),add(top,[side*.035,0,.03]),.069,0x383e46,7,16,.052);
   g.tube(add(base,[-side*.057,0,.045]),add(top,[-side*.046,0,.047]),.008,0x303943,1,8,.007);
   g.tube(add(base,[-side*.049,0,.048]),add(top,[-side*.041,0,.057]),.0022,0x666872,1,6,.0017);
   g.tube(add(base,[side*.077,0,.037]),add(top,[side*.076,0,.034]),.01,shell,1,8);
   for(let i=0;i<5;i++){
      g.box([side*.326,-.277-i*.011,-.508],.12,.005,.013,0x515862,1);
   }
 }
 g.box([0,.4,-.46],1.5,.231,.174,shell);
 g.box([0,.323,-.489],1.23,.064,.078,hard,1);
 g.box([0,-.4,-.717],.42,.329,.146,hard);
 g.box([0,-.361,-.618],.491,.185,.09,hard,1);
 g.quad([-.171,-.34,-.545],[.171,-.34,-.545],[.171,-.219,-.55],[-.171,-.219,-.55],0xffffff,4);
 for(const s of [-1,1])g.tube([s*.21,-.218,-.539],[s*.163,-.406,-.521],.0036,alloy,2,6);
 g.box([-.417,-.383,-.476],.315,.096,.068,shell);
 for(let i=0;i<8;i++)g.box([-.321-.029*i,-.357,-.435],.021,.007,.043,[.46,.061,.018],3);
}
function steering(g){
 drivingGloves(g);
 const rim=(a,r,z=0)=>[Math.sin(a)*r,Math.cos(a)*r,z];
 g.grid(128,16,(u,v)=>{
   const a=(u-.5)*TAU,b=v*TAU;
   const radius=.018+.005*Math.pow(Math.sin(a),4);
   return rim(a,.171+Math.sin(b)*radius,.026*Math.cos(b));
 },0x2d3034,8);
 for(let s of [-1,1]) {
   for(let i=0;i<80;i++){
     const a=(i/80-.5)*Math.PI;
     g.tube(rim(a,.171+s*.01,.0227),rim(a+.025,.171+s*.01,.0227),.00078,0xc14a34,1,4);
   }
   g.quad([s*.011,.007,0],[s*.161,.036,.001],[s*.165,-.035,.002],[s*.025,-.063,.008],soft,1);
   g.quad([s*.075,.016,.004],[s*.139,.028,.006],[s*.131,-.015,.009],[s*.074,-.018,.011],alloy,2);
   g.box([s*.171,0,0],.047,.037,.038,shell,0);
   g.tube([s*.109,-.043,-.037],[s*.123,.062,-.042],.009,shell,1,8);
 }
 g.tube([0,0,-.024],[0,0,.027],.035,shell,1,32,.032,true);
 g.grid(6,18,(u,v)=>rim((u-.5)*.084,.171+Math.sin(v*TAU)*.019,.027*Math.cos(v*TAU)),0xf46829,2);
 g.tube([-.005,.17,.028],[.005,.17,.028],.0022,[.8,.117,.03],3,7);
}
function mirrorPart(g){
 const x=-.195,y=.225,z=-.566,w=.253,h=.071;
 g.tube([x,.373,z-.08],[x,y,z-.047],.016,hard,1,8);
 // Rubber outer seal, chamfered housing and polished inner rim.
 const bezel=(i,offset,depth)=>{
   const q=Math.floor(i/8)%4;
   const a=q*Math.PI*.5+(i%8)/7*Math.PI*.5;
   const r=.00533+offset;
   return [x+([1,-1,-1,1][q])*(w*.5-.00533)+r*Math.cos(a),
      y+([1,1,-1,-1][q])*(h*.5-.00533)+r*Math.sin(a),z+depth];
 };
 const profile=[[-.004,-.032],[.007,-.025],[.009,-.008],[.008,-.002],[.005,.001],[.001,.0017],[-.001,-.001]];
 for(let i=0;i<profile.length-1;i++){
    g.grid(32,1,(u,v,j)=>bezel(j,...profile[i+v]),i===3?0x4b505a:hard,i===3?2:1);
 }
 g.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],0xffffff,5);
 g.box([x-.007,y-h/2-.006,z+.001],.086,.006,.005,0x292d34,1);
 for(let i=0;i<3;i++)g.box([x-.013+.021*i,y-h/2-.006,z+.005],.016,.004,.003,0x525963,1);
 g.box([x-.035,y-h/2-.005,z+.004],.008,.0025,.003,[.016,.81,.414],3);
}
function wiper(g){
 // Blade flex, pressure strip and articulated arm on the glass.
 const p=(u,y=0,z=0)=>[-.19-.499*u,y+.0025*Math.sin(u*Math.PI),z+.0031*Math.sin(Math.PI*u)];
 for(let i=0;i<12;i++){
   const a=i/12,b=(i+1)/12;
   g.tube(p(a),p(b),.00274,0x090d12,0,5);
   const curve=v=>p(v,.0018,.0024+.0093*Math.sin(v*Math.PI));
   const h=t=>.003+.0021*Math.sin(t*Math.PI);
   g.tube(curve(a),curve(b),h(a),0x2b3038,1,7,h(b));
   g.tube(add(curve(a),[0,.003,.002]),add(curve(b),[0,.003,.002]),.00084,0x697279,2,4);
 }
 for(let i=0;i<5;i++){
   const t=(i+.5)/5;
   g.tube(p(t),p(t,.003,.003+.01*Math.sin(t*Math.PI)),.0035,hard,1,6);
 }
 g.tube([0,0,.003],[-.216,.012,.015],.0058,hard,1,7,.0045);
 g.tube([-.216,.012,.015],[-.431,.004,.018],.0045,0x32373d,2,7,.0032);
 g.box([-.426,.005,.016],.041,.014,.021,shell,1);
 g.box([-.426,.005,.029],.024,.008,.006,0x323943,1);
 g.tube([-.215,.011,.008],[-.215,.011,.024],.0073,soft,1,7,.0064,true);
}
export function makeCockpit({camera,scene,U,materials}){
 scene.add(camera);
 const root=new T.Group();camera.add(root);
 const dash=panel();
 U.lightDir={value:new T.Vector3()};
 U.dash={value:dash.texture};U.cabinLight={value:new T.Vector3()};
 const material=materials.shader(cabinVS,cabinFS);
 function part(fn){
   const g=new Batch();fn(g);
   const m=g.mesh(material,root);m.layers.set(2);m.renderOrder=-7;return m;
 }
 part(dashboard);
 const wheel=part(steering),mirror=part(mirrorPart),arms=[part(wiper),part(wiper)];
 // Keep the blades in a matching screen-space frame for the optical wipe
 // on both landscape and portrait aspect ratios.
 const glass=new T.Group();camera.add(glass);glass.add(...arms);
 function update(a,active,time){
   U.uInside.value=+active;root.visible=glass.visible=active;
   if(!active)return;
   dash.update(a,camera.aspect<.87);
   wheel.position.set(0,-.388,-.481);
   wheel.scale.set(1.42,1.46,1.14);
   wheel.rotation.order='XYZ';
   wheel.rotation.x=-.11;const lock=-a.steer*.86-a.slip*.65;
   wheel.rotation.z=Math.sign(lock)*Math.min(Math.abs(lock),.61+.205*Math.tanh((Math.abs(lock)-.61)/.205));
   const halfHeight=Math.tan(camera.fov*Math.PI/360);
   const ratio=halfHeight/.641;
   root.scale.y=ratio;
   root.rotation.z=a.lat*.00155;root.rotation.x=a.accel*.001;
   const visibleWidth=camera.aspect*halfHeight;
   mirror.visible=visibleWidth>.81;
   const wipe=Math.max(0,Math.min(1,(time%2.36)/1.87));
   const angle=.025+1.43*Math.pow(.5-.5*Math.cos(wipe*TAU),.86);
   U.wiper.value=angle;
   for(const [i,arm] of arms.entries()){
      const depth=.847;
      arm.position.set((.336-i*.636)*2*halfHeight*depth,-.319*2*halfHeight*depth,-depth);
      arm.rotation.z=-angle;arm.scale.setScalar(2*halfHeight*depth);
   }
   const light=U.cabinLight.value.set(.01,.02,.03);
   const glint=U.lightDir.value.set(0,.19,-.21);
   for(const v of U.uLights.value){
     const d=U.uOrigin.value.distanceToSquared(v);
     const strength=Math.abs(v.w)*85/(d+16)*smooth(900,150,d);
     const delta=new T.Vector3(v.x,v.y,v.z).sub(U.uOrigin.value).normalize();
     glint.x+=strength*delta.dot(U.uR.value);
     glint.y+=strength*delta.dot(U.uUp.value);
     glint.z-=strength*delta.dot(U.uF.value);
     light.addScaledVector(v.w>0?new T.Vector3(1,.44,.14):new T.Vector3(.21,.57,.89),strength);
   }
   glint.normalize();
 }
 return {root,update};
}
