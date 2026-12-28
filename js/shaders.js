// Shared uniforms, fog, waves, and the custom materials (sky, water, ripples, flora, spirits)
import * as THREE from 'three';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h);

// ---- tileable noise: r = height, gb = its slope, a = second noise
function perlin(per,seed){const g=[];let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<per*per;i++){const a=r()*6.283;g.push([Math.cos(a),Math.sin(a)])}
  const f=t=>t*t*t*(t*(t*6-15)+10);
  return(x,y)=>{x*=per;y*=per;const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,d=(i,j)=>{const q=g[((X+i)%per+per)%per+(((Y+j)%per+per)%per)*per];return q[0]*(u-i)+q[1]*(v-j)};const a=f(u),b=f(v);return(d(0,0)*(1-a)+d(1,0)*a)*(1-b)+(d(0,1)*(1-a)+d(1,1)*a)*b}}
function noiseTexture(){
  const N=256,o=[4,8,16,32,64].map((p,i)=>perlin(p,77+i*13)),o2=[3,7,15,31].map((p,i)=>perlin(p,911+i*7)),h=new Float32Array(N*N),d=new Uint8Array(N*N*4);
  const F=(l,x,y,k)=>{let a=1,s=0;for(const n of l){s+=n(x,y)*a;a*=k}return s};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)h[y*N+x]=F(o,x/N,y/N,.55);
  const q=v=>Math.max(0,Math.min(255,v*255));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];
    d[i*4]=q(.5+h[i]*.62);d[i*4+1]=q(.5+dx*2.4);d[i*4+2]=q(.5+dy*2.4);d[i*4+3]=q(.5+F(o2,x/N,y/N,.5)*.62)}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
export const U={uTime:{value:0},uGlow:{value:1},uLan:{value:1},uSun:{value:V3(0,1,0)},uSunCol:{value:C(0xffffff)},uFogSun:{value:C(0)},uNoise:{value:noiseTexture()},uBoat:{value:V3()},uStone:{value:null},uRimC:{value:C(0x88aabb)},uSea:{value:C(0)},uWetAll:{value:0},uSwell:{value:1},uTrip:{value:0},uFloraA:{value:V3(1,1,1)},uFloraB:{value:V3(1,1,1)},uFloraK:{value:0},uTap:{value:[0,1,2].map(()=>new THREE.Vector4(0,0,0,-99))},uTapC:{value:[0,1,2].map(()=>V3())}};
export const US={...U,fogColor:{value:C(0x88aabb)},fogDensity:{value:.002}};

// ---- a touch sends a wave of light over everything near it
export const TAP=`uniform vec4 uTap[3];uniform vec3 uTapC[3];
vec3 tapGlow(vec3 w){vec3 o=vec3(0.);for(int i=0;i<3;i++){float t=uTime-uTap[i].w;if(t<0.||t>4.5)continue;float d=distance(w,uTap[i].xyz),r=t*15.,b=1.1+t*1.3;o+=uTapC[i]*(exp(-(d-r)*(d-r)/(b*b))*1.1+exp(-d*.30)*exp(-t*1.5)*.8)*exp(-t*.8);}return o;}
`;
// ---- atmosphere: thick near the water, thinner up high, tinted toward the sun
const FOGU=`uniform vec3 fogColor;uniform float fogDensity;uniform vec3 uSun,uFogSun;
float fogF(vec3 w){float d=length(w-cameraPosition);float k=fogDensity*(.6+.65*exp(-max(w.y,0.)*.028))*d;return 1.-exp(-k*k);}
vec3 fogC(vec3 dir){float s=max(dot(dir,uSun),0.);return fogColor+uFogSun*(pow(s,4.)*.45+pow(s,22.)*.55);}
`;
Object.assign(THREE.ShaderChunk,{
  fog_pars_vertex:`#ifdef USE_FOG\nvarying vec3 vFW;\n#endif`,
  fog_vertex:`#ifdef USE_FOG\nvFW=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif`,
  fog_pars_fragment:`#ifdef USE_FOG\nvarying vec3 vFW;\n${FOGU}#endif`,
  fog_fragment:`#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogC(normalize(vFW-cameraPosition)),fogF(vFW));\n#endif`});

// ---- ocean swell, identical on CPU (buoyancy) and GPU
const WV=[[.8,.6,.075,.30,.8],[-.5,.866,.13,.15,1.1],[.96,-.28,.22,.075,1.5],[-.9,-.436,.39,.036,2.05],[.3,-.954,.66,.018,2.7]];
export const waveH=(x,z,t)=>{let h=0;for(const [a,b,k,A,w] of WV)h+=A*Math.sin((a*x+b*z)*k+t*w);return h*U.uSwell.value};
const f=n=>n.toFixed(4);
export const WAVES=`uniform float uSwell;float waveH(vec2 p,float t){return uSwell*(${WV.map(([a,b,k,A,w])=>`${f(A)}*sin(dot(p,vec2(${f(a)},${f(b)}))*${f(k)}+t*${f(w)})`).join('+')});}
vec2 waveG(vec2 p,float t){vec2 g=vec2(0.);${WV.map(([a,b,k,A,w])=>`g+=vec2(${f(a)},${f(b)})*${f(k*A)}*cos(dot(p,vec2(${f(a)},${f(b)}))*${f(k)}+t*${f(w)});`).join('')}return g*uSwell;}
`;

// ---- flora, rock and wood. attribute fx = (neon glow, lantern glow, sway)
export function worldMaterial(kind,opts={}){
  const leaf=kind==='leaf',plain=kind==='plain',wood=kind==='wood'||kind==='hull';
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:leaf?.75:.92,...opts});
  m.customProgramCacheKey=()=>'w-'+kind;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uTime:U.uTime,uGlow:U.uGlow,uLan:U.uLan,uNoise:U.uNoise,uSun:U.uSun,uFogSun:U.uFogSun,uSunCol:U.uSunCol,uStone:U.uStone,uRimC:U.uRimC,uTap:U.uTap,uTapC:U.uTapC,uFloraA:U.uFloraA,uFloraB:U.uFloraB,uFloraK:U.uFloraK});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 fx;varying vec3 vFx,vLoc,vLN;varying float vPh,vTag;uniform float uTime;
