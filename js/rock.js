// Stone: carved cliffs, stacks, arches and boulders, and the material that makes them read as real rock.
// Every shape is a function, so it can be built twice: once finely for close up, once lightly for far away.
import * as THREE from 'three';
import {U,TAP} from './shaders.js';
import {noise,rng,col,lerpC} from './util.js';
const {sin,cos,PI,min,max,abs,hypot,floor}=Math,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>min(b,max(a,v)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647);n=Math.imul(n^n>>>13,1274126177);n=Math.imul(n^n>>>15,2246822519);return((n^n>>>16)>>>0)/4294967296};
const fbm=(x,y,z)=>noise(x,y,z)*.6+noise(x*2.1,y*2.1,z*2.1)*.28+noise(x*4.3,y*4.3,z*4.3)*.12;
// blocks: nearest and second-nearest cell, and a random number for the nearest
function cell(x,y,z){const X=floor(x),Y=floor(y),Z=floor(z);let a=9,b=9,id=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const p=X+i,q=Y+j,r=Z+k,h=h3(p,q,r),dx=p+h-x,dy=q+(h*57.31%1)-y,dz=r+(h*131.7%1)-z,d=dx*dx+dy*dy+dz*dz;if(d<a){b=a;a=d;id=h*917.3%1}else if(d<b)b=d}return[Math.sqrt(a),Math.sqrt(b),id]}
// how far the stone stands out from its smooth form, in metres: ledges, blocks, water-worn flutes
export function relief(x,y,z,seed){
  const w=y*.30+2.1*fbm(x*.045+seed,y*.02,z*.045),l=floor(w),s=w-l,ledge=(s<.78?s/.78:1-(s-.78)/.22)*(.35+.9*h3(l,seed*7|0,3)),
    c=cell(x*.17+seed,y*.12,z*.17),edge=ss(0,.22,c[1]-c[0]),block=(c[2]-.5)*1.7*edge-.55*(1-edge),
    f=1-abs(noise(x*.21+seed,y*.028,z*.21))*2.4,flute=-(max(0,f)**3),fine=fbm(x*.55,y*.55,z*.55+seed)*.55;
  return ledge*.95+block+flute+fine-.35}

export const STONE=[ // three tones each: main, second, warm accent
  [0xb8a88c,0x8d8f86,0xc98f5a],[0x8fa0ae,0x66788f,0xb79ac0],[0xc08a68,0x9a6a62,0xe0b07a],[0xa3a88a,0x74897c,0xd0b070],[0xa796b8,0x7a7aa6,0xe0a0a8]].map(p=>p.map(col));
export class Stone{
  constructor(tone=0,vein=0){this.parts=[];this.tone=STONE[tone%STONE.length];this.vein=vein}
  // fn(u,v) -> [x,y,z,shade]; u wraps around, v runs bottom to top
  skin(rows,cols,fn){this.parts.push({rows,cols,fn});return this}
  sheet(rows,cols,fn,keep){this.parts.push({rows,cols,fn,open:1,keep});return this} // flat, with holes where keep(u,v) is false
  boulder(x,y,z,s,seed,sq=.8){const r=rng(seed*7919+13|0),pl=[];for(let i=0;i<13;i++){const a=r()*TAU,h=r()*2-1,k=Math.sqrt(1-h*h);pl.push([cos(a)*k,h,sin(a)*k,.62+r()*.42])}const spin=r()*TAU,sx=.8+r()*.5,sz=.8+r()*.5;
    return this.skin(18,26,(u,v)=>{const t=(v-.5)*PI*.9999,a=u*TAU+spin,k=cos(t),d=[cos(a)*k,sin(t),sin(a)*k];let m=1.12;for(const p of pl){const q=d[0]*p[0]+d[1]*p[1]+d[2]*p[2];if(q>.05)m=min(m,p[3]/q)}const X=d[0]*m*s*sx,Y=d[1]*m*s*sq,Z=d[2]*m*s*sz,n=fbm(X*.9/s*2+seed,Y*2/s,Z*2/s)*.10*s;return[x+X+d[0]*n,y+Y+d[1]*n,z+Z+d[2]*n,.70+.30*ss(-.9,.4,d[1])]})}
  build(q){ // q: 1 fine, 1/3 light
    const P=[],N=[],C=[],F=[],T=[],I=[],[A,Bc,W]=this.tone;
    for(const {rows,cols,fn,open=0,keep} of this.parts){const R=max(5,Math.round(rows*q)),S=max(8,Math.round(cols*q))+open,o=P.length/3,pos=new Float32Array((R+1)*S*3),sh=new Float32Array((R+1)*S);
      for(let k=0,i=0;k<=R;k++)for(let j=0;j<S;j++,i++){const p=fn(j/(S-open),k/R);pos[i*3]=p[0];pos[i*3+1]=p[1];pos[i*3+2]=p[2];sh[i]=p[3]}
      const ix=[];for(let k=0;k<R;k++)for(let j=0;j<S-open;j++){if(keep&&!keep((j+.5)/(S-1),(k+.5)/R))continue;const a=k*S+j,b=k*S+(j+1)%S;ix.push(a,b+S,b,a,a+S,b+S)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const n=g.attributes.normal.array;
      for(let i=0;i<sh.length;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],s=clamp(.5+1.3*fbm(x*.05,y*.11,z*.05),0,1),w=clamp(fbm(x*.09+9,y*.05,z*.09)*2.2,0,1);
        P.push(x,y,z);N.push(n[i*3],n[i*3+1],n[i*3+2]);C.push(...lerpC(lerpC(A,Bc,s),W,w*.75));F.push(clamp(.5+2*noise(x*.07+3,y*.07,z*.07),0,1),0,clamp(sh[i],.2,1));T.push(this.vein,0)}
      for(const i of ix)I.push(o+i);g.dispose()}
    const g=new THREE.BufferGeometry(),a=(k,v,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(v,n));a('position',P,3);a('normal',N,3);a('color',C,3);a('fx',F,3);a('uv',T,2);g.setIndex(I);g.computeBoundingSphere();return g}
}

