varying vec3 vP,vN,vC;
varying vec2 vUv;
varying float vKind;
uniform sampler2D ranges,cedars,decals,beads;
uniform samplerCube probeMap,probeNext;
uniform float probeWeight,probeBlend;
uniform vec4 probeA,probeB;
// Project the reflected ray onto a bank of local boxes aligned with the
// roadway. Nearby tunnel walls receive more parallax than the open sky.
vec3 projectProbe(vec3 direction,vec4 pose){
  vec3 local=vP-pose.xyz;
  vec2 across=vec2(cos(pose.w),sin(pose.w));
  vec2 along=vec2(across.y,-across.x);
  vec3 q=vec3(dot(local.xz,across),local.y,dot(local.xz,along));
  vec3 r=vec3(dot(direction.xz,across),direction.y,dot(direction.xz,along));
  vec3 range=vec3(mix(9.2,6.22,uCover),mix(1.12,mix(11.,5.41,uCover),step(0.,r.y)),27.);
  vec3 dist=max(vec3(.12),range-q*sign(r))/max(abs(r),vec3(.001));
  float reach=min(dist.x,min(dist.y,dist.z));
  float sky=smoothstep(.14,.78,direction.y)*(1.-uCover);
  return normalize(direction+local*mix(.91,.19,sky)/max(reach,1.71));
}
vec3 surroundings(vec3 r,vec3 p){
 float a=atan(r.x,-r.z);
 float el=r.y/max(.01,length(r.xz));
 vec4 mt=texture2D(ranges,vec2(.5+a/6.2831853,clamp((el+.13)/.88,.003,.997)));
 float light=dot(normalize(moon),r);
 float lunar=pow(sat(light),16.);
 vec3 sky=mix(vec3(.24,.43,.71),vec3(.022,.063,.14),smoothstep(.12,.72,el));
 sky*=.64+.46*texture2D(weather,r.xz*.36/(.13+max(.0,r.y))).r;
 sky+=vec3(.55,.73,.98)*lunar;
 sky=mix(sky,vec3(.039,.077,.14)*(.52+.59*mt.g+mt.r),mt.a);
 float cedar=texture2D(cedars,vec2((a+p.x*.045+p.z*.018)*2.,clamp(el*.99+.034,.0,1.))).a;
 sky*=1.-cedar*.87;
 vec3 ground=vec3(.008,.015,.024);
 float horizon=smoothstep(-.34,.065,el);
 vec3 env=mix(ground,sky,horizon);
 env+=vec3(.096,.16,.21)*exp(-sq((el-.055)*39.));
 return env;
}
void main(){
 clipReflected(vP);
 vec3 V=normalize(cameraPosition-vP);
 vec3 N=facing(normalize(vN),V);
 vec3 q=localPoint(vP);
 if(uInside>.5 && (q.z<.94 || vKind>15.5))discard;
 float k=mod(floor(vKind+.5),16.);
 vec3 base=vC;
 if(k==5.||k==6.||k==7.||k==10.){
    vec3 lit=base;
    if(k==5.)lit*=1.+uBrake*1.35;
    if(k==6.)lit*=.09+uBrake*1.68;
    gl_FragColor=vec4(lit,0.);return;
 }
 if(k==8.){
   vec3 decal=texture2D(decals,vUv).rgb;
   base=decal*decal;
 }
 // Project the condensed water map along the nearest body axis.
 vec3 bodyNorm=abs(vec3(dot(N,uR),dot(N,uUp),dot(N,uF)));
 float side=step(max(bodyNorm.y,bodyNorm.z),bodyNorm.x);
 float top=step(max(bodyNorm.x,bodyNorm.z),bodyNorm.y);
 vec3 tangent=mix(uR,uF,side);
 vec3 bitangent=mix(uUp,uF,top);
 vec2 uv=vec2(mix(q.x,q.z,side),mix(q.y,q.z,top));
 vec4 r=texture2D(weather,uv*1.37);
 vec3 water=texture2D(beads,uv*1.1667).rgb;
 float carriesBeads=(k==1.||k==2.||k==3.||k==4.)?1.:0.;
 float rimDrop=length(water.xy-.5);
 float drops=carriesBeads*sat(.71*water.b+rimDrop)*(.59+.41*sat(N.y+.02));
 vec3 dropsNormal=normalize(N+1.48*((water.x-.5)*tangent+(water.y-.5)*bitangent));
 N=normalize(mix(N,dropsNormal,drops*.76));
 float gloss=.08;
 float coat=.0;
 if(k==1.){
    gloss=.45;
    coat=.42;
    base*=.91+.124*r.b;
 }else if(k==2.){
    gloss=.242;
    vec2 fiber=fract(vec2(uv.x+uv.y,uv.y-uv.x)*132.);
    float basket=step(.5,fiber.x)*step(fiber.y,.5)+step(fiber.x,.5)*step(.5,fiber.y);
    float near=1.-smoothstep(3.6,7.4,length(vP-cameraPosition));
    base*=.48+.65*r.b+near*(basket-.5)*.27;
 }else if(k==3.){
    gloss=.76;
 }else if(k==4.){
    float tailLens=step(q.z,-2.0)*(1.-smoothstep(.75,.83,q.y));
    gloss=.83-.564*tailLens;
    coat=.36-.11*tailLens;
    base*=.18;
 }else if(k==9.){
    gloss=.136;
    float stripe=fract(18.*vUv.y);
    float tread=fract(61.*vUv.x+abs(vUv.y-.419)*3.8);
    float contactPatch=step(.32,vUv.y)*step(vUv.y,.55);
    float groove=max(1.-smoothstep(.032,.179,stripe),1.-smoothstep(.063,.212,tread));
    base*=mix(.59+.713*r.a,.21,contactPatch*groove);
    gloss*=1.-.67*groove*contactPatch;
 }else if(k==12.){
   vec2 cell=vUv*vec2(120.,15.);
   cell.x+=step(.5,fract(cell.y*.5))*.5;
   base*=.12+.88*smoothstep(.29,.41,length(fract(cell)-.5));
 }
 vec3 refl=reflect(-V,N);
 float fresnel=pow5(1.-sat(dot(V,N)));
 vec3 env=surroundings(refl,vP)*(1.-.92*uCover);
 #ifndef LIGHTWEIGHT
 if(probeWeight>.0){
   float bias=k==3.?1.09:k==4.?-.14:.59;
   vec3 start=textureCube(probeMap,projectProbe(refl,probeA),bias).rgb;
   vec3 end=textureCube(probeNext,projectProbe(refl,probeB),bias).rgb;
   vec3 local=mix(min(start,vec3(2.32)),min(end,vec3(2.32)),probeBlend);
   env=mix(env,local,probeWeight*(k==4.?.831:k==2.?.345:.641));
 }
 #endif
 vec3 fill=ambient(N)*1.2*(1.-.88*uCover)+street(vP,N)*.60;
 vec3 c=base*(fill+vec3(.031,.042,.059));
 c+=env*gloss*(.32+fresnel*1.32+coat*.43);
 c+=vec3(.16,.32,.51)*coat*fresnel;
 if(k==1.){
   vec3 n=normalize(vec3(dot(uR,N),dot(uUp,N),dot(uF,N)));
   float glazing=exp(-sq((n.y-.37)*13.))*sat(abs(n.x)-.39);
   c+=vec3(.046,.084,.118)*glazing;
   c*=.90+.10*sat((q.y-.09)*2.47);
 }
 float far=length(vP-cameraPosition);
 for(int i=0;i<activeLights;i++){
   vec4 lamp=uLights[i];
   vec3 L=lamp.xyz-vP;
   float d=dot(L,L);
   vec3 dir=normalize(L);
   float k0=max(0.,dot(dir,refl));
   float strength=pow(k0,36.)*.62+pow(k0,324.)*5.6;
   c+=lampColor(lamp.w)*abs(lamp.w)*strength*gloss*92./(d+20.);
 }
 float rim=pow(sat(dot(refl,normalize(moon))),64.);
 c+=vec3(.45,.74,1.)*rim*gloss*.89*(1.-uCover);
 c+=drops*gloss*vec3(.264,.382,.469)*sat(N.y+.25)*(1.-smoothstep(2.,12.,far));
 // Subpixel resistance heating wires are analytic on the fastback glass.
 // Fading by projected width keeps lines intact at the chase camera distance.
 if(k==4. && q.z<-.732 && q.y>.882){
   float window=(1.-smoothstep(.85,.915,abs(q.x)/(.586-.117*q.z)))*smoothstep(.55,.78,bodyNorm.y);
   float z=-q.z-.727;
   float centre=abs(mod(z+.045,.09)-.045);
   float w=clamp(fwidth(q.z),.001,.067);
   float filament=(1.-smoothstep(.0,.002+w*.81,centre))*.0027/(.003+w*.55);
   c=mix(c,vec3(.077,.052,.049),window*filament*.62);
 }
 c+=stopRed*exp(-sq((q.y-.718)*11.)-sq((q.z+2.18)*6.5))*smoothstep(.28,.58,abs(q.x))*.114*(.47+uBrake);
 c*=.18+.82*smoothstep(.03,.73,q.y);
 if(k==8.)c+=base*.32;
 gl_FragColor=vec4(c,0.);
}