#ifdef USE_INSTANCING
attribute float aLit;
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
vFx=fx;vLoc=position;vLN=normal;vTag=uv.x;
#ifdef USE_INSTANCING
vPh=instanceMatrix[3].x+instanceMatrix[3].z;vFx.y*=aLit;
#else
vPh=modelMatrix[3].x+modelMatrix[3].z;
#endif
transformed.x+=fx.z*(sin(uTime*.9+vPh+position.y*.35+position.x*.2)+.4*sin(uTime*2.1+position.z));
transformed.z+=fx.z*.8*cos(uTime*.7+vPh+position.y*.3);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vFx,vLoc,vLN;varying float vPh,vTag;uniform float uTime,uGlow,uLan;uniform sampler2D uNoise,uStone;uniform vec3 uSunCol,uRimC;${kind==='hull'?'float wetK=0.;':''}${plain||leaf?'':'uniform mat3 normalMatrix;'}
uniform vec3 uFloraA,uFloraB;uniform float uFloraK;${TAP}`)
    .replace('#include <color_fragment>',leaf||plain?'#include <color_fragment>':`#include <color_fragment>
vec3 tw=pow(abs(normalize(vLN)),vec3(3.));tw/=tw.x+tw.y+tw.z;
vec4 nx=texture2D(uNoise,vLoc.zy*.075),ny=texture2D(uNoise,vLoc.xz*.075),nz=texture2D(uNoise,vLoc.xy*.075);
vec4 fx1=texture2D(uNoise,vLoc.zy*.37),fy1=texture2D(uNoise,vLoc.xz*.37),fz1=texture2D(uNoise,vLoc.xy*.37);
float nA=nx.r*tw.x+ny.r*tw.y+nz.r*tw.z,nB=fx1.r*tw.x+fy1.r*tw.y+fz1.r*tw.z;
${wood?`float matte=step(vFx.x+vFx.y,.01);
vec3 wq=vTag<4.5?vLoc:(vTag<5.5?vLoc.zyx:vLoc.xzy); // which way the grain runs
vec2 gp=vec2(wq.z*.22,(wq.y*1.1+wq.x*.75)*1.6);float gr=texture2D(uNoise,gp).r,ln=.5+.5*sin((wq.y*1.3+wq.x)*70.+gr*26.);
float near=smoothstep(26.,5.,length(vViewPosition));diffuseColor.rgb*=mix(1.,(.70+.62*gr)*mix(1.,.80+.28*ln,near),matte);`:`float isC=step(.5,vTag)*step(vTag,1.5),isB=step(1.5,vTag)*step(vTag,2.5),isW=step(2.5,vTag),fine=smoothstep(70.,10.,length(vViewPosition)),nC=.5;vec4 mx=vec4(.5),my=vec4(.5),mz=vec4(.5);
if(isB>.5){vec3 q=vLoc*vec3(.62,.13,.62);mx=texture2D(uStone,q.zy);my=texture2D(uStone,q.xz);mz=texture2D(uStone,q.xy);nC=mx.r*tw.x+my.r*tw.y+mz.r*tw.z;diffuseColor.rgb*=1.5*(.40+1.1*smoothstep(.2,.8,nC))*(.75+.5*nA);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.24,.05),smoothstep(.5,.72,nA+.15*tw.y)*.7);}
else diffuseColor.rgb*=mix(1.,(.74+.52*nA)*(.84+.32*nB),step(vFx.y,.01)*(1.-isC*.7));`}
${kind==='hull'?`float wl=texture2D(uNoise,vec2(vLoc.z*.35,uTime*.05)).r;wetK=smoothstep(.34,.10,vLoc.y+(wl-.5)*.42)*matte;float scum=smoothstep(.09,.0,abs(vLoc.y-.05+(wl-.5)*.10));diffuseColor.rgb*=1.-wetK*.52;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.22,.15),scum*.35*matte);`:''}`)
    .replace('#include <roughnessmap_fragment>',kind==='hull'?'#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,wetK);':plain||leaf||wood?'#include <roughnessmap_fragment>':'#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.10,isC),.34,isW);')
    .replace('#include <normal_fragment_maps>',leaf?'normal=normalize(vNormal);':plain?'':`
if(vFx.y<.01){vec3 b=vec3(0.);b.zy+=((nx.gb-.5)*1.6+(fx1.gb-.5))*tw.x;b.xz+=((ny.gb-.5)*1.6+(fy1.gb-.5))*tw.y;b.xy+=((nz.gb-.5)*1.6+(fz1.gb-.5))*tw.z;${wood?'':'b*=.35*(1.-isC)*(1.-isB);b.zy+=(mx.gb-.5)*vec2(1.,.3)*tw.x*fine*1.5;b.xy+=(mz.gb-.5)*vec2(1.,.3)*tw.z*fine*1.5;'}
normal=normalize(normal-normalMatrix*b*${wood?'.28':'.95'});}`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
vec3 tC=vColor.rgb;${leaf||!plain&&!wood?`{float fk=uFloraK*${leaf?'1.':'max(isW,isC)'};if(fk>.01){vec3 fh=mix(uFloraA,uFloraB,.5+.5*sin(vPh*.37+vLoc.y*.10));float a=dot(diffuseColor.rgb,vec3(.25,.62,.13)),b=dot(tC,vec3(.25,.62,.13));diffuseColor.rgb=mix(diffuseColor.rgb,fh*a,fk);tC=mix(tC,fh*b,fk);}}`:''}
#ifdef USE_FOG
totalEmissiveRadiance+=tapGlow(vFW)*(diffuseColor.rgb*1.5+.10);
#endif
float pulse=.72+.28*sin(uTime*.8+vPh+vLoc.y*.35+vLoc.x*.12);
totalEmissiveRadiance+=tC*${plain||leaf||wood?'':'(.45+.9*nB*nA+isC*.35)*'}(vFx.x*uGlow*pulse+vFx.y*uLan*(.9+.1*sin(uTime*2.3+vPh*3.)));
${leaf?'{vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);float bk=pow(max(dot(-normalize(vViewPosition),L),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*bk*.6;}':''}${wood?'':`{vec3 V=normalize(vViewPosition);float rim=pow(1.-abs(dot(normal,V)),3.);totalEmissiveRadiance+=(diffuseColor.rgb*.8+.02)*uRimC*rim*${plain||leaf?'.35':'(.5+isC*2.2+isW*.7)'};${plain||leaf?'':'totalEmissiveRadiance+=tC*isC*(uGlow*.16+.05)*(1.-rim);'}}`}`);
    if(leaf)s.fragmentShader=s.fragmentShader.replace('varying vec3 vFx,','uniform vec3 uSunL;varying vec3 vFx,').replace('vec4(uSun,0.)','vec4(uSunL,0.)'),s.uniforms.uSunL=U.uSun;
  };
  return m;
}