// ---- forms
const shadeOf=d=>clamp(.80+d*.24,.42,1);
export function isle(S,R,seed,depth){
  const edge=a=>R*(1+.30*noise(cos(a)*1.3+seed,sin(a)*1.3,seed)+.12*noise(cos(a)*3.5,sin(a)*3.5+seed,2));
  const ht=(x,z)=>{const r=hypot(x,z)/edge(Math.atan2(z,x));return max(0,1-r*r)*R*.17+fbm(x*.09+seed,z*.09,seed)*R*.13*max(0,1-r*.6)};
  S.skin(90,176,(u,v)=>{const a=u*TAU,cx=cos(a),cz=sin(a),e=edge(a);if(v>=.7){const r=e*(1-(v-.7)/.3),x=cx*r,z=cz*r;return[x,ht(x,z),z,1]}
    const t=1-v/.7,lob=fbm(cx*1.9+seed,t*1.6,cz*1.9),jag=fbm(cx*4+seed,t*3,cz*4+5);let r=e*max(0,(1-t)**.55*(1-.34*sin(PI*t)**.8+lob*1.15*t+jag*.5*t));
    const y=-R*depth*t**1.1*(1+jag*.45+.55*lob*t)-.25,x=cx*r+R*.12*t*t*sin(seed),z=cz*r,d=relief(x,y,z,seed),k=min(1,r/(R*.25))*min(1,t*9);r+=d*k*(.55+R*.022);return[cx*r+R*.12*t*t*sin(seed),y,cz*r,shadeOf(d)*(1-.25*t)]});
  return{ht,edge}}
export function stack(S,R,H,seed,o={}){ // a sea stack. o: x,z place, sx,sz stretch, lean, crest height along its length
  const X=o.x||0,Z=o.z||0,sx=o.sx||1,sz=o.sz||1,lean=o.lean||0,crest=o.crest||(()=>1),belly=o.belly??.13,big=min(1.5,.55+R*.055);
  const at=(a,y)=>{const t=clamp(y/H,0,1),ca=cos(a),sa=sin(a);let r=R*(1.06-(o.taper??.34)*t+belly*sin(t*7+seed)+.34*fbm(ca*1.3+seed,y*.04,sa*1.3));
    r*=1-.17*Math.exp(-(((y-1.5)/1.15)**2))+.42*ss(.6,-6,y); // the notch the sea has cut, and the foot spreading under water
    const x=ca*r*sx,z=sa*r*sz,d=relief(x+X,y,z+Z,seed);const l=hypot(x,z)||1;return{x:x+x/l*d*big+lean*t*t*H*cos(seed*3)+X,z:z+z/l*d*big+lean*t*t*H*sin(seed*3)+Z,r:l+d*big,d}};
  const cx=lean*H*cos(seed*3)+X,cz=lean*H*sin(seed*3)+Z;
  S.skin(150,o.cols||168,(u,v)=>{const a=u*TAU;if(v<=.8){const y=-6+(H+6)*(v/.8),p=at(a,y),c=y>0?crest(p.x-X):1;return[p.x,y*c+noise(cos(a)*2,y*.1,sin(a)*2+seed)*1.2*clamp(y/H,0,1),p.z,shadeOf(p.d)]}
    const f=1-(v-.8)/.2,p=at(a,H),x=mix(cx,p.x,f),z=mix(cz,p.z,f);return[x,(H+(1-f*f)*R*.30)*crest(x-X)+noise(cos(a)*2,H*.1,sin(a)*2+seed)*1.2*f+fbm(x*.16,seed,z*.16)*R*.16*(1-f*f),z,1]});
  return{at,top:[cx,H+R*.22,cz]}}
