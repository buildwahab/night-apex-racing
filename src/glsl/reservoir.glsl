varying vec3 vP,vN,vC;
varying vec2 vUv;
varying float vKind;
uniform sampler2D ranges;
void main(){
 vec3 look=normalize(vP-cameraPosition);
 vec2 uv=vP.xz;
 vec3 a=texture2D(weather,uv*vec2(.073,.103)+vec2(.013,-.022)*uTime).rgb;
 vec3 b=texture2D(weather,uv*vec2(.012,.031)+vec2(-.014,.011)*uTime).rgb;
 vec2 slopes=(a.xy-.5)*.112+(b.xy-.5)*.076;
 vec3 reflected=reflect(look,normalize(vec3(slopes.x,1.,slopes.y)));
 float angle=atan(reflected.x,-reflected.z);
 vec4 mountains=texture2D(ranges,vec2(.5+angle/6.283185,clamp((reflected.y+.13)/.88,.003,.997)));
 float rough=.43+.42*a.z+.19*b.z;
 vec3 sky=vec3(.075,.151,.225)*(.74+.53*b.z);
 vec3 dim=vec3(.012,.033,.045)*(.6+mountains.g);
 vec3 color=mix(sky,dim,mountains.a)*rough;
 float fwd=clamp(-reflected.z,.01,1.);
 float scale=(-706.-vP.z)/min(-.001,reflected.z);
 float x=vP.x+scale*reflected.x;
 float height=reflected.y*scale;
 if(scale>.0&&fwd>.05&&x>-710.&&x< -524.){
   float shadow=1.-smoothstep(15.,18.,height);
   float wall=.13+smoothstep(0.,.64,abs(sin(x*3.14159/17.6)))*.42;
   color*=mix(1.,wall,shadow);
   float cool=exp(-sq((height-13.)*.21));
   float warm=exp(-sq((height-20.)*.23));
   float noise=smoothstep(.0,.92,a.y+b.y-.33);
   color+=vec3(.041,.167,.242)*cool*(1.-wall)*rough;
   color+=vec3(.36,.141,.038)*warm*noise*rough;
 }
 for(int i=0;i<5;i++){
   vec4 light=uLights[i]; vec3 delta=light.xyz-vP;
   float n=sat(dot(normalize(delta),reflected));
   color+=lampColor(light.w)*abs(light.w)*pow(n,132.)*.137;
 }
 gl_FragColor=vec4(haze(color,vP),1.);
}
