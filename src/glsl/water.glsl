// Lens/windscreen droplet optics. A point on the glass is cleared by the most
// recent blade pass, then slowly gets wet again. p is in units of screen height.
uniform float uInside,wiper,uGlassCover;
vec3 beads(vec2 p, float scale,float seed,float wet,float clock){
 vec2 q=(p+seed)*scale;
 vec2 id=floor(q);
 float h=fract(sin(dot(id,vec2(57.329,19.461)))*437.56);
 float b=fract(h*132.123);
 float size=.05+.16*b*b;
 vec2 a=fract(q)-.5;
 a.x+=.66*(fract(b*71.21)-.5);
 a.y+=.39*(b-.5)+.08*sin(clock*2.+h*65.);
 float roll=fract(h*43.667+clock*.232);
 a.y+=(roll-.5)*.25;
 a.y*=1.-.27*b;
 float r=length(a)/size;
 float coverage=(1.-smoothstep(.58,1.,r))*smoothstep(h,h+.09,wet);
 float tint=.045*(.36+1.94*b)*(smoothstep(.33,.9,r)*(1.-smoothstep(.91,1.1,r)));
 tint*=smoothstep(h,h+.06,wet)*(.49+.51*sign(-a.y));
 return vec3(a*coverage*1.3,tint);
}
vec3 water(vec2 coords,vec2 stepUV,float time,float speed){
 float aspect=stepUV.y/stepUV.x;
 vec2 p=(coords-.5)*vec2(aspect,1.);
 vec3 trace=vec3(0.);
 float mask=smoothstep(.24,.39,length(p*vec2(.74,1.)))*.104;
 float t=time;
 if(uInside>.5){
   mask=.73;
   for(int i=0;i<2;i++){
      vec2 arm=vec2((.336-float(i)*.636)-p.x,p.y+.319);
      float angle=atan(arm.y,arm.x);
      float radius=length(arm);
      float inside=smoothstep(.184,.211,radius)*(1.-smoothstep(.68,.705,radius))*smoothstep(.0,.033,angle)*(1.-smoothstep(1.435,1.47,angle));
      float phase=mod(time,2.36);
      float hit=.29762*acos(clamp(1.-2.*pow(max(0.,(angle-.025)/1.43),1.1628),-1.,1.));
      float prev=phase>=1.87-hit?1.87-hit:phase>=hit?hit:1.87-hit-2.36;
      float residue=max(0.,phase-prev);
      float dry=.195*residue;
      // Fine water carried to the outside of the blade. Thin streaks fade
      // behind the moving seal and catch a little of the grazing skylight.
      float rim=exp(-abs(radius-.692)*157.);
      float crest=exp(-abs(angle-wiper)*66.);
      float wetness=.024*rim+.061*crest;
      float noise=fract(.5+.5*sin(739.*radius+2.36*sin(216.*radius)));
      vec2 gradient=vec2(-arm.y,-arm.x);
      trace.z+=inside*(wetness+.012*exp(-residue*10.2))*noise;
      trace.xy+=inside*gradient*.49*wetness*noise;
      float wave=exp(-abs(angle-wiper)*89.)*.31;
      mask=mix(mask,min(mask,dry+wave),inside);
   }
   mask*=smoothstep(-.235,-.145,p.y)*(1.-smoothstep(.37,.408,p.y));
   mask*=(1.-smoothstep(.689,.731,abs(p.x)+.25*(p.y+.15)));
   trace*=1.-.73*uGlassCover;
 }else{mask*=.55+.45*smoothstep(1.,18.,speed);}
 mask*=1.-.73*uGlassCover;
 vec3 w=beads(p,34.,2.19,mask,t)+beads(p,82.,13.4,mask*.92,t)*.43;
 return w+trace;
}