export function islet(S,R,h,seed){const edge=a=>R*(1+.28*noise(cos(a)*1.3+seed,sin(a)*1.3,seed));
  const ht=(x,z)=>{const r=hypot(x,z)/edge(Math.atan2(z,x)),b=-4.8+(h+4.8)*max(0,1-r**2.6)+fbm(x*.13+seed,1,z*.13)*2.2*max(0,1-r),rim=ss(.45,.72,r)*ss(1,.84,r);return b+rim*(relief(x,b*2,z,seed)*.75+.25)};
  S.skin(48,132,(u,v)=>{const a=u*TAU,r=edge(a)*(1-v),x=cos(a)*r,z=sin(a)*r;return[x,ht(x,z),z,.72+.28*v]});return{ht,edge}}
export function arch(S,W,H,seed,skew=0){
  const path=t=>[-cos(PI*t)*W,(sin(PI*t)**.8)*H*(1+skew*(t-.5))-6];
  const thick=t=>(4.4+3.4*cos(PI*t)**2)*(1+.30*fbm(t*7+seed,1,1));
  S.skin(150,96,(u,v)=>{const t=v*.998+.001,p=path(t),e=.004,q0=path(max(0,t-e)),q1=path(min(1,t+e)),tx=q1[0]-q0[0],ty=q1[1]-q0[1],l=hypot(tx,ty)||1,nx=-ty/l,ny=tx/l,b=-u*TAU,cb=cos(b),sb=sin(b),zz=sin(t*5+seed)*2;
    let r=thick(t)*(1+.26*fbm(cb*1.5+seed,t*9,sb*1.5));const y0=p[1];r*=1-.16*Math.exp(-(((y0-1.5)/1.2)**2))+.35*ss(.5,-6,y0);
    const x=p[0]+nx*cb*r,y=p[1]+ny*cb*r,z=sb*r*1.15+zz,d=relief(x,y,z,seed),k=.85;return[x+nx*cb*d*k,y+ny*cb*d*k,z+sb*d*k,shadeOf(d)*(cb*ny<-.2?.78:1)]})}

// ---- a tileable stone texture painted by the graphics card: r height, gb slope, a distance to the nearest crack
let tex=null;
export function stoneTexture(ren,N=1024){
  if(tex)return tex;const base={depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping};
  const a=new THREE.WebGLRenderTarget(N,N,{...base,type:THREE.HalfFloatType}),b=new THREE.WebGLRenderTarget(N,N,{...base,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:8});
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
  const m1=new THREE.ShaderMaterial({depthTest:false,vertexShader:vs,fragmentShader:`varying vec2 v;
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec2 p,float P){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define G(o) dot(normalize(h2(mod(i+o,P)+P*3.)-.5),f-o)
return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y);}
float fb(vec2 p,float P){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*gn(p*P,P);P*=2.;a*=.52;}return s;}
vec4 wo(vec2 p,float P){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.),dl=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y),h=h2(mod(i+o,P)+P),d=o+h-f;float l=dot(d,d);if(l<a){b=a;a=l;id=h;dl=d;}else if(l<b)b=l;}
 vec2 r=normalize(id-.5);return vec4(sqrt(b)-sqrt(a),dot(dl,r),id.x,id.y);}
void main(){vec2 w=vec2(fb(v+.13,4.),fb(v+.57,4.))*.11;vec4 A=wo((v+w)*5.,5.),B=wo((v+w*1.2)*13.,13.),D=wo((v+w)*34.,34.);
 float n=fb(v,6.),r=1.-abs(fb(v+.31,5.))*2.6,g=fb(v+.77,40.);
 float h=.46+A.y*.34+(A.z-.5)*.20+B.y*.17+(B.z-.5)*.10+D.y*.05+n*.34+r*.09+g*.11;
 h-=.22*(1.-smoothstep(0.,.10,A.x))+.09*(1.-smoothstep(0.,.10,B.x));
 gl_FragColor=vec4(h,A.x,0.,1.);}`});
  const m2=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:a.texture},e:{value:1/N}},vertexShader:vs,fragmentShader:`varying vec2 v;uniform sampler2D t;uniform float e;float H(float x,float y){return texture2D(t,v+vec2(x,y)*e).r;}
void main(){float dx=(H(1.,0.)-H(-1.,0.))*2.+H(1.,1.)-H(-1.,1.)+H(1.,-1.)-H(-1.,-1.),dy=(H(0.,1.)-H(0.,-1.))*2.+H(1.,1.)-H(1.,-1.)+H(-1.,1.)-H(-1.,-1.);gl_FragColor=vec4(H(0.,0.),.5+dx*1.9,.5+dy*1.9,texture2D(t,v).g);}`});
  const old=ren.getRenderTarget();q.material=m1;ren.setRenderTarget(a);ren.render(sc,cam);q.material=m2;ren.setRenderTarget(b);ren.render(sc,cam);ren.setRenderTarget(old);a.dispose();m1.dispose();m2.dispose();q.geometry.dispose();
  U.uStone.value=b.texture;return tex=b.texture}

