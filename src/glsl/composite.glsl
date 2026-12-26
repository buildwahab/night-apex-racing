uniform sampler2D inputImage, bloom0,bloom1,bloom2,bloom3,weather;
uniform vec2 stepUV;
uniform float uTime,uSpeed,gain;
varying vec2 coords;
/* CAMERA */
vec3 response(vec3 x){
 x=max(x,vec3(.0));
 vec3 c=(x*(2.51*x+.024))/(x*(2.43*x+.57)+.143);
 c=clamp(c,0.,1.);
 return mix(12.92*c,1.055*pow(c,vec3(.41666667))-.055,step(vec3(.0031308),c));
}
void main(){
 vec2 o=coords-.5;
 float rr=dot(o,o);
 vec3 wet=water(coords,stepUV,uTime,uSpeed);
 if(uInside>.5){
    // Use the exact visible depth of the mirror, trim, wiper arms and
    // dashboard. Rain refracts only the scene beyond the windscreen.
    float z=texture2D(zBuffer,coords).r;
    float invDist=invProjection[2].w*(z*2.-1.)+invProjection[3].w;
    wet*=1.-smoothstep(1.001,1.148,invDist);
 }
 vec2 uv=coords+wet.xy*vec2(.041,.059);
 vec3 c=optics(uv);
 vec3 glow=texture2D(bloom0,uv).rgb*.17+texture2D(bloom1,uv).rgb*.195
          +texture2D(bloom2,uv).rgb*.21+texture2D(bloom3,uv).rgb*.22;
 c+=glow*.46+vec3(.55,.79,1.)*wet.z;
 c*=gain*(1.025-.91*rr);
 c=response(c);
 c=c*.982+vec3(.009,.014,.024);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(floor(uTime*24.),20.),vec2(.06711056,.00583715))));
 c+=(grain-.5)*.014;
 gl_FragColor=vec4(c,detail>2.5?1.:dot(c,vec3(.25,.61,.14)));
}