// ---- sky: gradient, sun, ringed planet, stars, aurora, clouds
export function makeSky(){
  const p=V3(.27,.29,-.9).normalize();
  const u={...US,top:{value:C(0)},mid:{value:C(0)},uDisc:{value:1},uStars:{value:0},uAur:{value:0},cLit:{value:C(0)},cShade:{value:C(0)},uCloud:{value:.5},uPlanet:{value:p},uPl:{value:1},uSkyR:{value:new THREE.Matrix3()},uPr:{value:.165}};
  const m=new THREE.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,side:THREE.BackSide,fog:false,
    vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=0.;}`,
    fragmentShader:`varying vec3 vD;${FOGU}uniform vec3 top,mid,uRimC,uSunCol,cLit,cShade,uPlanet;uniform mat3 uSkyR;uniform float uDisc,uStars,uAur,uCloud,uTime,uPl,uTrip,uPr;uniform sampler2D uNoise;
float fb(vec2 p){return texture2D(uNoise,p).r*.55+texture2D(uNoise,p*2.3+.3).a*.28+texture2D(uNoise,p*5.1).r*.12+texture2D(uNoise,p*11.).a*.05;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
 vec3 c=mix(fogC(d),mid,smoothstep(0.,.26,y));c=mix(c,top,smoothstep(.12,.85,y));
 float s=max(dot(d,uSun),0.);c+=uFogSun*(pow(s,10.)*.25+pow(s,60.)*.5)*smoothstep(.0,.1,y+.05);
 // the Milky Way, tilted and turning with the real stars
 if(uStars>.01){vec3 e=d*uSkyR;float gb=dot(e,vec3(-.8676,-.1981,.4560)),gc=dot(e,vec3(-.0550,-.8734,-.4839));
  float gd=dot(e,vec3(.4942,-.4449,.7469)),side=smoothstep(.35,.65,gd*gd/max(gc*gc+gd*gd,.001));vec2 gA=vec2(gd*sign(gc),gb*1.15)+sign(gc)*.21,gB=vec2(gc*sign(gd),gb*1.15)+.5+sign(gd)*.13;
  float n1=mix(fb(gA*.62),fb(gB*.62),side),n2=mix(fb(gA*.95+.37),fb(gB*.95+.37),side),n3=mix(fb(gA*2.3+.11),fb(gB*2.3+.11),side);
  float w=.15+.07*smoothstep(-.2,1.,gc),band=exp(-gb*gb/(w*w)),core=exp(-gb*gb/(w*w*.22));
  float dust=smoothstep(.44,.66,n1*.6+n3*.4)*core;float dens=band*(.22+1.35*smoothstep(.34,.72,n2*.55+n3*.45))+core*.35;
  vec3 mw=mix(vec3(.30,.42,.80),vec3(.95,.74,.58),core*.55+.25*smoothstep(.3,1.,gc))*dens*(1.-dust*.82);
  mw+=band*vec3(.95,.22,.48)*pow(smoothstep(.50,.78,n2),2.)*.55+band*vec3(.12,.70,.78)*pow(smoothstep(.52,.80,n1),2.)*.45;
  mw+=vec3(.16,.10,.34)*smoothstep(.45,.8,n1)*.22;
  float grain=mix(texture2D(uNoise,gA*6.).a,texture2D(uNoise,gB*6.).a,side);mw*=.75+.5*grain;
  mw=max(mix(vec3(dot(mw,vec3(.3,.5,.2))),mw,1.7),0.);mw*=.55+1.1*normalize(uRimC+.12);c+=uStars*smoothstep(.0,.26,y)*mw*.34;}
 // planet with rings
 vec3 R=normalize(cross(uPlanet,vec3(0.,1.,0.))),Up=cross(R,uPlanet);vec2 q=vec2(dot(d,R),dot(d,Up))/uPr;float fr=step(0.,dot(d,uPlanet));
 float a=.42;vec2 k=vec2(q.x*cos(a)+q.y*sin(a),-q.x*sin(a)+q.y*cos(a));float r=length(q),disc=smoothstep(1.,.985,r)*fr;
 vec3 n=vec3(q,sqrt(max(1.-r*r,0.)));float li=smoothstep(-.35,.8,dot(n,normalize(vec3(-.75,.45,.42))));
 float band=fb(vec2(k.x*.05+uTime*.0004,k.y*.35));vec3 pc=mix(vec3(.10,.32,.48),vec3(.50,.70,.86),smoothstep(.3,.7,band+.1*sin(k.y*9.)));pc=mix(pc,vec3(.85,.62,.60),smoothstep(.55,.75,fb(vec2(k.x*.12,k.y*.8)+.4))*.6);
 vec3 pl=pc*li*.85+vec3(.25,.55,.75)*pow(1.-n.z,3.)*li;
 float rr=length(vec2(k.x,k.y*4.6)),ring=smoothstep(1.32,1.38,rr)*smoothstep(2.15,2.05,rr)*(.45+.55*texture2D(uNoise,vec2(rr*.55,.2)).r)*fr*(1.-disc*step(0.,k.y))*.75;
 float vis=uPl*smoothstep(.0,.16,y);
 c=mix(c,c*.35*(1.-uStars*.3)+pl*mix(.75,1.,uStars),disc*vis);c=mix(c,vec3(.70,.62,.66)*(.4+.6*li),ring*vis*.7);
 c+=vec3(.15,.4,.55)*exp(-max(r-1.,0.)*3.2)*(1.-disc)*vis*uStars*.35*fr;
 // sun
 c+=uSunCol*uDisc*(smoothstep(.9993,.9997,s)*14.+pow(s,900.)*1.2);
 // aurora
 if(uAur>.01){vec2 ap=d.xz/(y+.35);float w=fb(ap*.10+vec2(uTime*.0022,0.)),w2=texture2D(uNoise,vec2(ap.x*.9+w*1.5,uTime*.006)).r;
  float cur=pow(1.-abs(w-.5)*2.,14.)*(.35+w2)*smoothstep(.1,.35,y)*smoothstep(1.,.45,y);
  c+=uAur*cur*mix(vec3(.08,.9,.55),vec3(.5,.25,.95),smoothstep(.25,.75,y+w2*.2));}
 // clouds
 vec2 cp=d.xz/(y+.13)*.055+uTime*vec2(.0006,.0003);float f=fb(cp),f2=fb(cp+uSun.xz*.012+.003);
 float den=smoothstep(1.-uCloud,1.-uCloud+.26,f+.17)*smoothstep(.015,.16,y);float lit=clamp(.5+(f-f2)*5.,0.,1.);
 vec3 cc=mix(cShade,cLit,lit)+uFogSun*pow(s,6.)*.8;c=mix(c,cc,den*.86);
 // the far end of the trip slider: slow rivers of colour
 if(uTrip>.01){vec2 tp=d.xz/(y+.45);float a1=fb(tp*.13+uTime*.0016),a2=fb(tp*.21-uTime*.0013+a1*.8);vec3 h=.5+.5*cos(6.2832*(a2*1.7+y*.55+uTime*.008+vec3(0.,.33,.67)));float L=dot(c,vec3(.3,.6,.1));float w=pow(1.-abs(fract(a2*5.)-.5)*2.,3.);c=mix(c,h*(L*1.25+.05)+h*w*.22,uTrip*.72*smoothstep(-.05,.35,y));}
 gl_FragColor=vec4(c,1.);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(100,48,32),m);o.frustumCulled=false;o.renderOrder=-10;o.planet=p;return o;
}