export const VEINS=[0x4df0c0,0x58d8ff,0xc88aff,0xff9ad8,0xb8ff70,0x40fff0].map(h=>new THREE.Color(h));
export function stoneMaterial(){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});m.defines={...m.defines,FINE:1};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.uTime,uGlow:U.uGlow,uNoise:U.uNoise,uStone:U.uStone,uSun:U.uSun,uSunCol:U.uSunCol,uRimC:U.uRimC,uSea:U.uSea,uWetAll:U.uWetAll,uVein:{value:VEINS},uTap:U.uTap,uTapC:U.uTapC});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 fx;varying vec3 vFx,vLoc,vLN,vWN;varying float vWy,vVn;').replace('#include <begin_vertex>',`#include <begin_vertex>
vFx=fx;vLoc=position;vLN=normal;vVn=uv.x;vWN=mat3(modelMatrix)*normal;vWy=(modelMatrix*vec4(position,1.)).y;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vFx,vLoc,vLN,vWN;varying float vWy,vVn;uniform float uTime,uGlow,uWetAll;uniform sampler2D uNoise,uStone;uniform vec3 uSunCol,uRimC,uSea,uVein[6];uniform mat3 normalMatrix;
${TAP}float stWet,stMoss,stGlow;vec3 stB;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
vec3 tw=pow(abs(normalize(vLN)),vec3(4.));tw/=tw.x+tw.y+tw.z;float vd=length(vViewPosition);
vec4 ax=texture2D(uStone,vLoc.zy*.052),ay=texture2D(uStone,vLoc.xz*.052),az=texture2D(uStone,vLoc.xy*.052);
vec4 bx=texture2D(uStone,vLoc.zy*.21+.37),by=texture2D(uStone,vLoc.xz*.21+.37),bz=texture2D(uStone,vLoc.xy*.21+.37);
vec4 A=ax*tw.x+ay*tw.y+az*tw.z,B=bx*tw.x+by*tw.y+bz*tw.z;float H=A.r*.5+B.r*.5;stB=vec3(0.);
stB.zy+=((ax.gb-.5)*1.5+(bx.gb-.5)*1.15)*tw.x;stB.xz+=((ay.gb-.5)*1.5+(by.gb-.5)*1.15)*tw.y;stB.xy+=((az.gb-.5)*1.5+(bz.gb-.5)*1.15)*tw.z;
#ifdef FINE
float fn=smoothstep(60.,8.,vd);if(fn>.01){vec4 cx=texture2D(uStone,vLoc.zy*.83),cy=texture2D(uStone,vLoc.xz*.83),cz=texture2D(uStone,vLoc.xy*.83);vec4 Cc=cx*tw.x+cy*tw.y+cz*tw.z;H=mix(H,H*.72+Cc.r*.28,fn);stB.zy+=(cx.gb-.5)*tw.x*fn;stB.xz+=(cy.gb-.5)*tw.y*fn;stB.xy+=(cz.gb-.5)*tw.z*fn;}
#endif
float mac=texture2D(uNoise,vLoc.xz*.013+vLoc.y*.007).r,mac2=texture2D(uNoise,vec2(vLoc.x+vLoc.z,vLoc.y*.10)*.045).r;
vec3 rock=diffuseColor.rgb*(.50+1.02*smoothstep(.18,.82,H));
rock*=mix(.60,1.,smoothstep(0.,.13,A.a))*mix(.80,1.,smoothstep(0.,.12,B.a));                      // dark in the cracks
float band=sin(vLoc.y*.95+mac*9.)*.5+.5;rock=mix(rock,rock*vec3(1.16,1.0,.82),band*.45);            // layers of warmer stone
rock*=1.-.42*smoothstep(.50,.72,mac2)*(1.-tw.y);                                                    // rain streaks
vec3 wn=normalize(vWN);
stMoss=smoothstep(.40,.72,wn.y+(H-.5)*.75+(mac-.5)*1.5)*smoothstep(1.2,2.8,vWy);stMoss=max(stMoss,smoothstep(.58,.74,mac+(H-.5)*.25)*smoothstep(-.35,.15,wn.y)*.62*smoothstep(1.5,4.,vWy));
vec4 mfx=texture2D(uNoise,vLoc.xz*.62+vLoc.y*.21),mfy=texture2D(uNoise,vLoc.zy*.55+vLoc.x*.17),mg=texture2D(uNoise,(vLoc.xz+vLoc.yy)*2.3);float tuft=mfx.a*.45+mfy.r*.25+mg.r*.30;
stMoss=smoothstep(.30,.62,stMoss+(tuft-.5)*1.15);
vec3 mossC=mix(vec3(.022,.075,.018),vec3(.155,.255,.045),smoothstep(.34,.70,tuft));mossC=mix(mossC,vec3(.025,.17,.115)*(.5+tuft),smoothstep(.48,.72,mac2)*.75);mossC=mix(mossC,vec3(.30,.24,.07)*(.5+tuft),smoothstep(.62,.80,mfy.a)*.5);
rock=mix(rock,mossC,stMoss);stB+=vec3(mfx.g-.5+mg.g-.5,0.,mfx.b-.5+mg.b-.5)*stMoss*smoothstep(90.,15.,vd)*1.3;
float tide=(mac2-.5)*1.5+(B.r-.5)*.7;stWet=smoothstep(1.75,.35,vWy+tide);
float weed=smoothstep(.95,.25,vWy+tide*.7);rock=mix(rock,rock*vec3(.45,.50,.46),stWet);rock=mix(rock,vec3(.035,.10,.05)*(.6+B.r),weed*.72);
rock+=vec3(.16,.15,.13)*smoothstep(.22,.0,abs(vWy+tide-1.62))*smoothstep(.45,.7,B.r);                // a pale salt line
stWet=max(stWet,uWetAll*(1.-stMoss)*.8);
float vm=smoothstep(.55,.80,vFx.x)*(1.-stMoss);stGlow=vm*(smoothstep(.055,.0,A.a)+.20*smoothstep(.22,.0,A.a));
diffuseColor.rgb=rock;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.92-.16*H,1.,stMoss),.24,stWet*.85);')
    .replace('#include <normal_fragment_maps>','normal=normalize(normal-normalMatrix*stB*(1.35-.35*stMoss));')
    .replace('#include <aomap_fragment>',`float ao=vFx.z*mix(.55,1.,smoothstep(.15,.6,H));reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.72,1.,ao);`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
#ifdef USE_FOG
totalEmissiveRadiance+=tapGlow(vFW)*(diffuseColor.rgb*1.5+.10+stGlow);
#endif
{vec3 V=normalize(vViewPosition),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float rim=pow(1.-max(dot(normal,V),0.),3.);
totalEmissiveRadiance+=(diffuseColor.rgb*.75+.05)*uRimC*rim*(.45+.55*max(dot(normal,up),0.))*vFx.z;                       // sky wrapping round the edges
float low=exp(-max(vWy,0.)*.13)*(.55-.45*dot(normal,up));totalEmissiveRadiance+=diffuseColor.rgb*uSea*low;                 // light coming back up off the sea
vec2 cq=vLoc.xz*.09+vLoc.y*.05;float c1=texture2D(uNoise,cq+uTime*vec2(.012,.008)).r,c2=texture2D(uNoise,cq*1.3-uTime*vec2(.010,.013)).a;float ca=pow(1.-abs(c1-c2)*2.2,9.);
totalEmissiveRadiance+=diffuseColor.rgb*(uSunCol*.55+uSea*2.5)*max(ca,0.)*exp(-max(vWy,0.)*.22)*(1.-tw.y);                 // rippling light
vec3 vc=uVein[int(vVn+.5)];totalEmissiveRadiance+=vc*stGlow*uGlow*1.05*(.7+.3*sin(uTime*.7+vLoc.y*.3+vLoc.x*.1));}`)};
  return m}
