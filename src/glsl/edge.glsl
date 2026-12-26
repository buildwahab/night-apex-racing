// Post-tonemap reconstruction for single-sample targets. Alpha stores display
// luma. Corners steer a short tangent filter and isolated highlights keep a
// fraction of their original energy so the wet road does not turn milky.
uniform sampler2D colorBuffer;
uniform vec2 stepUV;
varying vec2 coords;
void main(){
 vec4 p=texture2D(colorBuffer,coords);
 vec4 tl=texture2D(colorBuffer,coords+stepUV*vec2(-.84,.84));
 vec4 tr=texture2D(colorBuffer,coords+stepUV*vec2(.84,.84));
 vec4 bl=texture2D(colorBuffer,coords+stepUV*vec2(-.84,-.84));
 vec4 br=texture2D(colorBuffer,coords+stepUV*vec2(.84,-.84));
 float hi=max(max(tl.a,tr.a),max(bl.a,br.a));
 float lo=min(min(tl.a,tr.a),min(bl.a,br.a));
 float range=max(p.a,hi)-min(p.a,lo);
 float threshold=max(.042,.108*hi);
 if(range<threshold){gl_FragColor=vec4(p.rgb,1.);return;}
 vec2 d=vec2(tl.a+tr.a-bl.a-br.a, tl.a+bl.a-tr.a-br.a);
 float power=dot(d,d);
 float corner=abs(tl.a+br.a-tr.a-bl.a);
 vec2 drift=d*inversesqrt(power+.00002);
 float dominance=max(abs(drift.x),abs(drift.y));
 drift*=stepUV*(1.+.39*smoothstep(.03,.36,range))/(dominance+.001);
 vec4 inner=(texture2D(colorBuffer,coords+drift*.36)+texture2D(colorBuffer,coords-drift*.36))*.5;
 vec4 outer=(texture2D(colorBuffer,coords+drift)+texture2D(colorBuffer,coords-drift))*.5;
 vec4 sides=(tl+tr+bl+br)*.25;
 float limit=1.-smoothstep(.031,.31,max(0.,abs(outer.a-p.a)-range*.265));
 float pin=smoothstep(.0,.26,max(0.,max(lo-p.a,p.a-hi)));
 vec4 result=mix(inner,outer,.31*limit);
 float amount=smoothstep(threshold,threshold*1.91,range);
 vec3 aa=mix(result.rgb,sides.rgb,.24*pin+.089*clamp(corner,0.,1.));
 gl_FragColor=vec4(mix(p.rgb,aa,amount*.753),1.);
}
