// The paint box: one shared material whose shader draws wood grain, cloth weave, stone, fur and glaze,
// so nothing in the game is ever a flat colour. Every object is built from small shaped parts.
import * as T from '../vendor/three.js?v=20270102104215';
export {T};
export const SM=0,WOOD=1,CLOTH=2,METAL=3,STONE=4,ORG=5,FUR=6,GLAZE=7,LEAF=8,STRIPE=9,BRICK=10;
export const U={time:{value:0},snow:{value:0},aut:{value:0}};
const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.6+n3(p*2.3)*.28+n3(p*5.1)*.12;}
`;
export function material(o={}){
  const m=new T.MeshStandardMaterial({vertexColors:true,...o});
  m.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uSnow=U.snow;s.uniforms.uAut=U.aut;
    s.vertexShader='attribute vec4 mk;attribute vec3 gp;varying vec4 vK;varying vec3 vG;varying float vUp;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vK=mk;vG=gp;vUp=normal.y;
      #ifdef SWAY
      float sw=sin(uT*1.3+position.x*2.+position.z*3.)*.02*max(0.,position.y);transformed.x+=sw;transformed.z+=sw*.6;
      #endif`);
    s.fragmentShader='varying vec4 vK;varying vec3 vG;varying float vUp;uniform float uSnow;uniform float uAut;\n'+NOISE+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
      int K=int(vK.x+.5);float H=0.;vec3 C=diffuseColor.rgb;
      if(K==1){vec3 q=vG*vec3(1.6,15.,15.);float w=n3(vG*vec3(1.,3.,3.))*3.;float r=n3(q+w);float f=n3(vG*vec3(9.,95.,95.));float l=smoothstep(.42,.5,r)*(1.-smoothstep(.5,.62,r));
        C*=.8+.34*r+.14*(f-.5);C=mix(C,C*vec3(.62,.52,.46),l*.55);H=r*.5+f*.35-l*.7;}
      else if(K==2){float fd=1.-smoothstep(.5,2.2,fwidth(vG.x*150.)+fwidth(vG.y*150.+vG.z*150.));float a=sin(vG.x*150.)*sin(vG.y*150.+vG.z*150.)*fd;float b=fb(vG*7.);C*=.86+.24*b+.09*a;H=a*.35+b*1.1;}
      else if(K==3){float b=n3(vG*vec3(6.,60.,60.));float t=fb(vG*6.);C*=.82+.18*b+.2*t;H=b*.15;}
      else if(K==4){float b=fb(vG*3.1);float g=n3(vG*48.);C*=.9+.17*b+.05*(g-.5);C=mix(C,C*1.09,smoothstep(.62,.68,n3(vG*7.))*.5);H=b*1.3+g*.35;}
      else if(K==5){float b=fb(vG*9.);float g=smoothstep(.7,.8,n3(vG*44.));C*=.86+.26*b;C=mix(C,C*1.25+.03,g*.35);H=b*.5;}
      else if(K==6){float b=n3(vG*vec3(34.,9.,34.));float g=fb(vG*4.);C*=.8+.26*b+.16*g;H=b*.9;}
      else if(K==7){float b=fb(vG*5.);C*=.88+.22*b;H=b*.12;}
      else if(K==8){float b=fb(vG*8.);float v=n3(vG*30.);C*=.72+.42*b+.14*(v-.5);H=b*.8;}
      else if(K==9){float a=step(.5,fract(vG.x*2.+.25));float b=fb(vG*5.);float d=smoothstep(.17,.14,length(vec2(fract(vG.x*2.)-.5+.25,fract(vG.y*3.)-.5)*vec2(.5,.36)*2.));C=mix(C,C*vec3(.80,.84,.88),a);C=mix(C,vec3(.80,.56,.24),d*(1.-a)*.0);C*=.92+.12*b;H=b*.4;}
      else if(K==10){vec2 u=vec2(vG.x*3.,vG.y*8.);u.x+=.5*mod(floor(u.y),2.);vec2 f=fract(u);float e=min(min(f.x,1.-f.x)*2.4,min(f.y,1.-f.y));float br=smoothstep(.05,.13,e);float t=h3(vec3(floor(u),3.));float b=fb(vG*12.);
        C=mix(vec3(.62,.55,.47)*(.8+.3*b),C*(.68+.55*t)*(.8+.35*b),br);H=br*1.6+b*.7;}
      #ifdef OUTSIDE
      if(K==8){float lu=dot(C,vec3(.3,.6,.1));C=mix(C,mix(vec3(1.5,.62,.16),vec3(1.5,1.05,.3),fb(vG*1.7))*lu*1.25,uAut);}
      C=mix(C,vec3(.86,.9,.96),uSnow*smoothstep(.25,.7,vUp+.4*fb(vG*3.)-.2));
      #endif
      if(K==11){float a=smoothstep(.0,.04,abs(fract(vG.x*2.)-.5)-.24),b=smoothstep(.0,.04,abs(fract(vG.y*2.)-.5)-.24);C=mix(C,vec3(.10,.27,.24),(a+b)*.33);float l1=step(abs(fract(vG.x*2.+.5)-.5),.022),l2=step(abs(fract(vG.y*2.+.5)-.5),.022);C=mix(C,vec3(.98,.80,.36),max(l1,l2)*.8);C*=.95+.1*fb(vG*6.);}
      if(K==12){vec2 u=vec2(vG.x,vG.y+vG.z)*5.;vec2 i=floor(u),f=fract(u)-.5;float r=h3(vec3(i,2.));vec2 o=(vec2(h3(vec3(i,5.)),h3(vec3(i,9.)))-.5)*.5;vec2 d=f-o;float an=atan(d.y,d.x);float s=length(d)*(1.+.45*cos(an*5.+r*6.));C=mix(C*(.75+.5*fb(vG*1.6)),vec3(1.,.88,.5),step(.45,r)*smoothstep(.16,.13,s*(1.6-r*.7)));}
      diffuseColor.rgb=C;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vK.y+H*.06,.05,1.);')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=vK.z;')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);float k=.0045;vec3 g=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2)*k;vec3 q=abs(dt)*normal-g;if(dot(q,q)>1e-20)normal=normalize(mix(normal,normalize(q),.3));}`)
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=C*vK.w;')
     .replace('#include <opaque_fragment>',`{vec3 D=max(diffuseColor.rgb,vec3(.015));const vec3 LW=vec3(.3,.59,.11);float Lm=dot(outgoingLight,LW)/dot(D,LW);vec3 tint=clamp(outgoingLight/(D*Lm+.002),.5,1.7);
        float br=fb(vG*vec3(3.,9.,3.)+7.)-.5;float q=Lm+br*.2*min(1.,Lm*2.);float b1=smoothstep(.24,.33,q),b2=smoothstep(.86,1.02,q),b3=smoothstep(2.1,2.35,q);
        vec3 sh=vec3(.50,.40,.78)*(.30+1.25*min(Lm,.5));vec3 k=mix(sh,vec3(.93,.88,.95),b1);k=mix(k,vec3(1.09,1.06,1.),b2);k=mix(k,vec3(1.3,1.27,1.18),b3);
        float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);k+=rim*.16*b1;
        float pg=h3(vec3(floor(gl_FragCoord.xy*.6),1.))-.5;outgoingLight=pow(D,vec3(.94))*k*mix(vec3(1.),tint,.55)*(1.+pg*.05+br*.09);}
      #include <opaque_fragment>`)};
  if(o.defines)m.defines={...m.defines,...o.defines};m.customProgramCacheKey=()=>'k'+JSON.stringify(o.defines||0);return m}