// ---- interactive ripples: a small wave simulation that travels with the boat
export const SIM=128;
export function makeRipples(renderer,N=512){
  const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};
  let a=new THREE.WebGLRenderTarget(N,N,o),b=a.clone();const D=20,Rk=8;
  const drops=[...Array(D)].map(()=>new THREE.Vector4()),rocks=[...Array(Rk)].map(()=>new THREE.Vector4(1e6,1e6,0,0)),queue=[];
  const u={t:{value:null},shift:{value:new THREE.Vector2()},c:{value:new THREE.Vector2()},px:{value:1/N},hA:{value:new THREE.Vector4(0,0,1,0)},hB:{value:new THREE.Vector4(0,0,1,0)},hS:{value:0},hB2:{value:0},drops:{value:drops},rocks:{value:rocks},uTime:U.uTime,uNoise:U.uNoise};
  const m=new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 v;uniform sampler2D t,uNoise;uniform vec2 shift,c;uniform float px,uTime;uniform vec4 drops[${D}],rocks[${Rk}],hA,hB;uniform float hS,hB2;
float foot(vec2 w,vec4 h){vec2 d=w-h.xy;float z=d.x*h.w+d.y*h.z,x=d.x*h.z-d.y*h.w;float t=clamp((z+4.4)/8.6,0.,1.);float hw=.25+1.05*pow(sin(3.14159*t),.55);return smoothstep(1.35,.55,abs(x)/hw)*smoothstep(-5.0,-3.4,z)*smoothstep(4.8,3.6,z);}
void main(){vec2 q=v+shift;vec4 m=texture2D(t,q);float l=texture2D(t,q-vec2(px,0.)).r,r=texture2D(t,q+vec2(px,0.)).r,d=texture2D(t,q-vec2(0.,px)).r,u=texture2D(t,q+vec2(0.,px)).r;
 float h=2.*m.r-m.g+.2*(l+r+u+d-4.*m.r);h=mix(h,(l+r+u+d)*.25,.012)*.9935;
 float fo=mix(m.b,(texture2D(t,q+vec2(px,px)*1.5).b+texture2D(t,q-vec2(px,-px)*1.5).b)*.5,.10)*.9925;
 vec2 w=(v-.5)*${SIM.toFixed(1)}+c;
 for(int i=0;i<${D};i++){vec4 e=drops[i];if(e.w==0.)continue;float k=smoothstep(abs(e.z),0.,distance(w,e.xy));if(e.z>0.)h+=e.w*k;else fo=max(fo,e.w*k);}
 if(distance(w,hB.xy)<9.){float A=foot(w,hA),B=foot(w,hB);h+=(B-A)*hS+B*(1.-B)*4.*hB2;}
 float n=texture2D(uNoise,w*.06+uTime*.01).r;
 for(int i=0;i<${Rk};i++){vec4 e=rocks[i];float dd=distance(w,e.xy)-e.z;fo=max(fo,smoothstep(2.6,.2,abs(dd+sin(uTime*.7)*.35))*smoothstep(.42,.66,n)*.6);}
 vec2 ed=smoothstep(vec2(0.),vec2(.06),v)*smoothstep(vec2(0.),vec2(.06),1.-v);float e=ed.x*ed.y;
 gl_FragColor=vec4(clamp(h,-1.5,1.5)*e,m.r*e,min(fo,1.)*e,1.);}`});
  const sc=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;sc.add(q);
  const tx=SIM/N,center=new THREE.Vector2();
  return{center,rocks,get texture(){return a.texture},drop(x,z,r,s){queue.push([x,z,r,s])},foam(x,z,r,s){queue.push([x,z,-r,s])},hull(x,z,h,push,bob){u.hA.value.copy(u.hB.value);u.hB.value.set(x,z,Math.cos(h),Math.sin(h));if(Math.hypot(u.hA.value.x-x,u.hA.value.y-z)>4)u.hA.value.copy(u.hB.value);u.hS.value=push;u.hB2.value=bob},
    step(x,z){const nx=Math.round(x/tx)*tx,nz=Math.round(z/tx)*tx;u.shift.value.set((nx-center.x)/SIM,(nz-center.y)/SIM);center.set(nx,nz);u.c.value.copy(center);
      drops.forEach(d=>{const e=queue.shift();e?d.set(...e):d.set(0,0,1,0)});u.t.value=a.texture;const old=renderer.getRenderTarget();renderer.setRenderTarget(b);renderer.render(sc,cam);renderer.setRenderTarget(old);[a,b]=[b,a]}};
}

// ---- water: planar reflections, swell, ripples, sun glitter, bioluminescence
export function makeWater(){
  const pos=[],idx=[],S=144,R=150;pos.push(0,0,0);
  for(let i=1;i<=R;i++){const r=1.1*i*.45+1500*(i/R)**5.2;for(let j=0;j<S;j++){const a=(j+(i%2)*.5)/S*6.28318;pos.push(Math.cos(a)*r,0,Math.sin(a)*r)}}
  for(let j=0;j<S;j++)idx.push(0,1+(j+1)%S,1+j);
  for(let i=0;i<R-1;i++)for(let j=0;j<S;j++){const a=1+i*S+j,b=1+i*S+(j+1)%S,c=a+S,d=b+S;if(i%2)idx.push(a,b,c,b,d,c);else idx.push(a,b,d,a,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const u={...US,refl:{value:null},texM:{value:new THREE.Matrix4()},sim:{value:null},simC:{value:new THREE.Vector2()},deep:{value:C(0)},shal:{value:C(0)},foamC:{value:C(0)},uGlit:{value:1},uBio:{value:0},uRain:{value:0},uHull:{value:new THREE.Vector4()},uHullY:{value:V3()},uSpd:{value:0},uHt:{value:null},uHtC:{value:new THREE.Vector3(0,0,1)},shoreC:{value:C(0x7ff0e0)},uFx:{value:1},uPool:{value:new THREE.Vector4(1e6,1e6,1,0)},wakeC:{value:new THREE.Vector4(1,1,1,0)}};
  const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,
   vertexShader:`varying vec3 vW;varying float vH;uniform float uTime;uniform sampler2D sim;uniform vec2 simC;uniform vec4 uPool;${WAVES}
