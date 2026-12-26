varying vec3 vDir;
uniform sampler2D ranges,foothills,luna;

// Intersect the ray with a cylindrical ridge around the valley. Its silhouette,
// village lights and pines move past the far range as the route descends.
vec3 foothillLayer(vec3 ray,vec3 background,float lunar){
 vec2 eye=cameraPosition.xz-vec2(-349.,-467.);
 vec2 f=ray.xz/max(.00001,length(ray.xz));
 float b=dot(eye,f);
 float d=sqrt(1225.*1225.+b*b-dot(eye,eye))-b;
 vec2 radial=eye+f*d;
 float bearing=atan(radial.x,-radial.y)/6.2831853;
 float h=cameraPosition.y+ray.y*d/max(.04,length(ray.xz));
 vec2 uv=vec2(.5+bearing,clamp((h+259.)/522.,.002,.998));
 vec4 sampleRidge=texture2D(foothills,uv);
 float cloud=texture2D(weather,vec2(bearing*6.7+uTime*.00137,h*.00174)).r;
 float veil=exp(-sq((h+18.-cloud*83.)/36.));
 float lower=(1.-smoothstep(-174.,-4.,h));
 float air=clamp(.21+.47*sampleRidge.g+.000071*d+.151*veil+.39*lower,0.,1.);
 vec3 hazeLight=vec3(.049,.092,.146)+lunar*vec3(.044,.061,.087);
 vec3 relief=vec3(.005,.014,.025)+vec3(.019,.052,.083)*sampleRidge.r;
 vec3 ridge=mix(relief,hazeLight,air);
 float lamp=max(0.,sampleRidge.b-.032);
 ridge+=vec3(.85,.436,.122)*lamp*(.171+.93*lamp)*(.95-.54*air);
 return mix(background,ridge,sampleRidge.a);
}
void main(){
 vec3 d=normalize(vDir);
 vec3 outer=normalize(d*7810.+cameraPosition);
 float ang=atan(outer.x,-outer.z);
 float elevation=outer.y/max(.05,length(outer.xz));
 vec2 uv=d.xz/(max(-.04,d.y)+.18)*.088+vec2(uTime*.00043,0.);
 float clouds=.66*texture2D(weather,uv).r+.26*texture2D(weather,uv*2.63).g
               +.08*texture2D(weather,uv*5.02).b;
 vec3 moonDir=normalize(moon);
 float dist=length(d-moonDir);
 float aureole=exp(-3.4*dist);
 float lit=.24+.76*smoothstep(.25,.68,clouds);
 float low=1.-smoothstep(.01,.53,d.y);
 vec3 sky=mix(vec3(.014,.038,.089),vec3(.118,.245,.391),low)*lit;
 sky+=vec3(.42,.56,.66)*aureole*(.26+1.1*smoothstep(.32,.74,clouds));
 sky+=vec3(.55,.64,.8)*exp(-dist*18.)*lit;
 vec3 right=normalize(cross(moonDir,vec3(0.,1.,0.)));
 vec2 disc=vec2(dot(right,d),dot(cross(right,moonDir),d))/.0534;
 float brightness=texture2D(luna,disc+.5).r;
 vec3 orb=vec3(.9,.961,1.)*(.347+brightness*brightness*3.52)*(.56+.44*lit);
 float da=max(.0005,fwidth(dist)*.63);
 sky=mix(sky,orb,1.-smoothstep(.0267-da,.0267+da,dist));
 vec4 terrain=texture2D(ranges,vec2(.5+ang/6.2831853,clamp((elevation+.13)/.88,.003,.997)));
 float valley=exp(-max(0.,elevation)*9.);
 float height=terrain.b;
 float diff=terrain.r;
 float depth=terrain.g;
 vec3 mist=vec3(.061,.115,.174)*(.64+depth*.57+.18*lit);
 vec3 rock=vec3(.002,.007,.016)+(.20+.80*diff)*vec3(.017,.039,.067)*(.43+height);
 rock+=vec3(.056,.093,.127)*pow(diff,2.)*(1.+aureole*2.);
 rock+=mist*(.07+.52*depth+.73*valley);
 rock+=vec3(.13,.16,.19)*aureole*depth;
 sky=mix(sky,rock,terrain.a);
 sky=foothillLayer(d,sky,aureole);
 sky=mix(sky,vec3(.034,.069,.117),smoothstep(.10,.32,-d.y));
 gl_FragColor=vec4(sky,1.);
}