// the old wood browns become painted driftwood, coral and plum
const HUE={'#8a5a34':'#e59a62','#5d3a22':'#8a4a63','#b98452':'#f6c489','#c9983f':'#ffc23d','#b8653a':'#f0764f','#4a4d52':'#4b4680','#5b3720':'#f5efe4','#5f3a22':'#f5efe4','#54331e':'#e9dfd2','#6b4327':'#ff8f6b','#7a4d2d':'#f7ead6','#9a683d':'#fff6e6','#b4513f':'#ff6f5e','#8b5633':'#3fb5a5','#7d4c2c':'#36a596','#a26a3c':'#ffd79a','#c08852':'#ffe6b8','#a87548':'#f0b878','#a27044':'#5cc0b2','#3e7278':'#3fb5a5','#33383c':'#3f3a70','#33363b':'#3f3a70','#6b3f28':'#7c5aa8','#4a2b1d':'#5a3f86','#7d4c30':'#9a7cc8','#75492a':'#ffb59a','#6d4427':'#ffa88a','#a0693d':'#ff8f6b','#6e3526':'#ff6f5e','#2c666a':'#ff6f5e','#3a7d80':'#ff9180'};
const hue=c=>HUE[c]||c;
export const ink=new T.ShaderMaterial({side:T.BackSide,uniforms:{px:{value:1},fc:{value:new T.Color()},fn:{value:30},ff:{value:200}},vertexShader:`attribute float iw;varying float vF,vD;
#include <common>
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 mv=modelViewMatrix*p;vec3 nn=normalize(mat3(modelViewMatrix)*n);float wob=.8+.45*sin(position.x*9.+position.y*13.+position.z*11.);float f=smoothstep(44.,14.,-mv.z);
mv.xyz+=nn*iw*wob*(.0135+.0011*-mv.z)*(.25+.75*f);vF=f;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,fragmentShader:'varying float vF,vD;uniform vec3 fc;uniform float fn,ff;void main(){gl_FragColor=vec4(mix(mix(vec3(.52,.47,.66),vec3(.20,.12,.30),vF),fc,smoothstep(fn,ff,vD)),1.);}'});
export const MAT=material(),SWAY=material({defines:{SWAY:1,OUTSIDE:1}}),OUT=material({defines:{OUTSIDE:1}});
const DEF={0:[.6,0],1:[.72,0],2:[.95,0],3:[.36,.85],4:[.95,0],5:[.5,0],6:[.95,0],7:[.18,0],8:[.8,0],9:[.95,0],10:[.95,0],11:[.95,0],12:[.9,0]};
const col=new T.Color(),V=new T.Vector3(),N=new T.Vector3(),mx=new T.Matrix4(),nm=new T.Matrix3(),qt=new T.Quaternion(),eu=new T.Euler();
export class Kit{
  constructor(){this.g=[]}
  // o: p position, r rotation, s scale, ro roughness, me metal, em glow, ao bottom shade, k grain scale
  add(geo,c,kind=0,o={}){const p=o.p||[0,0,0],r=o.r||[0,0,0],s=o.s==null?[1,1,1]:typeof o.s==='number'?[o.s,o.s,o.s]:o.s;
    mx.compose(V.set(...p),qt.setFromEuler(eu.set(...r)),new T.Vector3(...s));this.g.push({geo,m:mx.clone(),c:Array.isArray(c)?c.map(hue):hue(c),kind,o,s});return this}
  box(w,h,d,c,kind,o={}){if(o.lo)return this.add(new T.BoxGeometry(w,h,d),c,kind,o);return this.add(rbox(w,h,d,o.b??Math.min(.03,w*.22,h*.22,d*.22)),c,kind,o)}
  sph(rx,ry,rz,c,kind,o={}){const m=o.lo?0:Math.max(rx,ry,rz);return this.add(m<.028?SPH0:m<.09?SPH1:SPH,c,kind,{...o,s:[rx,ry,rz]})}
  cyl(a,b,h,c,kind,o={}){return this.add(new T.CylinderGeometry(a,b,h,o.n||18,1),c,kind,o)}
  cone(a,h,c,kind,o={}){return this.add(new T.ConeGeometry(a,h,o.n||16),c,kind,o)}
  lat(pts,c,kind,o={}){if(pts[0][1]>pts[pts.length-1][1])pts=[...pts].reverse();return this.add(new T.LatheGeometry(smooth(pts,o.sm??1),o.n||18),c,kind,o)}
  tor(R,r,c,kind,o={}){return this.add(new T.TorusGeometry(R,r,o.m||6,o.n||18,o.arc||6.2832),c,kind,o)}
  tube(pts,r,c,kind,o={}){return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),o.n||10,r,o.m||6),c,kind,o)}
  cap(r,h,c,kind,o={}){return this.add(new T.CapsuleGeometry(r,h,5,12),c,kind,o)}
  ext(shape,d,c,kind,o={}){const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:o.b!==0,bevelSize:o.b??.01,bevelThickness:o.b??.01,bevelSegments:2,curveSegments:o.cs||10});g.translate(0,0,-d/2);return this.add(g,c,kind,o)}
  kit(k,o={}){const q=new Kit().add(SPH,'#fff',0,o).g[0].m;for(const e of k.g)this.g.push({...e,m:q.clone().multiply(e.m)});return this}
  build(){let nv=0,ni=0;for(const e of this.g){nv+=e.geo.attributes.position.count;ni+=e.geo.index?e.geo.index.count:e.geo.attributes.position.count}
    const P=new Float32Array(nv*3),Q=new Float32Array(nv*3),C=new Float32Array(nv*3),G=new Float32Array(nv*3),K=new Float32Array(nv*4),W=new Float32Array(nv),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,ii=0;
    for(const {geo,m,c,kind,o,s} of this.g){const a=geo.attributes.position,n=geo.attributes.normal;nm.getNormalMatrix(m);geo.computeBoundingBox();const b=geo.boundingBox,sz=[(b.max.x-b.min.x)*s[0],(b.max.y-b.min.y)*s[1],(b.max.z-b.min.z)*s[2]];
      const srt=[...sz].sort((a,b)=>a-b),mid=srt[1]*m.getMaxScaleOnAxis()/Math.max(...s),ink=o.ink??Math.min(1,Math.max(0,(mid-.02)/.09));const mxd=Math.max(...sz),long=sz.indexOf(mxd),k=o.k??Math.min(3.2,Math.max(1,.75/mxd));const ord=kind===1?(long===0?[0,1,2]:long===1?[1,0,2]:[2,0,1]):[0,1,2];
      const se=(this.g.length*7.13+v*.0137)%50,de=DEF[kind];const cs=Array.isArray(c)?c:[c,c];const c0=new T.Color(cs[0]),c1=new T.Color(cs[1]);const ao=o.ao??.26;
      for(let i=0;i<a.count;i++){V.fromBufferAttribute(a,i);const l=[V.x*s[0]*k,V.y*s[1]*k,V.z*s[2]*k];const ty=sz[1]?(V.y-b.min.y)*s[1]/sz[1]:1;
        const off=o.w?0:se,ox=o.gx||0;G[(v+i)*3]=l[ord[0]]+off+ox;G[(v+i)*3+1]=l[ord[1]]+off*.7;G[(v+i)*3+2]=l[ord[2]]+off*.3;
        V.applyMatrix4(m);P.set([V.x,V.y,V.z],(v+i)*3);N.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();Q.set([N.x,N.y,N.z],(v+i)*3);
        col.copy(c0).lerp(c1,ty).multiplyScalar(1-ao*(1-ty)*(1-ty));C.set([col.r,col.g,col.b],(v+i)*3);W[v+i]=ink;K.set([kind,o.ro??de[0],o.me??de[1],o.em||0],(v+i)*4)}
      if(geo.index)for(let i=0;i<geo.index.count;i++)I[ii++]=geo.index.getX(i)+v;else for(let i=0;i<a.count;i++)I[ii++]=v+i;v+=a.count}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('gp',new T.BufferAttribute(G,3));g.setAttribute('mk',new T.BufferAttribute(K,4));g.setAttribute('iw',new T.BufferAttribute(W,1));g.addGroup(0,ni,0);g.addGroup(0,ni,1);g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();g.computeBoundingBox();return g}
}
const SPH=new T.SphereGeometry(1,20,14),SPH1=new T.SphereGeometry(1,12,8),SPH0=new T.SphereGeometry(1,7,5);
const smooth=(p,on)=>{const v=p.map(a=>new T.Vector2(Math.max(0,a[0]),a[1]));return on?new T.SplineCurve(v).getPoints(p.length*2+2).map(q=>(q.x=Math.max(0,q.x),q)):v};
const RB={};
export function rbox(w,h,d,r){const key=[w,h,d,r].map(x=>x.toFixed(3)).join();if(RB[key])return RB[key];
  // a box with softened edges: every face catches a bright line of light at its rim
  const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal;const H=[w/2,h/2,d/2],f=[];const i3=[-1,-1/3,1/3,1];
  for(let i=0;i<p.count;i++){const c=[p.getX(i)*2,p.getY(i)*2,p.getZ(i)*2],nn=[n.getX(i),n.getY(i),n.getZ(i)];const ax=nn.findIndex(x=>Math.abs(x)>.5);const q=[0,0,0],m=[0,0,0];
    for(let a=0;a<3;a++){const s=Math.sign(c[a]);if(a===ax){q[a]=s*H[a];m[a]=s}else if(Math.abs(c[a])>.9){q[a]=s*(H[a]-r*.29);m[a]=s*.72}else q[a]=s*(H[a]-r)}
    if(Math.abs(m[0])+Math.abs(m[1])+Math.abs(m[2])>1.1)q[ax]=Math.sign(c[ax])*(H[ax]-r*.29);
    const l=Math.hypot(...m);p.setXYZ(i,...q);n.setXYZ(i,m[0]/l,m[1]/l,m[2]/l)}
  return RB[key]=g}
export const shape=(pts,holes=[])=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));return s};
export const hash=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
export const shade=(c,f)=>{const k=new T.Color(c);k.multiplyScalar(f);return '#'+k.getHexString()};

export const INK=[MAT,ink],INKOUT=[OUT,ink],INKSWAY=[SWAY,ink];