void main(){vec4 w=modelMatrix*vec4(position,1.);float d=length(position.xz);vH=waveH(w.xz,uTime);w.y=vH*exp(-d*.0035);if(d<60.){float r=clamp(texture2D(sim,(w.xz-simC)/${SIM.toFixed(1)}+.5).r,-.8,.8);w.y+=r*smoothstep(60.,35.,d);vH+=r*.8;}{float q=distance(w.xz,uPool.xy)/uPool.z;w.y-=uPool.w*pow(1.-min(q,1.),1.7);}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 vW;varying float vH;${FOGU}${WAVES}uniform sampler2D refl,sim,uNoise;uniform mat4 texM;uniform vec2 simC;uniform vec3 deep,shal,foamC,uSunCol,uBoat;uniform vec4 uHull;uniform vec3 uHullY;uniform float uTime,uGlit,uBio,uLan,uRain,uSpd,uGlow,uFx;uniform sampler2D uHt;uniform vec3 uHtC,shoreC;uniform vec4 uPool,wakeC;${TAP}
void main(){vec2 p=vW.xz;
 // where the hull sits: no water inside the boat, and a soft lapping edge around it
 vec2 hd=p-uHull.xy;float hz=hd.x*uHull.w+hd.y*uHull.z,hx=hd.x*uHull.z-hd.y*uHull.w,ht=clamp((hz+4.7)/9.,0.,1.);
 float yl=vW.y-uHullY.x+hz*uHullY.y-hx*uHullY.z,sh=.62+7.5*pow(max(.32-ht,0.),1.7)+6.*pow(max(ht-.74,0.),1.6),ke=-.48+14.*pow(max(.2-ht,0.),1.6)+14.*pow(max(ht-.85,0.),1.6);
 float hc=pow(clamp((sh-yl)/max(sh-ke,.05),0.,1.),1.333),hw=1.3*pow(max(sin(3.14159*ht),0.),.55)*sqrt(max(1.-hc*hc,0.))*(1.-.12*hc)+.035;
 float inX=abs(hx)-hw;if(inX<-.02&&yl>ke+.02&&hz>-4.6&&hz<4.2)discard;
 float edge=max(inX,max(-4.3-hz,hz-4.2)),hullN=exp(-max(edge,0.)*2.6);vec3 vv=cameraPosition-vW;float D=length(vv);vec3 V=vv/D;float near=exp(-D*.011);
 vec2 g=waveG(p,uTime)*exp(-D*.004);
 vec4 a=texture2D(uNoise,p*.021+uTime*vec2(.0060,.0042)),b=texture2D(uNoise,p*.057-uTime*vec2(.0090,-.0070)),c=texture2D(uNoise,p*.16+uTime*vec2(-.012,.018));
 vec4 e2=texture2D(uNoise,p*.41+uTime*vec2(.031,-.024)),e3=texture2D(uNoise,p*.93-uTime*vec2(.045,.038));float close=exp(-D*.045);
 vec2 dn=(e2.gb-.5)*.24*close+(e3.gb-.5)*.15*close*close+(a.gb-.5)*.42+(b.gb-.5)*.40*(.35+.65*near)+(c.gb-.5)*.30*near;g+=dn*(.75+.5*uRain);
 vec2 su=(p-simC)/${SIM.toFixed(1)}+.5;float fo=0.;
 if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.){float e=1./512.;float l=texture2D(sim,su-vec2(e,0.)).r,r=texture2D(sim,su+vec2(e,0.)).r,q=texture2D(sim,su-vec2(0.,e)).r,t=texture2D(sim,su+vec2(0.,e)).r;vec2 sg=vec2(r-l,t-q)*2.0;g+=sg/(1.+length(sg)*3.)*mix(1.,.75,smoothstep(6.,16.,uSpd));fo=texture2D(sim,su).b;}
 // a whirlpool: spiral arms of foam sliding down into the middle
 float pq=distance(p,uPool.xy)/uPool.z,pf=0.;if(pq<1.05&&uPool.w>.01){vec2 pd=p-uPool.xy;float pa=atan(pd.y,pd.x),k=1.-pq;g-=normalize(pd+.001)*.42*pow(max(k,0.),.7)*uPool.w*.4;float sp=sin(pa*4.+log(pq+.04)*7.+uTime*3.4+b.r*3.);pf=smoothstep(.25,1.,sp)*smoothstep(0.,.35,k)+smoothstep(.22,.0,pq);pf*=smoothstep(.30,.66,b.a*.5+e2.r*.5+pf*.12);fo=max(fo,pf*(.45+.5*c.r)*uPool.w*.16);}
 g+=vec2(uHull.z,-uHull.w)*sign(hx)*sin(edge*9.-uTime*3.2)*hullN*.10*(1.-smoothstep(2.,9.,uSpd));
 vec3 N=normalize(vec3(-g.x,1.,-g.y));
 float nv=max(dot(N,V),0.),fr=.02+.98*pow(1.-nv,5.);
 vec4 rc=texM*vec4(p.x,0.,p.y,1.);vec2 ru=rc.xy/rc.w;vec3 fw=normalize(vec3(-V.x,0.,-V.z)),rt=vec3(-fw.z,0.,fw.x);
 vec2 off=vec2(dot(N,rt)*.075,dot(N,fw)*.16)*(.35+.65*exp(-D*.006));
 vec3 rf=(texture2D(refl,clamp(ru+off,.002,.998)).rgb*2.+texture2D(refl,clamp(ru+off*1.5+vec2(0.,.006),.002,.998)).rgb+texture2D(refl,clamp(ru+off*.6-vec2(0.,.006),.002,.998)).rgb)*.25;
 float cr=smoothstep(-.35,.55,vH);vec3 body=mix(deep,shal,cr*.45+pow(nv,1.5)*.35+(a.r-.5)*.35);
 float bk=pow(max(dot(-V,normalize(uSun*vec3(1.,.15,1.))),0.),3.);body+=shal*bk*cr*.5;
 body*=1.-.55*exp(-max(edge,0.)*3.5);
 vec3 col=mix(body,rf,clamp(fr*1.08+.03,0.,1.));
 vec3 Rr=reflect(-V,normalize(vec3(-g.x*1.25,1.,-g.y*1.25)));float sp=max(dot(Rr,uSun),0.);col+=uSunCol*uGlit*(pow(sp,420.)*5.+pow(sp,60.)*.12);
 float bd=distance(p,uBoat.xy);col+=vec3(1.,.48,.16)*uLan*.035*(.2+uBio)*exp(-bd*bd*.018)*(.4+2.*max(0.,g.x+g.y+.35));
 {float lap=.10+.08*sin(uTime*1.3+hz*1.7)+.05*sin(uTime*2.1-hz*3.1)*.5-.05+min(uSpd,20.)*.012;float ln=smoothstep(lap+.12,lap-.04,edge)*smoothstep(.44,.66,e3.r*.55+e2.a*.55);fo=max(fo,ln*.55);}
 float tex=smoothstep(.36,.68,c.r*.36+b.a*.34+e2.a*.30);float lace=smoothstep(.30,.62,e2.r*.5+e3.a*.5);float fm=clamp(fo*(.25+1.0*tex)*mix(1.,.35+.95*lace,close),0.,1.);
 vec3 wk=wakeC.a>1.5?.5+.5*cos(6.2832*(D*.035-uTime*.16+vec3(0.,.33,.67))):wakeC.rgb;float wa=min(wakeC.a,1.)*smoothstep(70.,40.,D);col=mix(col,mix(foamC,wk*(.35+.65*min(uGlow,1.)),wa*.8),fm*.62*(1.-uBio*.75*(1.-wa)));col+=wk*wa*(fo*fo*.8+fo*.12)*(.10+uGlow*.34)*(.4+tex);
 float spk=smoothstep(.67,.80,texture2D(uNoise,p*.13).a)*smoothstep(.55,.8,texture2D(uNoise,p*.019+uTime*.004).r);
 // shallows: how deep it is here, light nets on the bottom, and foam that breathes in and out along the real shoreline
 vec2 hu=(p-uHtC.xy)/uHtC.z+.5;float inH=smoothstep(.5,.44,max(abs(hu.x-.5),abs(hu.y-.5)));
 if(inH>.001){vec2 hq=vec2(hu.x,1.-hu.y);float bed=texture2D(uHt,hq+dn*.0016).r-10.,dp=max(vH-bed,0.),sh=exp(-dp*.62)*inH;
  float k1=texture2D(uNoise,p*.11+N.xz*.10+uTime*vec2(.016,.010)).r,k2=texture2D(uNoise,p*.13-uTime*vec2(.012,.017)).a,net=pow(max(1.-abs(k1-k2)*2.6,0.),7.);
  vec3 bot=shoreC*(.55+.45*a.r)+(uSunCol*.55+shoreC*.35)*net*exp(-dp*.35);col=mix(col,mix(bot,rf,fr*.8),sh*.80*(1.-fr*.55));
  float wv=sin(dp*3.4-uTime*1.15+a.r*7.)*.5+.5,sf=smoothstep(.55,.0,dp+(e2.r-.5)*.8)*.75+smoothstep(.78,1.,wv)*exp(-dp*1.25)*.55;sf*=inH*smoothstep(.30,.85,lace*.55+tex*.45);
  col=mix(col,foamC,clamp(sf,0.,1.)*.72*(1.-uBio*.55));col+=uBio*vec3(.05,.75,.85)*(sf*.30+sh*net*.10);}
 col+=uBio*vec3(.05,.75,.85)*(fo*fo*1.1*(.4+tex)+fo*.16+spk*.35*near);
 col+=mix(vec3(.1,.85,.9),vec3(.6,.35,1.),pq)*pf*uGlow*.35;
 col+=tapGlow(vW)*(.35+.65*tex);
 col=mix(col,fogC(-V),fogF(vW));gl_FragColor=vec4(col,1.);}`});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o;
}

// ---- mirrored camera for the reflection pass
export function makeMirror(w,h){
  const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType}),v=new THREE.PerspectiveCamera(),tm=new THREE.Matrix4(),pl=new THREE.Plane(),cp=new THREE.Vector4(),q=new THREE.Vector4(),n=V3(),t=V3(),r=new THREE.Matrix4();
  return{rt,tm,cam:v,render(ren,scene,cam,h=0){ // h: height of the mirror
    v.position.set(cam.position.x,2*h-cam.position.y,cam.position.z);r.extractRotation(cam.matrixWorld);
    t.set(0,0,-1).applyMatrix4(r).add(cam.position);t.y=2*h-t.y;v.up.set(0,1,0).applyMatrix4(r);v.up.y*=-1;v.up.negate();v.lookAt(t);v.updateMatrixWorld();v.projectionMatrix.copy(cam.projectionMatrix);v.far=cam.far;
    tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(n.set(0,1,0),t.set(0,h-(h?0:.12),0)).applyMatrix4(v.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);
    const P=v.projectionMatrix.elements;q.set((Math.sign(cp.x)+P[8])/P[0],(Math.sign(cp.y)+P[9])/P[5],-1,(1+P[10])/P[14]);cp.multiplyScalar(2/cp.dot(q));P[2]=cp.x;P[6]=cp.y;P[10]=cp.z+1;P[14]=cp.w;
    const old=ren.getRenderTarget(),au=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;ren.setRenderTarget(rt);ren.clear();ren.render(scene,v);ren.setRenderTarget(old);ren.shadowMap.autoUpdate=au}};
}

// ---- additive, translucent things
const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
export function spiritMaterial(col,col2,flap){return new THREE.ShaderMaterial({...ADD,side:THREE.DoubleSide,uniforms:{...US,c1:{value:C(col)},c2:{value:C(col2)},ph:{value:0}},
  vertexShader:`varying vec3 vW,vN;varying float vK;uniform float uTime,ph;void main(){vec3 p=position;vK=uv.x;
${flap?'float ax=abs(p.x);p.y+=sin(uTime*1.5+ph-ax*.55)*ax*ax*.055;p.x*=1.-.04*sin(uTime*1.5+ph)*ax*.3;':'float k=max(-p.y,0.);float s=sin(uTime*1.3+ph);p.xz*=1.+.11*s*smoothstep(-1.5,1.,p.y);p.x+=sin(uTime*1.1+k*.7+ph)*k*.09;p.z+=cos(uTime*.9+k*.6+ph)*k*.08;'}
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vW,vN;varying float vK;uniform vec3 c1,c2;uniform float uGlow,uTime;${FOGU}void main(){vec3 V=normalize(cameraPosition-vW);float r=pow(1.-abs(dot(V,normalize(vN))),1.6);
vec3 c=mix(c1,c2,vK)*(.10+r*.75+vK*.55)*(.24+uGlow*.52);gl_FragColor=vec4(c*(1.-fogF(vW)),1.);}`})}
export function fallMaterial(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:US,
  vertexShader:`varying vec2 v;varying vec3 vW;varying float len;void main(){v=uv;len=length(modelMatrix[1].xyz);vec3 p=position;float k=-p.y;p.x*=1.+k*.9;p.z+=sqrt(k*len)*.32;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 v;varying vec3 vW;varying float len;${FOGU}uniform sampler2D uNoise;uniform float uTime,uGlow;uniform vec3 uSunCol;void main(){float y=v.y*len;float s=sqrt(y+1.);
float n=texture2D(uNoise,vec2(v.x*.35,s*.33-uTime*.42)).r*.6+texture2D(uNoise,vec2(v.x*.9+.3,s*.7-uTime*.75)).a*.5;float e=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x);
float a=e*smoothstep(.32,.72,n)*(1.-v.y*.45);vec3 c=fogColor*.75+uSunCol*.10+vec3(.1,.55,.7)*uGlow*.14;gl_FragColor=vec4(mix(c,fogC(normalize(vW-cameraPosition)),fogF(vW)),a*.85*(1.-fogF(vW)));}`})}
export function mistMaterial(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...US,uMist:{value:.4}},
  vertexShader:`varying vec2 v;varying vec3 vW;varying float ph;void main(){v=uv;vec3 o=instanceMatrix[3].xyz;ph=o.x*.01+o.z*.013;float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz);vec3 f=normalize(vec3(cameraPosition.x-o.x,0.,cameraPosition.z-o.z));vec3 r=vec3(f.z,0.,-f.x);vec3 w=o+r*position.x*sx+vec3(0.,position.y*sy,0.);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 vW;varying float ph;${FOGU}uniform sampler2D uNoise;uniform float uTime,uMist;void main(){vec2 q=v-.5;float n=texture2D(uNoise,v*vec2(.6,.25)+vec2(ph+uTime*.004,ph)).r;float a=smoothstep(.5,.05,length(q))*smoothstep(.25,.75,n)*uMist*smoothstep(14.,70.,distance(vW,cameraPosition));vec3 dir=normalize(vW-cameraPosition);gl_FragColor=vec4(fogC(dir)*1.08,a*(1.-fogF(vW)*.7));}`})}

export function makeMotes(n=700){ // drifting seeds and fireflies, wrapped around the camera forever
  const p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){p.set([Math.random()*130,Math.random()*30,Math.random()*130],i*3);s[i]=Math.random()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(s,1));
  const o=new THREE.Points(g,new THREE.ShaderMaterial({...ADD,uniforms:{...US,uPx:{value:1}},vertexShader:`attribute float s;varying float vA,vS;uniform float uTime,uPx;void main(){vec3 q=position+vec3(sin(uTime*.23+s*40.)*3.+uTime*.35,sin(uTime*.4+s*60.)*1.4,cos(uTime*.19+s*50.)*3.);
vec3 b=vec3(130.,30.,130.);vec3 c=vec3(cameraPosition.x,14.5,cameraPosition.z);q=mod(q-c+b*.5,b)-b*.5+c;vec4 m=viewMatrix*vec4(q,1.);float d=-m.z;vS=s;vA=smoothstep(64.,30.,length(q.xz-cameraPosition.xz))*smoothstep(2.,8.,d)*(.35+.65*pow(.5+.5*sin(uTime*(1.+s)+s*90.),3.));
gl_PointSize=min(uPx*(26.+s*44.)/max(d,1.),26.*uPx);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float vA,vS;uniform float uGlow;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*7.)+.25*exp(-r*r*2.5);a*=smoothstep(1.,.7,r);vec3 c=vS<.45?vec3(1.,.78,.35):vS<.8?vec3(.35,1.,.85):vec3(1.,.5,.9);gl_FragColor=vec4(c*a*vA*(.18+uGlow*.62),1.);}`}));
  o.frustumCulled=false;return o}
export function makePetals(n=520){ // fallen petals riding the swell
  const p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){p.set([Math.random()*110,0,Math.random()*110],i*3);s[i]=Math.random()}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(s,1));
  const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...US,uPx:{value:1},uAmb:{value:C(0xffffff)}},vertexShader:`attribute float s;varying float a,vS,vR;uniform float uTime,uPx;${WAVES}void main(){vec2 b=vec2(110.),c=cameraPosition.xz,q=position.xz+vec2(uTime*.12+sin(uTime*.3+s*30.)*.5,cos(uTime*.25+s*50.)*.5);q=mod(q-c+b*.5,b)-b*.5+c;vec4 m=viewMatrix*vec4(q.x,waveH(q,uTime)+.05,q.y,1.);float d=-m.z;a=smoothstep(52.,34.,length(q-c))*smoothstep(1.5,4.,d);vS=s;vR=s*60.+sin(uTime*.4+s*20.);gl_PointSize=uPx*(110.+s*110.)/max(d,1.);gl_Position=projectionMatrix*m;}`,
   fragmentShader:`varying float a,vS,vR;uniform vec3 uAmb;uniform float uGlow;void main(){vec2 q=gl_PointCoord*2.-1.;q.y*=2.6;float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q;float l=length(q*vec2(1.,1.7+.6*q.x));if(l>.82||a<.02)discard;vec3 k=vS<.4?vec3(1.,.55,.70):vS<.7?vec3(1.,.82,.86):vS<.88?vec3(1.,.72,.35):vec3(.45,.95,.85);gl_FragColor=vec4(k*(uAmb*(.75+.35*l)+uGlow*.13),a*.92);}`}));o.frustumCulled=false;o.renderOrder=2;return o}
export function makeSparks(n=600){ // bursts when a lantern wakes
  const g=new THREE.BufferGeometry(),A=(k)=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};g.setAttribute('position',A(3));g.setAttribute('vel',A(3));g.setAttribute('t0',A(1));g.setAttribute('cc',A(3));g.attributes.t0.array.fill(-99);
  const o=new THREE.Points(g,new THREE.ShaderMaterial({...ADD,uniforms:{...US,uPx:{value:1}},vertexShader:`attribute vec3 vel,cc;varying vec3 vC;attribute float t0;varying float a;uniform float uTime,uPx;void main(){vC=cc;float t=uTime-t0;a=t<0.||t>4.5?0.:(1.-t/4.5)*(.6+.4*sin(t*9.+vel.x*20.));vec3 p=position+vel*(1.-exp(-t*1.1))+vec3(sin(t*2.+vel.z*5.)*.4,t*.55,0.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=uPx*46./max(-m.z,1.);gl_Position=a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}`,
   fragmentShader:`varying float a;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-r*r*6.)*2.)*a*smoothstep(1.,.7,r),1.);}`}));
  o.frustumCulled=false;let i=0;o.burst=(x,y,z,k=36,sp=4,c=[1,.66,.28])=>{for(let j=0;j<k;j++){const a=Math.random()*6.28,u=Math.random();g.attributes.position.setXYZ(i,x,y,z);g.attributes.vel.setXYZ(i,Math.cos(a)*sp*u,1+Math.random()*sp*.8,Math.sin(a)*sp*u);g.attributes.t0.setX(i,U.uTime.value);g.attributes.cc.setXYZ(i,...c);i=(i+1)%n}for(const k in g.attributes)g.attributes[k].needsUpdate=true};return o}
export function makeRain(n=2600){
  const p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const a=[Math.random()*60,Math.random()*30,Math.random()*60];p.set(a,i*6);p.set(a,i*6+3);e[i*2+1]=1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  const o=new THREE.LineSegments(g,new THREE.ShaderMaterial({...ADD,uniforms:{...US,uRain:{value:0}},vertexShader:`attribute float e;varying float a;uniform float uTime,uRain;void main(){vec3 b=vec3(60.,30.,60.),q=position;q.y-=uTime*21.;q.x+=uTime*1.5;vec3 c=cameraPosition+vec3(0.,6.,0.);q=mod(q-c+b*.5,b)-b*.5+c;q.y-=e*.75;q.x+=e*.05;a=uRain*(1.-e*.8)*step(0.,q.y);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
   fragmentShader:`varying float a;uniform vec3 fogColor;void main(){gl_FragColor=vec4((fogColor*.5+.05)*a*.42,1.);}`}));o.frustumCulled=false;return o}

