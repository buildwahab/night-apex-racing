// Low-detail roadside material. One patina tap or one decal lookup per
// surface. Keep the dipped beams, reflective markers and light falloff.
varying vec3 vP,vN,vC;
varying vec2 vUv;
varying float vKind;
uniform sampler2D basalt,signs;
void main(){
  vec3 V=cameraPosition-vP;
  float d2=dot(V,V);
  float air=1.-exp(-max(0.,sqrt(d2)-4.)*.00354);
  vec3 fog=vec3(.042,.092,.155);
  float k=floor(vKind+.5);
  vec3 base=vC;
  if(k==7.||k==16.||k==20.){
     if(k==20.)base=vec3(.071,.15,.21)*(.37+texture2D(weather,vUv*.06+uTime*.22).r);
     if(k==16.)base*=.47+.47*vUv.y;
     gl_FragColor=vec4(mix(base,fog,air),1.);
     return;
  }
  V*=inversesqrt(max(.0004,d2));
  vec3 N=facing(normalize(vN),V);
  float retro=(k==6.?2.14:k==1.?.69:0.);
  float metal=k==14.?.67:k==3.?.88:k==2.?.33:.09;
  if(k==9.||k==11.){
     vec4 data=texture2D(signs,vUv);
     if(data.a<.4)discard;
     base=data.rgb*data.rgb;
     if(k==11.){gl_FragColor=vec4(mix(base*.83,fog,air),1.);return;}
     retro=.28;
  }else if(k==5.||k==19.){
     vec3 point=vP*.127;
     vec3 axes=abs(N);
     vec2 plane=axes.x>axes.z?point.zy:point.xy;
     if(axes.y>max(axes.x,axes.z))plane=point.xz;
     vec4 rock=texture2D(basalt,plane);
     float moss=smoothstep(.49,.73,rock.a+.11*N.y);
     N=normalize(N+vec3(rock.g-.5,rock.b-.5,rock.g-.5)*.86);
     base*=sq(.497+.957*rock.r)*mix(vec3(1.),vec3(.49,.72,.43),moss);
  }else if(k==10.){
     vec2 tile=abs(fract(vUv/vec2(3.2,1.9))-.5);
     vec4 stain=texture2D(weather,vUv*vec2(.095,.077));
     float holes=1.-smoothstep(.022,.044,length((tile-.374)*vec2(3.2,1.9)));
     base*=(.34+.83*stain.b+.51*stain.g)*(1.-.43*smoothstep(.486,.5,max(tile.x,tile.y))-.69*holes);
  }else if(k==13.){
     vec2 holes=fract((vUv+vec2(vUv.y,-vUv.x))*8.);
     if(min(holes.x,holes.y)>.085||d2>2100.)discard;
  }else if(k==14.){
     base*=.97-.46*exp(-sq((vUv.y-.402)*13.));
  }else if(k==8.||k==12.||k==4.||k==17.||k==21.){
     base*=.47+.77*texture2D(weather,vUv*vec2(.164,.086)).g;
  }
  vec3 q=localPoint(vP);
  float a=max(.0,dot(N,normalize(uOrigin+uUp*.55-vP)));
  float spot=beams(q);
  vec3 light=ambient(N)*(1.-.78*uCover)+street(vP,N)+xenon*spot*(.08+.55*a+retro);
  vec3 color=base*(light+.18*retro);
  vec3 ref=reflect(-V,N);
  float shine=.23+.77*pow5(1.-sat(dot(V,N)));
  color+=metal*shine*vec3(.085,.15,.245)*smoothstep(-.34,.42,ref.y);
  gl_FragColor=vec4(mix(color,fog,air),1.);
}
