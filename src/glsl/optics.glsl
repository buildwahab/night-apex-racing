// Reconstruct a world ray in the HDR pass. The projected derivative includes
// yaw around the car, so lateral streaks follow the road through a switchback.
uniform mat4 invProjection,viewToWorld;
uniform vec3 uF,uR,uUp,uOrigin,eye;
uniform vec4 uLights[12];
uniform vec2 lens;
uniform float uCover,yawRate,bodySlip,detail,uMotion,rigTravel;
uniform sampler2D zBuffer;
vec3 worldToBody(vec3 v){
 return vec3(dot(v,uR),dot(v,uUp),dot(v,uF));
}
vec3 shutter(vec2 uv,vec3 eyeSpace,vec3 worldDelta,vec3 local,vec3 sharp){
 if(uMotion<.5 || rigTravel<.5 || uSpeed<5. || detail<1.5)return sharp;
 if(uInside>.5 && local.z<2.48)return sharp;
 if(abs(local.x)<1.165 && local.z>-2.41 && local.z<2.43 && local.y>.024)return sharp;
 vec3 velocity=-uSpeed*(uF*cos(bodySlip)-uR*sin(bodySlip)) + yawRate*cross(uUp,worldDelta);
 vec3 change=transpose(mat3(viewToWorld))*velocity;
 float div=1./max(.45,-eyeSpace.z);
 vec2 shift=(change.xy+eyeSpace.xy*change.z*div)*div*lens;
 shift*=mix(.0102,.0088,uInside)*smoothstep(4.,21.,uSpeed);
 shift/=1.+length(shift)*18.;
 float pixels=length(shift/stepUV);
 if(pixels<.66)return sharp;
 vec3 sum=sharp*1.14;
 float weight=1.14;
 for(int j=-4;j<=4;j++){
   if(j==0)continue;
   float d=float(j)/9.;
   vec2 t=uv+shift*d;
   vec4 c=texture2D(inputImage,t);
   float w=clamp(c.a*2.,0.,1.)*(1.0-.32*abs(d));
   sum+=c.rgb*w;
   weight+=w;
 }
 return mix(sharp,sum/weight,smoothstep(.57,1.7,pixels));
}
vec3 scatter(vec3 dir,float range,vec3 origin){
 vec3 light=vec3(0.);
 // Light shafts. Integrate the downward luminaire profile through a tapered
 // approximation of the mist, stopping at the first surface in the depth buffer.
 float horizontal=1./max(dot(dir.xz,dir.xz),.035);
 for(int i=0;i<6;i++){
    vec3 sep=uLights[i].xyz-eye;
    float t=dot(sep.xz,dir.xz)*horizontal;
    if(t>.0 && t<min(range+6.,105.)){
       vec3 off=sep-dir*min(t,range);
       float h=off.y;
       float radius=.49+max(.01,h)*.435;
       float density=exp(-1.17*dot(off.xz,off.xz)/(radius*radius));
       float along=smoothstep(-.7,.92,h)*(1.-smoothstep(5.,8.9,h));
       float deep=smoothstep(-radius,radius,range-t);
       vec3 col=uLights[i].w>0.?vec3(1.,.459,.133):vec3(.386,.734,1.);
       light+=col*(abs(uLights[i].w)*density*along*deep*.077/(1.+.30*h));
    }
 }
 // The two dipped headlamps sit below the camera. Six stratified steps are
 // restricted to the illuminated interval to avoid camera-space banding.
 vec3 d=worldToBody(dir);
 if(d.z>.36 && d.y<.073 && abs(d.x)<.77){
   vec3 p=worldToBody(origin);
   float a=max(.0,(2.43-p.z)/d.z);
   float b=min(range,(57.-p.z)/d.z);
   float h=max(0.,(b-a)/6.);
   float total=0.;
   float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   for(int i=0;i<6;i++){
     vec3 s=p+d*(a+h*(float(i)+.177+.654*seed));
     float z=max(0.,s.z-2.05);
     vec2 q=vec2(abs(s.x)-.72-.049*z,s.y-.605+.023*z)/vec2(.45+.248*z,.22+.041*z);
     total+=exp(-dot(q,q))/(1.+.003*z*z);
   }
   light+=vec3(.631,.81,1.)*(h*total*.00525);
 }
 return light*(1.-.84*uCover);
}
vec3 optics(vec2 uv){
 vec3 color=texture2D(inputImage,uv).rgb;
 if(detail<1.5)return color;
 float z=texture2D(zBuffer,uv).r;
 vec4 clip=invProjection*vec4(uv*2.-1.,z*2.-1.,1.);
 vec3 p=clip.xyz/clip.w;
 vec3 delta=mat3(viewToWorld)*p;
 vec3 position=eye-uOrigin+delta;
 vec3 local=worldToBody(position);
 color=shutter(uv,p,position,local,color);
 float dist=length(delta);
 if(dist>2.)color+=scatter(delta/dist,dist,eye-uOrigin);
 return color;
}