export function makeSpray(n=1400){ // droplets thrown up by the bow
  const g=new THREE.BufferGeometry(),A=k=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};g.setAttribute('position',A(3));g.setAttribute('vel',A(3));g.setAttribute('t0',A(2));g.attributes.t0.array.fill(-99);
  const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...US,uPx:{value:1},uC:{value:C(0xffffff)}},vertexShader:`attribute vec3 vel;attribute vec2 t0;varying float a;uniform float uTime,uPx;void main(){float t=uTime-t0.x,L=1.15;vec3 p=position+vel*t-vec3(0.,4.6*t*t,0.);a=(t<0.||t>L||p.y<-.1)?0.:(1.-t/L);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=uPx*t0.y*(26.+90.*t)/max(-m.z,1.);gl_Position=a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}`,
   fragmentShader:`varying float a;uniform vec3 uC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC,exp(-r*r*3.5)*a*.42*smoothstep(1.,.6,r));}`}));o.frustumCulled=false;o.renderOrder=6;let i=0,dirty=false;
  o.emit=(x,y,z,vx,vy,vz,s)=>{g.attributes.position.setXYZ(i,x,y,z);g.attributes.vel.setXYZ(i,vx,vy,vz);g.attributes.t0.setXY(i,U.uTime.value,s);i=(i+1)%n;dirty=true};o.flush=()=>{if(dirty)for(const k in g.attributes)g.attributes[k].needsUpdate=true;dirty=false};return o}

