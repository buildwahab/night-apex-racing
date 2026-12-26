uniform vec4 uPools[4];
uniform sampler2D pavement;
uniform sampler2D reflection;
uniform mat4 mirrorProjection;
uniform float mirrorGain,yawRate,bodySlip;
varying vec3 vP,vN,vC;
varying vec2 vUv;
varying float vKind;
float stripe(float d,float width) {
 float aa=clamp(fwidth(d)*.64,.002,.4);
 return 1.-smoothstep(width-aa,width+aa,abs(d));
}
// A differentiable rain ring. Surface normals displace both the planar
// reflection lookup and specular highlights as each ring spreads and decays.
vec3 ring(vec2 p,float clock){
 vec2 id=floor(p);
 vec2 r=fract(id*vec2(.7213,.5759)+id.yx*vec2(.413,.985));
 r+=dot(r,r.yx+17.5);
 r=fract(r*r.yx*vec2(3.173,9.421));
 float seed=fract((r.x+r.y)*13.391);
 float age=fract(seed+clock*(.74+r.y*.55));
 vec2 q=fract(p)-(.25+.50*r);
 float dist=length(q);
 float t=(dist-.229*sqrt(age+.0001));
 float fall=exp(-abs(t)*44.)*smoothstep(.0,.085,age)*sq(1.-age);
 return vec3(q/(dist+.015)*sin(132.*t)*fall,fall);
}
void main(){
 float x=vUv.x,s=vUv.y;
 float cover=insideCover(s);
 vec3 V=normalize(cameraPosition-vP);
 float distanceToCamera=length(cameraPosition-vP);
 vec4 surf=texture2D(pavement,vUv*vec2(.157,.124));
 vec4 raw=texture2D(pavement,vUv*.041+vec2(.16,.37));
 vec3 q=localPoint(vP);
 float puddles=texture2D(weather,vUv*vec2(.039,.012)).r;
 float wet=smoothstep(.36,.72,puddles*.58+raw.a*.29+surf.a*.13);
 // The same lenses used by the tyre model. Break up the shallow edges
 // with aggregate noise and damp the normal of the temporarily flooded area.
 float pool=0.;
 for(int i=0;i<4;i++){
    vec4 basin=uPools[i];
    vec2 loc=(vec2(s,x)-basin.xy)/basin.zw;
    float rim=dot(loc,loc)+.57*(raw.a-.5)+.164*(surf.r-.5);
    pool+=1.-smoothstep(.47,1.,rim);
 }
 wet=mix(wet,1.,pool*.93);
 float lanes=abs(abs(x)-2.43);
 float track=(1.-smoothstep(.09,.69,abs(lanes-.83)));
 float trailLength=max(.0,-q.z-1.35);
 float trailOffset=trailLength*(sin(bodySlip)+.5*trailLength*yawRate/max(uSpeed,2.));
 float trackEdge=abs(abs(q.x-trailOffset)-.841);
 float fresh=(1.-smoothstep(.071,.184,trackEdge))*smoothstep(1.,9.,uSpeed)
         *smoothstep(.0,.34,trailLength)*(1.-smoothstep(1.92,8.32,trailLength));
 wet=sat(wet+.08-.14*track-.29*fresh)*(.99-.58*cover);
 vec2 bump=(surf.gb-.5)*.68+(raw.gb-.5)*.3;
 bump*=(1.0-.82*wet)*(1.-.48*pool);
 vec3 splash=vec3(.0);
 #ifndef LIGHTWEIGHT
 if(distanceToCamera<17. && wet>.226){
   splash=ring(vUv*1.907,uTime*1.313)+ring(vUv*3.718+3.141,uTime*1.941)*.48;
   splash*=wet*(1.-smoothstep(7.15,17.,distanceToCamera))*(1.-cover);
   bump+=splash.xy*.313;
 }
 #endif
 vec3 N=normalize(vN);
 if(N.y<0.)N=-N;
 vec3 B=normalize(N+vec3(bump.x,0.,bump.y)*.48);
 vec3 ref=reflect(-V,B);
 float beam=beams(q);
 float margin=smoothstep(4.75,5.19,abs(x));
 float shoulder=smoothstep(5.1,5.52,abs(x));
 float quartz=pow(.45+surf.r*.87+raw.r*.32,2.);
 float occ=(1.-.38*wet)*(1.-.26*track)*(1.-.54*shoulder)*(1.-.236*fresh);
 vec3 asphalt=mix(vec3(.077,.082,.089),vec3(.116,.119,.108),margin);
 // Faded red friction-course panels and optically narrowing edge bars.
 float bend=s<579.?348.:s<1090.?794.:s<1470.?1270.:s<1930.?1657.:2153.;
 float entry=bend-s;
 float before=smoothstep(2.,8.,entry)*(1.-smoothstep(40.,49.,entry));
 float tooth=stripe(abs(x)-4.268,.237)*stripe(mod(entry-.41*abs(x),4.1)-2.05,.21)*before;
 float resurface=(bend==794.||bend==1657.)?1.:0.;
 float panel=stripe(mod(entry,4.1)-2.05,.95)*before*resurface;
 panel*=smoothstep(.158,.241,abs(x))*(1.-smoothstep(4.51,4.64,abs(x)));
 asphalt=mix(asphalt,vec3(.236,.060,.037),panel*clamp(.41+surf.r+raw.r-.331,0.,1.));
 float sweep=clamp((s-bend+19.)/147.,0.,1.);
 float racingLine=(bend==794.||bend==1657.?1.:-1.)*(2.65*sin(sweep*3.141592)-1.39);
 float rubber=1.-smoothstep(.036,.19,abs(abs(x-racingLine-.13*sin(.067*s))-.812));
 rubber*=smoothstep(.012,.38,sweep)*(1.-smoothstep(.61,.96,sweep));
 asphalt*=1.-rubber*(.17+surf.a*.27);
 float center=stripe(abs(x)-.108,.047);
 float edge=stripe(abs(x)-4.63,.082);
 float dash=stripe(abs(x)-4.06,.073)*(1.-smoothstep(1.2,1.28,mod(s+35.,5.)));
 float wear=smoothstep(.16,.42,surf.r*.58+raw.r*.42);
 float seal=wear*(.77+.23*raw.r);
 float marks=sat(center+edge+dash*.45+tooth*.78);
 vec3 paint=mix(vec3(.77,.798,.77),vec3(.91,.48,.065),center);
 float grid=(stripe(s-2.62,.108)+stripe(s-2520.,.13))*(1.-smoothstep(4.43,4.58,abs(x)));
 marks=sat(marks+grid);
 vec3 base=mix(asphalt,paint,marks*seal)*quartz*occ;
 // Finger joints anchor both ends of the bridge deck.
 float gap=min(abs(s-495.),abs(s-692.));
 float seam=stripe(gap,.173);
 float seamFade=1.-smoothstep(11.,31.,distanceToCamera);
 float fingers=stripe(mod(x+.073,.146)-.073,.04);
 float grooves=stripe(gap-.153,.019)+stripe(gap-.036*fingers,.015);
 vec3 deck=vec3(.126,.136,.142)*(.62+surf.g*.58)*max(.06,1.-.79*grooves);
 base=mix(base,deck,seam*seamFade);
 vec3 diffuse=ambient(B)*.52*(1.-.82*cover)+street(vP,B)+xenon*beam*(.29+.46*marks+.41*max(0.,dot(B,normalize(uOrigin-vP))));
 vec3 c=base*diffuse;
 float centreStud=1.-smoothstep(.032,.102,length(vec2(x,mod(s+5.,10.)-5.)));
 float edgeStud=1.-smoothstep(.024,.084,length(vec2(abs(x)-4.86,mod(s+2.,8.)-4.)));
 float fadeMarker=1.-smoothstep(27.,81.,distanceToCamera);
 c+=fadeMarker*(centreStud*vec3(.98,.514,.126)+edgeStud*xenon)*(.19+beam*1.1);
 c*=1.-.19*smoothstep(4.39,5.14,abs(x));
 float cosV=sat(dot(N,V));
 float fresnel=.037+.79*pow5(1.-cosV);
 #ifndef LIGHTWEIGHT
 vec4 lookup=mirrorProjection*vec4(vP,1.);
 vec2 uv=lookup.xy/max(.0001,lookup.w)*.5+.5;
 float bounds=smoothstep(0.,.06,min(uv.x,1.-uv.x))*smoothstep(0.,.06,min(uv.y,1.-uv.y));
 uv+=bump*vec2(.022,.115);
 vec3 mirrored=texture2D(reflection,uv).rgb;
 #endif
 vec3 sky=vec3(.036,.077,.131)*(1.-.83*cover);
 float reflectivity=(.36+.62*wet)*(.86+.28*surf.r)*(1.+pool*.221);
 #ifdef LIGHTWEIGHT
 c+=sky*fresnel*reflectivity;
 #else
 c+=mix(sky,mirrored,bounds*mirrorGain)*fresnel*reflectivity;
 #endif
 // Glossy specular elongation along the reflected line of sight.
 for(int i=0;i<activeLights;i++){
   vec4 lamp=uLights[i];
   vec3 L=lamp.xyz-vP;
   vec3 H=normalize(normalize(L)+V);
   float nDotH=max(0.,dot(B,H));
   float lobe=pow(nDotH,96.)*.15+pow(nDotH,630.)*(.35+1.49*wet);
   c+=lampColor(lamp.w)*lobe*abs(lamp.w)*185./(dot(L,L)+14.)*(1.-smoothstep(250.,1700.,dot(L,L)));
 }
 float behind=(1.-smoothstep(-2.36,-1.74,q.z));
 float widen=max(.024,-.074*(q.z+2.12));
 float taillight=exp(-sq((abs(q.x)-.73)/(.285+widen)))*exp(-max(0.,-q.z-2.08)*.67);
 c+=stopRed*taillight*behind*(.18+uBrake*.36)*(.16+wet*.37)*(.16+quartz*.68);
 c+=tails(q)*.12;
 if(q.z< -1.94 && q.z> -10.){
    float mirrorStrip=0.;
    for(int side=-1;side<=1;side+=2){
       vec3 delta=uOrigin+uUp*.688-uF*2.17+uR*float(side)*.644-vP;
       vec3 H=normalize(normalize(delta)+V);
       float spec=sat(dot(H,B));
       float sharp=pow(spec,344.)+.45*pow(spec,56.);
       mirrorStrip+=sharp/(.74+dot(delta,delta)*.54);
    }
    c+=stopRed*behind*mirrorStrip*(.42+.79*wet)*(.626+uBrake*1.44);
 }
 c+=splash.z*vec3(.153,.199,.257)*(.42+.591*wet);
 float shadow=exp(-4.6*sq(max(0.,abs(q.x)-.66))-4.1*sq(max(0.,abs(q.z)-1.75)));
 c*=1.-shadow*.966;
 gl_FragColor=vec4(haze(c,vP),1.);
}
