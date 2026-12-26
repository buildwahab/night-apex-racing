varying vec3 vP,vN,vC;
varying vec2 vUv;
varying float vKind;
uniform sampler2D basalt;
uniform sampler2D signs;
void main(){
 clipReflected(vP);
 vec3 V=normalize(cameraPosition-vP);
 vec3 N=facing(normalize(vN),V);
 vec3 q=localPoint(vP);
 float head=beams(q);
 vec3 albedo=vC;
 float gloss=.08, retro=0.;
 vec3 wash=vec3(0.);
 if(vKind>20.5){
   vec3 stains=texture2D(weather,vec2(vUv.x*.52,vUv.y*.039)).rgb;
   float vertical=1.-smoothstep(.68,.986,abs(vUv.x-.83));
   float h=vUv.y;
   float lamps=exp(-.236*abs(h-2.42))+.74*exp(-.288*abs(h-11.6));
   float tint=.061+.286*lamps*vertical;
   albedo*=.654+.286*stains.g+.275*stains.b;
   wash=albedo*tint*vec3(1.,.79,.23);
   gloss=.426;
 }else if(vKind>19.5){
   vec2 p=vec2(vUv.x*.17,vUv.y*.052+uTime*.415);
   float foam=texture2D(weather,p).r+texture2D(weather,p*vec2(.74,1.46)).b;
   gl_FragColor=vec4(haze(vec3(.071,.15,.21)*foam*foam,vP),1.);return;
 }else if(vKind>18.5){
   vec3 cracks=texture2D(basalt,vUv*.154).rgb;
   albedo*=.54+.83*cracks.x;
   gloss=.47;
 }else if(vKind>17.5){
   float r=vUv.x*25.13274;
   float groove=sin(r);
   float crest=smoothstep(.71,.95,cos(r));
   float lip=1.-smoothstep(.0,.086,fract(vUv.y*3.3));
   float fade=1.-smoothstep(21.,61.,length(vP-cameraPosition));
   albedo*=.84+(.39*crest-.42*lip+.213*groove)*fade;
   N=normalize(N+vec3(.116*groove,.03,groove*.097)*fade);
   gloss=.37;
 }else if(vKind>16.5){
   vec3 patina=texture2D(weather,vUv*vec2(.374,.043)).rgb;
   float f=fract(vUv.x*6.);
   float space=smoothstep(.012,.113,f);
   albedo*=(.434+patina.z*.87+patina.x*.31)*(.47+space*.53);
 }else if(vKind>15.5){
   vec2 g=abs(vUv-.5);
   float edge=1.-.37*smoothstep(.34,.52,max(g.x,g.y));
   vec3 cloth=texture2D(weather,vUv*vec2(.32,.064)+vP.xz*.013).rgb;
   float light=(.374+.80*cloth.r+.143*cloth.b)*(.45+.55*vUv.y);
   gl_FragColor=vec4(haze(vC*edge*light,vP),1.);return;
 }else if(vKind>13.5){
   vec2 cover=texture2D(weather,vUv*vec2(.25,.10)).gb;
   float t=mod(vUv.x+1.5,3.)-1.5;
   float bolt=length(vec2(t,(vUv.y-.433)*.447));
   float join=abs(mod(vUv.x+.091,6.)-.176);
   float occlusion=1.-.49*exp(-sq((vUv.y-.402)*13.));
   float fade=1.-smoothstep(24.,49.,length(cameraPosition-vP));
   float studs=1.-smoothstep(.009,.02,bolt);
   float lines=1.-smoothstep(.003,.016,join);
   float seams=1.-.58*lines*fade-.82*studs*fade;
   albedo*=(.72+cover.x*.22+cover.y*.22)*seams*occlusion;
   albedo*=mix(vec3(.57,.46,.33),vec3(1.),smoothstep(.11,.38,cover.y));
   N=normalize(N+.054*vec3(cover.x-.5,cover.y-.5,cover.x-.5));
   gloss=.71+studs*.27;
 }else if(vKind>12.5){
   vec2 holes=fract((vUv+vec2(vUv.y,-vUv.x))*vec2(8.,8.));
   if(min(holes.x,holes.y)>.093 || length(vP-cameraPosition)>54.)discard;
   gloss=.24;
 }else if(vKind>11.5){
   float rust=texture2D(weather,vUv*vec2(.19,.036)).g;
   albedo*=.53+.75*rust;
   gloss=.35;
 }else if(vKind>10.5){
   vec4 ink=texture2D(signs,vUv);
   if(ink.a<.4)discard;
   gl_FragColor=vec4(haze(ink.rgb*ink.rgb*.83,vP),1.);return;
 }else if(vKind>9.5){
   vec2 m=vUv/vec2(3.2,1.9);
   vec2 offset=abs(fract(m)-.5);
   vec2 edge=smoothstep(vec2(.484),vec2(.50),offset);
   float fade=(1.-smoothstep(12.,55.,length(vP-cameraPosition)));
   float lines=max(edge.x,edge.y)*fade;
   float hole=length((offset-.374)*vec2(3.2,1.9));
   vec4 patina=texture2D(weather,vUv*vec2(.025,.014));
   float stains=texture2D(weather,vUv*vec2(.25,.011)).g;
   vec2 grain=texture2D(basalt,vUv*.37).rg;
   float terrazzo=.29+.62*patina.b+.43*grain.x+.22*stains;
   albedo*=terrazzo*(1.-lines*.49)*(1.-(1.-smoothstep(.022,.042,hole))*.80*fade);
   albedo*=mix(vec3(.51,.44,.35),vec3(1.),smoothstep(.08,.42,stains+.24*patina.g));
   N=normalize(N+vec3(patina.z-.5,grain.y-.5,stains-.5)*.118);
   gloss=.081;
 }else if(vKind>8.5){
   vec4 ink=texture2D(signs,vUv);
   if(ink.a<.4) discard;
   albedo=ink.rgb*ink.rgb;
   retro=.28;
 }else if(vKind>7.5){
   float gutter=abs(mod(vUv.x+2.,4.)-2.);
   float joint=(1.-smoothstep(.003,.02,gutter))*(1.-smoothstep(14.,35.,length(vP-cameraPosition)));
   albedo*=(.63+.52*texture2D(weather,vec2(vUv.x*.122,vUv.y*.143)).b)*(1.-joint*.73);
   albedo*=.47+.53*smoothstep(.04,.49,vUv.y);
   gloss=.03;
 }else if(vKind>6.5){
   gl_FragColor=vec4(haze(vC,vP),1.);return;
 }else if(vKind>5.5){
   retro=2.15;
 }else if(vKind>4.5){
   // Use world-space projection for fractured basalt. A boulder that turns
   // through ninety degrees keeps the same texel density on its end grain.
   vec3 weight=N*N;
   weight*=weight;
   weight/=max(.001,weight.x+weight.y+weight.z);
   vec3 p=vP*.111;
   vec4 X=texture2D(basalt,p.zy);
   vec4 Y=texture2D(basalt,p.xz+.162);
   vec4 Z=texture2D(basalt,p.xy+.461);
   vec4 rock=X*weight.x+Y*weight.y+Z*weight.z;
   vec3 rough=vec3(0.,X.b-.5,X.g-.5)*weight.x+
              vec3(Y.g-.5,0.,Y.b-.5)*weight.y+
              vec3(Z.g-.5,Z.b-.5,0.)*weight.z;
   float fine=texture2D(basalt,(vP.xz+vP.y*vec2(.63,.87))*.337).r;
   float moss=smoothstep(.504,.719,rock.a+.11*N.y);
   N=normalize(N+rough*1.264);
   albedo*=sq(.318+.96*rock.r+.391*fine)*mix(vec3(1.),vec3(.49,.721,.43),moss);
   gloss=.142-.094*moss;
 }else if(vKind>3.5){
   albedo*=.35+texture2D(weather,vec2(vP.x+vP.z,vP.y)*.083).b;
   gloss=.028;
 }else if(vKind>2.5){
   gloss=.92;
 }else if(vKind>1.5){
   gloss=.33;
 }else if(vKind>.5){
   retro=.75;
 }
 vec3 sky=ambient(N)*(1.-uCover*.78);
 vec3 light=sky+street(vP,N)+tails(q);
 float NdotL=max(0.,dot(N,normalize(uOrigin+uUp*.55-vP)));
 vec3 c=albedo*(light+xenon*head*(.08+.55*NdotL+retro));
 vec3 ref=reflect(-V,N);
 float fresnel=.08+.92*pow5(1.-sat(dot(V,N)));
 c+=gloss*(.15+.85*fresnel)*vec3(.085,.15,.245)*smoothstep(-.34,.42,ref.y);
 c+=gloss*xenon*head*pow(sat(dot(ref,normalize(uOrigin-vP))),42.)*.46;
 c+=retro*.18*albedo+wash;
 gl_FragColor=vec4(haze(c,vP),1.);
}