// ---- the sea bed near the boat, seen from straight above, so the water knows where the shore is
export function makeBed(N=768,W=420){
  const rt=new THREE.WebGLRenderTarget(N,N,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}),cam=new THREE.OrthographicCamera(-W/2,W/2,W/2,-W/2,.1,40),m=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y+10.,0.,0.,1.);}'}),c=new THREE.Color(),at=new THREE.Vector3(1e9,0,W);let ver=-1;
  cam.layers.set(1);cam.up.set(0,0,-1);
  return{rt,at,update(ren,scene,x,z,version){if(version===ver&&Math.hypot(x-at.x,z-at.y)<40)return;ver=version;const t=W/N;at.x=Math.round(x/t)*t;at.y=Math.round(z/t)*t;cam.position.set(at.x,1.7,at.y);cam.lookAt(at.x,-10,at.y);cam.updateMatrixWorld();
    const old=ren.getRenderTarget(),a=ren.getClearAlpha(),bg=scene.background,au=ren.shadowMap.autoUpdate,nu=ren.shadowMap.needsUpdate;ren.getClearColor(c);ren.shadowMap.autoUpdate=ren.shadowMap.needsUpdate=false;scene.overrideMaterial=m;ren.setRenderTarget(rt);ren.setClearColor(0x000000,0);ren.clear();ren.render(scene,cam);scene.overrideMaterial=null;ren.setRenderTarget(old);ren.setClearColor(c,a);ren.shadowMap.autoUpdate=au;ren.shadowMap.needsUpdate=nu}}}
