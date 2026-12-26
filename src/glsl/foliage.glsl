varying vec3 vP,vC;
varying vec2 vUv;
varying float vKind;
uniform sampler2D cedars;
uniform sampler2D bushes;
uniform float leafMSAA;
#ifdef LIGHTWEIGHT
varying float veil;
#endif
void main(){
 bool small=vKind>.5;
 vec4 leaf=small?texture2D(bushes,vUv):texture2D(cedars,vUv);
 float cut=small?.323:.385;
 float coverage=mix(step(cut,leaf.a),smoothstep(max(.042,cut-.279),cut+.314,leaf.a),leafMSAA);
 if(coverage<.036)discard;
 #ifdef LIGHTWEIGHT
 vec3 tint=leaf.rgb*(.19+.828*leaf.rgb);
 gl_FragColor=vec4(mix(vC*tint,vec3(.039,.087,.149),veil),1.);
 #else
 clipReflected(vP);
 vec3 q=localPoint(vP);
 float height=small?fract(vUv.y*2.):vUv.y;
 vec3 amb=vec3(.074,.114,.20)*(.21+1.03*height)*(small?1.3:1.);
 vec3 normal=normalize(cameraPosition-vP+vec3(.15,1.01,.2));
 vec3 light=amb+xenon*beams(q)*.44+street(vP,normal)*(small?.735:.56);
 vec3 c=light*vC*pow(leaf.rgb,vec3(1.72));
 float transmission=pow(max(dot(normalize(vP-cameraPosition),normalize(moon)),0.),8.);
 c+=vC*vec3(.064,.075,.104)*transmission*leaf.r;
 gl_FragColor=vec4(haze(c,vP),coverage);
 #endif
}
