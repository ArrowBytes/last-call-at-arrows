// Arrow's Bar, the stairs under it, the hidden canal, the painted tunnel, and the rock gate where it meets the sea.
// Everything sits in the ocean's own space: the tunnel mouth opens at the start of the world, looking down -z.
import * as THREE from 'three';
import {Build,M,tube,col,lerpC,noise,rng,lampBody,hangLamp,crown,strand,crystal,mushroom,fern,PAL} from './flora.js';
import {Stone,stack,arch,relief,STONE} from './rock.js';
import {U,US,worldMaterial} from './shaders.js';
const {sin,cos,PI,min,max,abs,sqrt,floor,hypot}=Math,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>min(b,max(a,v)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},dim=(c,k)=>c.map(v=>v*k);
export const FLOOR=9,DOCK=.55,MOUTH=72,CANAL=296; // heights, and where the tunnel ends and begins
export const pathX=z=>{const t=clamp((CANAL-z)/(CANAL-MOUTH),0,1);return 1.2*(1-ss(0,.12,t))+11*sin(t*TAU)*ss(0,.16,t)*ss(1,.84,t)};
export const pathH=z=>Math.atan2(-(pathX(z-.5)-pathX(z+.5)),1); // heading that follows the canal
const NEON={pink:col(0xff3fae),teal:col(0x2ff5e6),gold:col(0xffb03a),violet:col(0x9a5cff),blue:col(0x3f8cff),green:col(0x7dff6a)};
const WOOD=[0x6a3d24,0x54301c,0x7a4a2c,0x603622].map(col),BRASS=col(0xd9a441),DARK=col(0x17111a),box=new THREE.BoxGeometry(1,1,1);

// ---- neon lettering, drawn as bent glass tubes
const ring=(x,y,rx,ry,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const w=(a+(b-a)*i/n)*PI/180;return[x+cos(w)*rx,y+sin(w)*ry]});
const LET={H:[.66,[[0,0],[0,1]],[[.66,0],[.66,1]],[[0,.5],[.66,.5]]],E:[.56,[[.56,1],[0,1],[0,0],[.56,0]],[[0,.52],[.46,.52]]],L:[.54,[[0,1],[0,0],[.54,0]]],A:[.72,[[0,0],[.36,1],[.72,0]],[[.14,.36],[.58,.36]]],R:[.68,[[0,0],[0,1],...ring(.34,.75,.32,.25,90,-90),[0,.5]],[[.3,.5],[.68,0]]],O:[.82,ring(.41,.5,.41,.5,0,360,28)],W:[1.0,[[0,1],[.23,0],[.5,.78],[.77,0],[1,1]]],'’':[.12,[[.08,1.04],[.02,.80]]],S:[.62,[...ring(.31,.75,.29,.25,25,270),...ring(.31,.25,.29,.25,90,-155)]],B:[.66,[[0,0],[0,1],...ring(.32,.76,.28,.24,90,-90),[0,.52]],[[.3,.52],...ring(.34,.26,.31,.26,90,-90),[0,0]]],' ':[.42]};
export function neonText(B,text,x,y,z,h,c,glow=1.5,flip=1){const gap=.22;let w=-gap;for(const k of text)w+=LET[k][0]+gap;let u=-w/2;for(const k of text){const [lw,...st]=LET[k];for(const s of st){const p=[];for(let i=0;i<s.length-1;i++)for(let j=0;j<3;j++)p.push([mix(s[i][0],s[i+1][0],j/3),mix(s[i][1],s[i+1][1],j/3)]);p.push(s.at(-1));
    const q=p.map(([a,b])=>[x+(u+a)*h*flip,y+b*h,z]);tube(B,q,.040*h,.040*h,c,[glow,0,0],8);tube(B,q,.015*h,.015*h,[1,1,1],[glow*1.4,0,0],5)}u+=lw+gap}return w*h}
function neonArrow(B,x,y,z,l,dir,c){const s=dir;for(const q of[[[x-s*l/2,y,z],[x+s*l/2,y,z]],[[x+s*l*.22,y+l*.20,z],[x+s*l/2,y,z],[x+s*l*.22,y-l*.20,z]]])tube(B,q.length===3?[q[0],q[1],q[2]]:q,.022,.022,c,[1.6,0,0],8)}

// ---- shaders that only live down here
const rainWindow=()=>new THREE.ShaderMaterial({uniforms:{uTime:U.uTime},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float uTime;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}vec3 pal(float t){return .5+.5*cos(6.283*(t+vec3(.0,.33,.62)));}
vec3 city(vec2 p){vec3 c=mix(vec3(.03,.015,.07),vec3(.10,.03,.14),p.y);for(int l=0;l<3;l++){float s=3.+float(l)*2.2;vec2 q=p*vec2(s,s*1.5)+float(l)*7.3,i=floor(q),f=fract(q)-.5;f+=(vec2(h(i),h(i+9.))-.5)*.4;float r=.20+.16*h(i+3.),d=length(f),on=step(.42,h(i+5.))*smoothstep(1.,.35,p.y);c+=pal(h(i+1.))*on*smoothstep(r,r-.05,d)*(.35+.35*smoothstep(r-.12,r-.02,d))*(.8+.2*sin(uTime*.6+h(i)*40.));}return c;}
vec3 drops(vec2 p,float s){vec2 q=p*vec2(s*1.6,s*.55);float col=floor(q.x);q.y+=uTime*(.10+.16*h(vec2(col,1.)))+h(vec2(col,4.))*9.;vec2 i=vec2(col,floor(q.y)),f=vec2(fract(q.x),fract(q.y));float x=.5+(h(i)-.5)*.5+sin(f.y*12.+h(i)*6.)*.05,y=.25+.1*h(i+2.);vec2 d=(f-vec2(x,y))*vec2(1.,2.6);float m=smoothstep(.16,.04,length(d));float tr=smoothstep(.07,.0,abs(f.x-x))*smoothstep(y,y+.06,f.y)*smoothstep(1.,.4,f.y)*.5;return vec3(d*m*3.+vec2((f.x-x)*tr*5.,0.),max(m,tr));}
void main(){vec3 a=drops(v,5.),b=drops(v+.37,9.),c=drops(v+.71,17.);vec2 o=a.xy+b.xy*.6+c.xy*.4;vec3 k=city(v+o*.22);k+=vec3(.5,.6,.8)*(a.z+b.z*.5)*.06;k*=.75+.25*smoothstep(0.,.1,min(min(v.x,1.-v.x),min(v.y,1.-v.y)));gl_FragColor=vec4(k*1.25,1.);}`});
export const swirlMaterial=(c1=0x2ff5e6,c2=0xff3fae)=>new THREE.ShaderMaterial({uniforms:{...US,c1:{value:new THREE.Color(c1)},c2:{value:new THREE.Color(c2)},k:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 v;varying vec3 vW;void main(){v=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec2 v;varying vec3 vW;uniform vec3 fogColor;uniform float fogDensity,uTime,uGlow,k;uniform vec3 c1,c2;uniform sampler2D uNoise;void main(){float r=length(v),a=atan(v.y,v.x);float n=texture2D(uNoise,vec2(a/6.2832*2.+r*.55-uTime*.05,r*.45-uTime*.09)).r,m=texture2D(uNoise,vec2(a/6.2832*3.-r*.8+uTime*.04,r*.3+uTime*.05)).a;
 float arms=.5+.5*sin(a*3.+r*9.-uTime*1.6+n*5.);vec3 c=mix(c1,c2,smoothstep(.25,.75,m+arms*.25-.1))*(.25+arms*.55+pow(n,3.)*1.6);c+=vec3(1.)*exp(-r*r*14.)*.40+c1*smoothstep(.72,1.,r)*.8;float d=length(vW-cameraPosition)*fogDensity;c=mix(vec3(dot(c,vec3(.33))),c,1.25);gl_FragColor=vec4(max(c,0.)*min(.55+uGlow*.22,.95)*k,smoothstep(1.,.93,r)*(.80+.2*arms)*exp(-d*d)*k);}`});
const muralMaterial=()=>new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uNoise:U.uNoise,k:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float uTime,k;uniform sampler2D uNoise; // v.x in metres along the wall, v.y in metres up it
float h(float n){return fract(sin(n*91.7)*4731.3);}float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float ell(vec2 p,vec2 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/max(k1,.001);}
float whale(vec2 p,float t){p.y+=sin(p.x*1.1+t)*.10;float b=ell(p,vec2(1.55,.55));vec2 q=p+vec2(1.75,-.12-sin(t)*.10);float tail=min(seg(q,vec2(.3,0.),vec2(-.35,.42)),seg(q,vec2(.3,0.),vec2(-.35,-.32)))-.09;return min(b,tail);}
float fish(vec2 p,float t){p.y+=sin(p.x*4.+t*3.)*.04;return min(ell(p,vec2(.34,.13)),min(seg(p,vec2(-.32,0.),vec2(-.52,.14)),seg(p,vec2(-.32,0.),vec2(-.52,-.14)))-.02);}
float bird(vec2 p,float t){float f=sin(t*2.2)*.22;return min(seg(p,vec2(0.),vec2(.55,.22+f)),seg(p,vec2(0.),vec2(-.55,.22+f)))-.03;}
float boat(vec2 p,float t){p.y+=sin(t)*.06;float hull=max(ell(p-vec2(0.,.35),vec2(.95,.62)),p.y);float mast=seg(p,vec2(.1,0.),vec2(.1,.9))-.02,sail=max(max(-(p.x-.18),p.y-.95+(p.x-.1)*1.1),.12-p.y);return min(hull,min(mast,sail));}
void main(){float t=uTime;vec3 c=vec3(0.);
 for(int L=0;L<3;L++){float l=float(L),W=13.-l*2.,sp=(L==1?-1.:1.)*(1.1+l*.5),x=v.x+t*sp+l*31.,i=floor(x/W);vec2 p=vec2(x-(i+.5)*W,v.y-(1.5+l*.85+h(i+l*7.)*.8));if(sp<0.)p.x=-p.x;p.x*=-.46;float ty=h(i*3.1+l),d;
  if(L==0)d=ty<.55?whale(p,t*.9+i):boat(p*1.05,t+i);else if(L==1){d=9.;for(int j=0;j<4;j++){float q=float(j);d=min(d,fish(p-vec2(q*.7-1.1,sin(q*2.1+i)*.34),t+q+i));}}else d=ty<.6?bird(p,t+i*2.):abs(length(p)-.42+.05*sin(atan(p.y,p.x)*10.+t))-.02;
  vec3 a=.5+.5*cos(6.283*(h(i+l*3.)+t*.012+vec3(.55,.80,.15)));float line=exp(-abs(d)*44.)*1.5+exp(-abs(d)*14.)*.16;c+=a*(line+smoothstep(.0,-.05,d)*(.05+.16*smoothstep(.45,.7,texture2D(uNoise,p*.35+i*.3+t*.02).r)));}
 for(int j=0;j<3;j++){float q=float(j),y=.55+q*.28+sin(v.x*(.9-q*.18)+t*(.8+q*.3)+q)*.16;c+=vec3(.05,.55,.75)*exp(-abs(v.y-y)*46.)*.7;}
 vec2 g=v*3.2,gi=floor(g);float s=fract(sin(dot(gi,vec2(12.9,78.2)))*43758.);c+=vec3(1.,.8,.45)*step(.86,s)*smoothstep(.13,.0,length(fract(g)-.5))*(.4+.6*sin(t*1.3+s*60.));
 float worn=smoothstep(.20,.55,texture2D(uNoise,v*vec2(.09,.13)).r+.12);gl_FragColor=vec4(c*k*worn*smoothstep(.0,.5,v.y)*smoothstep(4.9,4.1,v.y),1.);}`});
const hoopMaterial=()=>new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,k:{value:1}},vertexShader:'attribute float aI;varying float I;varying vec3 vN,vV;void main(){I=aI;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:`varying float I;varying vec3 vN,vV;uniform float uTime,k;void main(){float w=.5+.5*sin(uTime*1.5-I*.75);vec3 c=.5+.5*cos(6.283*(I*.085-uTime*.03+vec3(.92,.45,.62)));float f=max(dot(normalize(vN),normalize(vV)),0.);gl_FragColor=vec4((c*(.8+w*1.5)+vec3(1.)*pow(f,4.)*(.3+.6*w))*k,1.);}`});

// ---- the floor: dark boards, wet from everyone's boots, with a true reflection
function floorMaterial(){return new THREE.ShaderMaterial({uniforms:{...US,refl:{value:null},texM:{value:new THREE.Matrix4()},l0:{value:new THREE.Color(1,.6,.3)}},vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 vW;uniform sampler2D refl,uNoise;uniform mat4 texM;uniform vec3 l0;void main(){vec2 p=vW.xz;float b=floor(p.x/.34),e=abs(fract(p.x/.34)-.5)*2.,o=fract(sin(b*41.3)*917.),j=abs(fract((p.y+o*3.)/2.4)-.5)*2.;float gr=texture2D(uNoise,vec2(p.x*1.1+o,p.y*.16)).r,g2=texture2D(uNoise,p*vec2(3.,.4)+o).a;
 vec3 c=mix(vec3(.060,.028,.020),vec3(.150,.074,.044),gr*.7+o*.3)*(.7+.5*g2);float gap=smoothstep(.93,.985,e)+smoothstep(.985,.998,j);c*=1.-.75*min(gap,1.);
 float wet=smoothstep(.40,.54,texture2D(uNoise,p*.085+.2).r*.65+texture2D(uNoise,p*.31).a*.35);vec2 n=(texture2D(uNoise,p*.55).gb-.5)*mix(.10,.012,wet)+vec2(gap*.01,0.);
 vec4 q=texM*vec4(vW,1.);vec2 u=q.xy/q.w;vec3 r=vec3(0.);float w=0.;float bl=mix(.016,.0025,wet);for(int i=-3;i<=3;i++){float k=exp(-float(i*i)*.18);r+=texture2D(refl,u+n+vec2(float(i)*bl*.5,float(i)*bl)).rgb*k;w+=k;}r/=w;
 vec3 V=normalize(cameraPosition-vW);float f=.05+.95*pow(1.-max(V.y,0.),2.6);float d=distance(p,vec2(6.,325.8));c*=(.35+l0*1.4*exp(-d*d*.045))*mix(1.,.45,wet);gl_FragColor=vec4(c+r*mix(.42,1.05,wet)*(f+.34)*(1.-gap*.6),1.);}`})}

export function makeDen(scene,world,lite){
  const bar=new THREE.Group(),way=new THREE.Group(),tun=new THREE.Group(),gate=new THREE.Group(),back=new THREE.Group();scene.add(bar,way,tun,gate,back);
  const wood=worldMaterial('wood',{side:THREE.DoubleSide,roughness:.55}),gloss=worldMaterial('wood',{roughness:.16}),prop=world.rock,leaf=world.leaf,stone=world.stone,F=FLOOR;
  const mk=(g,m,parent,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o};
  const den={bar,way,tun,gate,back};
  // ======== the room: x 0..13, z 322.4..332, floor at F
  {const W=new Build,G=new Build,P=new Build,r=rng(5),X0=0,X1=13,Z0=322.4,Z1=332,H=3.9;
    const plank=(m,c,tag)=>{W.tag=tag;W.geo(box,m,p=>[dim(c,.8+.35*noise(p[0]*1.7,p[1]*1.7,p[2]*1.7)),[0,0,0]])};
    const paint=[0x14343c,0x173c42,0x102c36].map(col),win=[.55,3.0,1.05,3.05]; // window: x0,x1,y0,y1
    const holes=[[win[0],win[1],win[2],win[3]],[10.15,11.85,0,2.75]];
    // back wall, boarded, leaving the window and the door open
    for(let i=0;i<13/.26;i++){const x=X0+(i+.5)*.26;let y=0;const cuts=holes.filter(h=>x>h[0]&&x<h[1]).sort((a,b)=>a[2]-b[2]);for(const c of[...cuts,[0,0,H,H]]){if(c[2]>y)plank(M(x,F+(y+c[2])/2,Z0-.06,0,0,0,.252,c[2]-y,.12+r()*.015),paint[i%3],6);y=c[3]}}
    for(const [x,s] of[[X0-.06,1],[X1+.06,-1]])for(let i=0;i<9.6/.26;i++){const z=Z0+(i+.5)*.26;plank(M(x,F+H/2,z,0,0,0,.12+r()*.015,H,.252),paint[i%3],6)}
    for(let i=0;i<13/.26;i++)plank(M(X0+(i+.5)*.26,F+H/2,Z1+.06,0,0,0,.252,H,.12),paint[i%3],6);
    for(let i=0;i<13;i++)plank(M(6.5,F+H+.05,Z0+.4+i*.75,0,0,0,13,.08,.74),WOOD[i%4],5);for(let i=0;i<5;i++)plank(M(1.2+i*2.65,F+H-.14,327.2,0,0,0,.22,.26,9.6),WOOD[1],0);
    // rails and skirting
    for(const y of[.10,1.02]){plank(M(5,F+y,Z0+.03,0,0,0,10.2,y<.5?.2:.07,.07),WOOD[1],5);plank(M(X0+.03,F+y,327,0,0,0,.07,y<.5?.2:.07,9.4),WOOD[1],0);plank(M(X1-.03,F+y,327,0,0,0,.07,y<.5?.2:.07,9.4),WOOD[1],0)}
    // window frame and rain
    for(const x of[win[0],(win[0]+win[1])/2,win[1]])plank(M(x,F+2.05,Z0+.02,0,0,0,.09,2.1,.16),WOOD[2],6);for(const y of[win[2],2.05,win[3]])plank(M((win[0]+win[1])/2,F+y,Z0+.02,0,0,0,2.55,.09,.16),WOOD[2],5);plank(M((win[0]+win[1])/2,F+.98,Z0+.12,0,0,0,2.7,.06,.34),WOOD[2],5);
    const w=mk(new THREE.PlaneGeometry(2.45,2.0),rainWindow(),bar,false);w.position.set((win[0]+win[1])/2,F+2.05,Z0-.02);
    // door frame; the door itself swings
    for(const x of[10.1,11.9])plank(M(x,F+1.4,Z0+.02,0,0,0,.16,2.85,.22),WOOD[2],6);plank(M(11,F+2.8,Z0+.02,0,0,0,1.96,.16,.22),WOOD[2],5);
    // shelves: a dark mirror, boards, light strips, and far too many bottles
    const SX=6.0,SW=5.2;G.tag=0;G.geo(box,M(SX,F+1.82,Z0+.05,0,0,0,SW,1.75,.05),col(0x07101a));
    for(let k=0;k<4;k++){const y=1.02+k*.52;plank(M(SX,F+y,Z0+.22,0,0,0,SW+.16,.05,.36),WOOD[2],5);if(k){P.geo(box,M(SX,F+y-.035,Z0+.37,0,0,0,SW,.016,.016),k%2?NEON.teal:NEON.pink,[1.3,0,0])}}
    for(const x of[SX-SW/2-.05,SX,SX+SW/2+.05])plank(M(x,F+1.8,Z0+.22,0,0,0,.07,1.75,.38),WOOD[1],6);
    const TINT=[0x2ff5e6,0xff3fae,0xffb03a,0x9a5cff,0x7dff6a,0x3f8cff,0xff6a3a,0xf5e06a].map(col),SH=[[[0,0],[.045,0],[.05,.01],[.05,.19],[.042,.225],[.018,.25],[.016,.31],[.02,.315],[.02,.335],[0,.335]],[[0,0],[.06,0],[.068,.03],[.066,.10],[.03,.17],[.018,.21],[.018,.29],[.024,.295],[0,.30]],[[0,0],[.035,0],[.04,.02],[.038,.27],[.015,.31],[.014,.38],[.018,.385],[0,.39]],[[0,0],[.055,0],[.055,.15],[.05,.165],[.022,.18],[.022,.22],[.03,.225],[.03,.25],[0,.25]]];
    for(let k=0;k<3;k++){let x=SX-SW/2+.10;while(x<SX+SW/2-.08){const sh=SH[r()*4|0],s=.92+r()*.3,c=TINT[(r()*8|0)],full=.35+r()*.5,h=sh.at(-1)[1];if(abs(x-SX)>.09)P.tag=1,P.geo(new THREE.LatheGeometry(sh.map(q=>new THREE.Vector2(...q)),16),M(x,F+1.045+k*.52,Z0+.20+r()*.07,0,r()*6,0,s),p=>{const y=(p[1]-F-1.045-k*.52)/(h*s);return y>.86?[col(0x2a1c18),[0,0,0]]:y<full?[c,[.55+.35*y,0,0]]:[lerpC(dim(c,.25),[.12,.16,.2],.5),[.05,0,0]]});x+=.105+r()*.075}}P.tag=0;
    // a very small rubber duck, top shelf
    P.geo(new THREE.SphereGeometry(.05,16,12),M(SX+1.92,F+2.65,Z0+.25,0,0,0,1.25,.85,1),col(0xffd21f),[.12,0,0]);P.geo(new THREE.SphereGeometry(.034,14,10),M(SX+1.96,F+2.71,Z0+.26),col(0xffd21f),[.12,0,0]);P.geo(new THREE.ConeGeometry(.014,.034,8),M(SX+2.0,F+2.706,Z0+.27,0,0,-PI/2),col(0xff7a1f),[.1,0,0]);
    // counter
    const CX=5.55,CW=7.1,CZ=325.55;for(let i=0;i<CW/.2;i++)plank(M(CX-CW/2+(i+.5)*.2,F+.52,CZ+.28,0,0,0,.19,1.0,.06),WOOD[(i*7)%4],6);for(let i=0;i<=8;i++)plank(M(CX-CW/2+i*CW/8,F+.52,CZ+.33,0,0,0,.10,1.0,.08),WOOD[2],6);plank(M(CX,F+.09,CZ+.35,0,0,0,CW+.06,.18,.08),WOOD[1],5);plank(M(CX+CW/2,F+.52,CZ-.06,0,0,0,.08,1.0,.74),WOOD[2],6);
    G.tag=5;G.geo(new THREE.BoxGeometry(CW+.22,.085,.86,40,1,6),M(CX,F+1.075,CZ),p=>[dim(col(0x8a4a26),.75+.4*noise(p[0]*.9,1,p[2]*3)),[0,0,0]]);G.tag=0;
    P.geo(box,M(CX,F+1.015,CZ+.40,0,0,0,CW+.1,.018,.018),NEON.pink,[1.3,0,0]);tube(P,[[CX-CW/2,F+.24,CZ+.52],[CX+CW/2,F+.24,CZ+.52]],.026,.026,BRASS,[0,0,0],10);for(let i=0;i<6;i++)tube(P,[[CX-CW/2+.4+i*1.26,F+.24,CZ+.52],[CX-CW/2+.4+i*1.26,F+.26,CZ+.33]],.016,.016,BRASS,[0,0,0],7);
    // stools
    for(const x of[2.75,4.05,7.65]){P.geo(new THREE.CylinderGeometry(.20,.19,.09,28),M(x,F+.76,CZ+.98),col(0x7a2440));P.geo(new THREE.TorusGeometry(.198,.012,8,36),M(x,F+.725,CZ+.98,PI/2),NEON.teal,[1.0,0,0]);P.geo(new THREE.CylinderGeometry(.028,.035,.72,12),M(x,F+.36,CZ+.98),BRASS);P.geo(new THREE.CylinderGeometry(.19,.22,.03,24),M(x,F+.015,CZ+.98),BRASS);P.geo(new THREE.TorusGeometry(.15,.012,7,24),M(x,F+.30,CZ+.98,PI/2),BRASS)}
    // on the counter: taps, glasses, a candle, a menu, the cat
    for(let i=0;i<3;i++){const x=7.55+i*.17;tube(P,[[x,F+1.11,CZ-.05],[x,F+1.42,CZ-.05],[x,F+1.45,CZ+.05],[x,F+1.38,CZ+.10]],.020,.016,BRASS,[0,0,0],10);P.geo(new THREE.CapsuleGeometry(.022,.10,5,10),M(x,F+1.53,CZ-.05),[NEON.pink,NEON.gold,NEON.teal][i],[.6,0,0])}P.geo(box,M(7.72,F+1.125,CZ,0,0,0,.52,.02,.26),BRASS);
    for(let i=0;i<5;i++){const x=3.0+i*.13,z=CZ-.22+(i%2)*.1;P.tag=1;P.geo(new THREE.CylinderGeometry(.042,.034,.12,18,1,true),M(x,F+1.18,z),col(0x9fc4d8),[.05,0,0]);P.tag=0}
    P.geo(new THREE.CylinderGeometry(.035,.038,.07,16),M(4.75,F+1.15,CZ+.16),col(0xf0e2c0),[0,.12,0]);P.geo(new THREE.SphereGeometry(.013,8,8),M(4.75,F+1.205,CZ+.16,0,0,0,.8,1.9,.8),NEON.gold,[0,1.4,0]);
    const cat=new Build,CC=col(0x1c1a22),cx=8.55,cz=CZ+.02,cy=F+1.12;cat.geo(new THREE.SphereGeometry(.15,28,20),M(cx,cy+.085,cz,0,.4,0,1.35,.78,.95),p=>[dim(CC,.8+.5*noise(p[0]*30,p[1]*30,p[2]*30)),[0,0,0]]);cat.geo(new THREE.SphereGeometry(.078,20,16),M(cx-.17,cy+.105,cz+.09,0,0,0,1,.88,.95),CC);for(const s of[-1,1])cat.geo(new THREE.ConeGeometry(.026,.055,10),M(cx-.17+s*.040,cy+.178,cz+.085,0,0,-s*.2),CC);
    for(const s of[-1,1])tube(cat,Array.from({length:6},(_,i)=>[cx-.17+s*.030+(i/5-.5)*.030,cy+.108-sin(i/5*PI)*.007,cz+.163]),.003,.003,NEON.green,[.8,0,0],5);tube(cat,Array.from({length:14},(_,i)=>{const a=-.4+i/13*2.7;return[cx+cos(a)*.215,cy+.032,cz+sin(a)*.17]}),.026,t=>.026*(1-t*.5),CC,[0,0,0],9);den.cat=mk(cat.done(),prop,bar);
    // pendant lamps, string lights, sign
    for(const x of[3.6,5.95,8.3])hangLamp(P,x,F+H-.2,CZ+.1,.95,.19);
    for(let s=0;s<3;s++)for(let i=0;i<=26;i++){const t=i/26,x=mix(.3,12.7,t),y=F+H-.30-sin(((t*3)%1)*PI)*.28,z=324.6+s*2.6;if(i)tube(P,[[mix(.3,12.7,(i-1)/26),F+H-.30-sin((((i-1)/26*3)%1)*PI)*.28,z],[x,y,z]],.006,.006,DARK,[0,0,0],4);P.geo(new THREE.SphereGeometry(.028,9,8),M(x,y-.03,z),[NEON.gold,NEON.pink,NEON.teal,NEON.violet][(i+s)%4],[0,.8,0])}
    neonText(P,'ARROW’S BAR',SX,F+2.93,Z0+.20,.52,NEON.pink,1.35);tube(P,[[SX-2.9,F+2.80,Z0+.18],[SX+2.55,F+2.80,Z0+.18]],.016,.016,NEON.teal,[1.4,0,0],7);tube(P,[[SX+2.35,F+2.92,Z0+.18],[SX+2.72,F+2.80,Z0+.18],[SX+2.35,F+2.68,Z0+.18]],.016,.016,NEON.teal,[1.4,0,0],7);
    neonArrow(P,11,F+3.18,Z0+.16,.8,1,NEON.gold);tube(P,[[10.98,F+3.42,Z0+.15],[10.98,F+3.42,Z0+.16]],.001,.001,DARK,[0,0,0],3);
    // clock, forever 4:20
    P.geo(new THREE.CylinderGeometry(.21,.21,.05,40),M(9.35,F+2.35,Z0+.04,PI/2),col(0xf2e6c8),[.10,0,0]);P.geo(new THREE.TorusGeometry(.215,.02,10,44),M(9.35,F+2.35,Z0+.07),BRASS);for(const [a,l,q] of[[130,.10,.011],[120,.155,.007]]){const w=(90-a)*PI/180;tube(P,[[9.35,F+2.35,Z0+.075],[9.35+cos(w)*l,F+2.35+sin(w)*l,Z0+.075]],q,q,DARK,[0,0,0],5)}
    // pictures, a jukebox, plants, two booths
    const pic=(x,y,w2,h2,a,b,side)=>{const m=side?M(X1-.03,F+y,x,0,-PI/2,0):M(x,F+y,Z0+.05);P.geo(new THREE.PlaneGeometry(w2,h2,24,24),m,p=>{const u=side?p[2]-x:p[0]-x,v=p[1]-F-y,q=noise(u*4+x,v*6,2),s=hypot(u,v-.05)<.12;return[s?col(0xffe6a0):lerpC(a,b,clamp(.5+v*1.6+q*.3,0,1)),[s?.7:.16,0,0]]});for(const e of[-1,1]){P.geo(box,(side?M(X1-.05,F+y,x+e*w2/2,0,0,0,.05,h2+.06,.05):M(x+e*w2/2,F+y,Z0+.07,0,0,0,.05,h2+.06,.05)),BRASS);P.geo(box,(side?M(X1-.05,F+y+e*h2/2,x,0,0,0,.05,.05,w2+.06):M(x,F+y+e*h2/2,Z0+.07,0,0,0,w2+.06,.05,.05)),BRASS)}};
    pic(9.35,1.62,.52,.62,NEON.violet,col(0xff9a5a));pic(324.6,1.9,.7,.9,col(0x0a4a78),NEON.teal,1);pic(326.4,1.8,.6,.6,col(0x5a1a4a),NEON.gold,1);
    {const x=.55,z=328.2;P.geo(box,M(x,F+.72,z,0,0,0,.6,1.44,.95),col(0x3a1a26));for(let i=0;i<4;i++)tube(P,Array.from({length:19},(_,k)=>{const a=PI*k/18;return[x+.32,F+.85+sin(a)*(.68-i*.09),z+cos(a)*(.46-i*.075)]}),.018,.018,[NEON.pink,NEON.gold,NEON.teal,NEON.violet][i],[1.3,0,0],8)}
    for(const [x,z,s] of[[.6,331.2,1.2],[12.3,331.3,1.3]]){P.geo(new THREE.LatheGeometry([[0,0],[.19,0],[.26,.42],[.28,.46],[.24,.46],[0,.42]].map(q=>new THREE.Vector2(...q)),24),M(x,F,z),col(0x8a4a3a));for(let i=0;i<5;i++)fern(P,x+(r()-.5)*.12,F+.5,z+(r()-.5)*.12,.34*s*(.7+r()*.6),NEON.teal,r)}
    mk(W.done(),wood,bar);mk(P.done(),prop,bar);const gl=mk(G.done(),gloss,bar);
    den.floorM=floorMaterial();const fl=mk(new THREE.PlaneGeometry(13,9.6),den.floorM,bar,false);fl.rotation.x=-PI/2;fl.position.set(6.5,F,327.2);den.floor=fl;
    den.room=bar.children.slice();
    // the door, hinged on its right
    const D=new Build;D.tag=6;for(let i=0;i<6;i++)D.geo(box,M(-.14-i*.28,1.36,0,0,0,0,.272,2.7,.07),WOOD[i%4]);D.tag=5;for(const y of[.45,2.25])D.geo(box,M(-.84,y,.05,0,0,0,1.6,.16,.05),WOOD[1]);const door=new THREE.Group();door.add(new THREE.Mesh(D.done(),wood));door.children[0].castShadow=door.children[0].receiveShadow=true;const K=new Build;K.geo(new THREE.TorusGeometry(.05,.012,8,20),M(-1.5,1.25,.10),BRASS);neonArrow(K,-.84,1.6,.09,.5,1,NEON.teal);door.add(new THREE.Mesh(K.done(),prop));door.position.set(11.84,F,Z0+.04);bar.add(door);den.door=door;
  }
  // ======== the drink: glass, liquid, and a bottle for pouring
  {const g=new THREE.Group(),LG=new THREE.LatheGeometry([[0,.012],[.030,.012],[.034,.02],[.041,.10],[.043,.12]].map(q=>new THREE.Vector2(...q)),32),drink=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveIntensity:1.0,roughness:.1});
    const gm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(.5,.8,1)}},vertexShader:'varying vec3 n,w;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;w=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 n,w;uniform vec3 c;void main(){float f=1.-abs(dot(normalize(n),normalize(w)));gl_FragColor=vec4((c*.5+.5)*(pow(f,3.)*.9+.03),1.);}'});
    drink.onBeforeCompile=q=>{q.uniforms.uTime=U.uTime;q.uniforms.uNoise=U.uNoise;q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL;uniform float uTime;uniform sampler2D uNoise;').replace('#include <emissivemap_fragment>','float sw=texture2D(uNoise,vL.xy*4.+vec2(vL.z*3.,-uTime*.07)).r,bb=smoothstep(.70,.80,texture2D(uNoise,vL.xy*16.+vec2(0.,-uTime*.5)).r);totalEmissiveRadiance*=.45+sw*1.1+vL.y*4.;totalEmissiveRadiance+=vec3(1.)*bb*.35;')};
    const glass=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.036,0],[.038,.006],[.046,.14],[.050,.165],[.046,.165],[.042,.135]].map(q=>new THREE.Vector2(...q)),40),gm),liq=new THREE.Mesh(LG,drink),top=new THREE.Mesh(new THREE.CircleGeometry(.043,32),drink);top.rotation.x=-PI/2;top.position.y=.12;const fill=new THREE.Group();fill.add(liq,top);g.add(glass,fill);g.position.set(6.05,F+1.12,325.78);g.scale.setScalar(1.15);bar.add(g);
    const B=new Build;B.tag=1;B.geo(new THREE.LatheGeometry([[0,0],[.05,0],[.056,.02],[.055,.17],[.03,.23],[.017,.27],[.017,.34],[.021,.345],[0,.35]].map(q=>new THREE.Vector2(...q)),24),null,[1,1,1],[.5,0,0]);const bm=worldMaterial('plain',{roughness:.1}),bottle=new THREE.Mesh(B.done(),bm);bottle.castShadow=true;bar.add(bottle);
    const stream=new THREE.Mesh(new THREE.CylinderGeometry(.006,.004,1,10),drink);bar.add(stream);
    den.drink={g,fill,bottle,stream,home:g.position.clone(),color(c){const k=new THREE.Color(c);k.r**=1.5;k.g**=1.5;k.b**=1.5;drink.emissive.copy(k);bm.color.copy(k);gm.uniforms.c.value.set(c)},level(v){fill.visible=v>.01;fill.scale.set(.86+.14*v,max(.01,v),.86+.14*v)}};den.drink.level(0);bottle.visible=stream.visible=false}
  // ======== stairs: x=11, from the door down to the dock
  const Z_TOP=322.3,Z_BOT=309.0,stairY=z=>mix(F,DOCK,clamp((Z_TOP-.6-z)/(Z_TOP-.6-Z_BOT),0,1));den.floorAt=(x,z)=>z>Z_TOP-.6?F:z>Z_BOT?(floor((stairY(z)-DOCK)/.192+.999)*.192+DOCK):DOCK;
  {const S=new Stone(3,0);S.skin(70,64,(u,v)=>{const z=mix(Z_TOP+.02,Z_BOT-.4,v),a=-u*TAU,y0=stairY(z),k=cos(a),s=sin(a),end=ss(0,.05,v)*ss(1,.95,v);let x=11+k*1.42*(abs(k)>.7?1:1),y=y0+1.3+s*(s>0?1.75:2.25);const d=relief(x*2.2,y*2.2,z*2.2,4)*.13*end;return[x-k*d,y-s*d,z,.55+.45*ss(-1,.3,s)]});
    const g=S.build(lite?.6:1),B=new Build,P=new Build,L=new Build,r=rng(17);{const X=g.attributes.fx;for(let i=0;i<X.count;i++)X.setX(i,X.getX(i)*.12)}mk(g,stone,way);
    const n=44;for(let i=0;i<n;i++){const y=DOCK+(i+1)*.192-.10,z=Z_BOT+(i+.5)*(Z_TOP-.6-Z_BOT)/n,t=STONE[i%5===2?0:3];B.geo(new THREE.BoxGeometry(2.7,.20,.42,14,1,3),M(11,y,z,(r()-.5)*.012,(r()-.5)*.02,(r()-.5)*.012),p=>[dim(lerpC(t[0],[.75,.6,.45],.4),(p[1]>y+.085?1.0:.42)*(.9+.2*noise(p[0]*3,p[2]*3,i))),[0,0,0]])}
    mk(B.done(),prop,way);
    for(let i=0;i<4;i++){const z=320.2-i*3.1,s=i%2?1:-1;tube(P,[[11+s*1.32,stairY(z)+2.1,z],[11+s*1.08,stairY(z)+2.16,z]],.02,.016,DARK,[0,0,0],7);hangLamp(P,11+s*1.08,stairY(z)+2.16,z,.34,.17)}
    for(let i=0;i<30;i++){const z=Z_BOT+r()*12.6,s=r()<.5?-1:1,c=[NEON.teal,NEON.green,NEON.violet][i%3];mushroom(P,11+s*(1.18+r()*.08),den.floorAt(11,z)+.10,z,.045+r()*.05,dim(c,.5),c,r)}
    for(let i=0;i<16;i++){const z=Z_BOT+r()*12.6,s=r()<.5?-1:1;strand(L,11+s*(.5+r()*.6),stairY(z)+2.85,z,.4+r()*.8,.05,NEON.teal,.5,r,.05)}
    mk(P.done(),prop,way);mk(L.done(),leaf,way)}
  // ======== the canal chamber and the tunnel, one skin from end wall to sea
  const shape=z=>{const k=ss(284,298,z),n=noise(z*.045,3,1);return{x:mix(pathX(z),4.4,k),w:mix(4.7+n*.5,9.6,k),h:mix(6.9+n*.7,8.6,k)}},Z1=309.6;
  const wall=(a,z,inset=0)=>{const s=shape(z),c=cos(a),q=sin(a);let x=s.x+c*s.w,y=q>0?-.2+q*s.h:-.2+q*mix(9,3.2,ss(78,135,z));const d=relief(x*1.3,y*1.3,z*1.3,9),k=.52*ss(MOUTH-1,MOUTH+6,z)+.1,e=d*k-inset*0;const l=hypot(c*s.w,q*s.h)||1;return[x-c*(e+inset),y-q*(e+inset),z,d]};
  {const S=new Stone(1,1);S.skin(300,96,(u,v)=>{const z=mix(Z1,MOUTH,v),p=wall(-u*TAU,z);return[p[0],p[1],z,clamp(.80+p[3]*.24,.42,1)]});
    // the end wall, with a doorway for the stairs
    S.sheet(40,70,(u,v)=>{const x=mix(-6.5,15.5,1-u),y=mix(-3.6,9.4,v),d=relief(x*1.3,y*1.3,3,2)*.35,h=hypot((x-11)/1.6,(y-1.9)/2.0);return[x,y,Z1-.35-d*ss(1,1.5,h),clamp(.75+d*.4,.45,1)]},(u,v)=>{const x=mix(-6.5,15.5,1-u),y=mix(-3.6,9.4,v);return!(abs(x-11)<1.22&&y>DOCK-.4&&y<DOCK+2.05||hypot((x-11)/1.25,(y-DOCK-1.9)/1.0)<1)});
    const g=S.build(lite?.6:1),o=mk(g,stone,tun);{const P=g.attributes.position,X=g.attributes.fx;for(let i=0;i<P.count;i++)X.setX(i,X.getX(i)*mix(.06,1,ss(262,165,P.getZ(i))))}o.layers.enable(1);o.frustumCulled=false}
  {const W=new Build,P=new Build,r=rng(8);W.tag=5; // the dock
    for(let i=0;i<38;i++){const z=309.0-i*.32;W.geo(box,M(8.15,DOCK-.05+(r()-.5)*.012,z,0,(r()-.5)*.012,0,10.1+(r()-.5)*.12,.07,.30),p=>[dim(WOOD[i%4],1.1+.4*noise(p[0]*2,i,1)),[0,0,0]])}
    W.tag=6;for(const [x,z] of[[3.2,308.6],[3.2,304.8],[3.2,300.8],[3.2,297.2],[7,297.2],[11,297.2]]){W.geo(new THREE.CylinderGeometry(.13,.15,3.6,12),M(x,-.55,z),WOOD[1]);P.geo(new THREE.TorusGeometry(.15,.028,8,20),M(x,.98,z,PI/2),col(0xc8a774));P.geo(new THREE.TorusGeometry(.15,.028,8,20),M(x,1.03,z,PI/2),col(0xb89660))}
    for(const [x,z,h] of[[3.25,306.7,2.5],[3.25,299,2.5],[8.8,298,2.7],[12.3,303.4,2.7]]){tube(P,[[x,DOCK-.1,z],[x,DOCK+h,z],[x-.32,DOCK+h+.12,z]],.055,.035,DARK,[0,0,0],9);hangLamp(P,x-.32,DOCK+h+.12,z,.62,.27)}
    const cr=(x,z,a,s)=>{for(let k=0;k<3;k++)for(let f=0;f<4;f++){const w=a+f*PI/2;P.geo(box,M(x+sin(w)*.3*s,DOCK+.12+k*.2*s,z+cos(w)*.3*s,0,w,0,.62*s,.17*s,.03),WOOD[(k+f)%4])}};cr(9.6,300,.3,1);cr(10.5,300.5,.8,1.2);cr(9.9,299.9,.1,.6);
    for(let i=0;i<8;i++){const x=6+r()*6.5,z=298+r()*3,c=PAL[i%6];(i%2?mushroom:fern)(P,x,DOCK-.1,z,.22+r()*.25,...(i%2?[c[0],c[1],r]:[c[1],r]))}
    for(let i=0;i<13;i++){const x=-3+r()*13,z=297+r()*11,l=1+r()*3.4;hangLamp(P,x,8.3-hypot((x-4.4)/6,0)*1.2,z,l,.16+r()*.16)}
    mk(W.done(),wood,tun);mk(P.done(),prop,tun)}
  // what grows and glows along the way. t: 0 at the canal, 1 at the sea
  {const P=new Build,L=new Build,r=rng(33),at=t=>mix(CANAL,MOUTH,t);
    for(let i=0;i<10;i++){const z=at(.02+i*.021),s=i%2?1:-1,p=wall(s>0?.62:PI-.62,z,.25);tube(P,[[p[0]+s*.4,p[1],z],[p[0]-s*.35,p[1]+.1,z]],.03,.02,DARK,[0,0,0],6);hangLamp(P,p[0]-s*.35,p[1]+.1,z,.5,.2)} // a few old lamps, then dark
    for(let i=0;i<330;i++){const t=.17+r()*.80,a=r()*PI,z=at(t),p=wall(a,z,.05),c=PAL[(t*9+r()*1.6|0)%6],k=ss(.15,.30,t);crown(L,[p[0],p[1],z],(.35+r()*.75)*k+.05,9,.30+r()*.18,c[0],c[1],.9,r,.6);if(sin(a)>.5&&i%2)strand(L,p[0],p[1],z,.8+r()*2.6,.09+r()*.07,c[1],1.1,r,.25)}
    for(let i=0;i<120;i++){const t=.20+r()*.78,s=r()<.5?0:PI,z=at(t),p=wall(s?PI-.10-r()*.12:.10+r()*.12,z,.08),c=PAL[r()*6|0];mushroom(P,p[0],p[1]-.1,z,.12+r()*.30,c[0],c[1],r)}
    for(let i=0;i<64;i++){const t=.62+r()*.37,a=r()<.6?(r()<.5?.05+r()*.35:PI-.05-r()*.35):r()*PI,z=at(t),p=wall(a,z,-.45),c=PAL[r()*6|0][1],B=new Build,sz=.32+r()*.55;crystal(B,0,0,0,sz,c,r,7);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-cos(a),-sin(a)*.9+.15,0).normalize()),g=B.done();P.tag=1;const m=new THREE.Matrix4().compose(new THREE.Vector3(p[0],p[1],z),q,new THREE.Vector3(1,1,1));P.geo(g,m,q2=>{const t=clamp(hypot(q2[0]-p[0],q2[1]-p[1],q2[2]-p[2])/(sz*3.2),0,1);return[lerpC(dim(c,.18),lerpC(c,[1,1,1],.25),t*t),[.05+.55*t*t,0,0]]});P.tag=0}
    mk(P.done(),prop,tun);mk(L.done(),leaf,tun,false);
    const mm=den.mural=muralMaterial();for(const s of[1,-1]){const N=lite?150:260,K=14,pos=[],uv=[],ix=[],z0=at(.34),z1=at(.70);for(let i=0;i<=N;i++)for(let k=0;k<=K;k++){const z=mix(z0,z1,i/N),a=.10+k/K*.95,p=wall(s>0?a:PI-a,z,.20);pos.push(p[0],p[1],z);uv.push((z0-z)*s,k/K*5);if(i&&k){const o=i*(K+1)+k;ix.push(o-K-2,o-1,o,o-K-2,o,o-K-1)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const o=new THREE.Mesh(g,mm);o.renderOrder=3;tun.add(o)}
    const hm=den.hoops=hoopMaterial(),HB=[],HI=[];const H=new Build;for(let i=0;i<13;i++){const z=at(.665+i*.0245),l=Array.from({length:33},(_,k)=>{const p=wall(-.08+(PI+.16)*k/32,z,.55);return[p[0],p[1],z]}).map((p,k,q)=>{const c=shape(z);const a=-.08+(PI+.16)*k/32;return[c.x+cos(a)*(c.w-1.15),-.3+sin(a)*(c.h-1.15),z]});const o=H.count;tube(H,l,.055,.055,[1,1,1],[0,0,0],9);for(let k=o;k<H.count;k++)HI.push(i)}const hg=H.done();hg.setAttribute('aI',new THREE.Float32BufferAttribute(HI,1));tun.add(new THREE.Mesh(hg,hm))}
  // ======== the gate: what the sea sees. It stays, and it always leads home
  {const S=new Stone(1,1),T=new Stone(1,1),P=new Build,L=new Build,r=rng(71),sd=6.4;S.parts.length=0;const A=new Stone(1,1);arch(A,10.6,17.5,3.3,0);const ga=A.build(lite?.6:1),oa=mk(ga,stone,gate);oa.position.z=MOUTH+2;oa.layers.enable(1);
    for(const [x,z,R,H] of[[-19,79,8.5,27],[19.5,80,9,22],[-15.5,90,7,34]]){const k=stack(S,R,H,sd+x,{x,z,taper:.28}),[tx,ty,tz]=k.top;for(let i=0;i<26;i++){const a=r()*TAU,y=4+r()*(H-6),q=k.at(a,y);if(abs(q.x)<9&&q.z<98)continue;crown(L,[q.x,y+.3,q.z],1+r()*1.3,14,.7,PAL[0][0],PAL[i%6][1],.5,r,.6)}for(let i=0;i<3;i++)crown(L,[tx+(r()-.5)*R,ty+.6,tz+(r()-.5)*R],2.2+r()*1.4,34,.9,PAL[(i+2)%6][0],PAL[(i+2)%6][1],.6,r,.7)}
    for(let i=0;i<12;i++){const a=r()*TAU,s=.8+r()*r()*2.2,e=i%2?1:-1;S.boulder(e*(17+r()*9),s*.2-.2,68+r()*9,s,900+i)}
    const gs=S.build(lite?.6:1),os=mk(gs,stone,gate);os.layers.enable(1);
    stack(T,13,30,2.2,{x:2,z:99,sx:1.35,taper:.3});const ot=mk(T.build(lite?.6:1),stone,back);ot.layers.enable(1);
    neonText(P,'ARROW’S BAR',0,12.6,MOUTH-9.2,2.1,NEON.pink,1.3,-1);for(const s of[-1,1])tube(P,[[s*6,12.2,MOUTH-9.2],[s*6,13.5,MOUTH-3]],.09,.09,DARK,[0,0,0],7);tube(P,[[-8.8,11.8,MOUTH-9.2],[8.8,11.8,MOUTH-9.2]],.06,.06,NEON.teal,[1.5,0,0],8);
    for(const s of[-1,1]){tube(P,[[s*8,.0,MOUTH-5],[s*8,4.2,MOUTH-5],[s*7,4.6,MOUTH-5]],.12,.08,DARK,[0,0,0],8);hangLamp(P,s*7,4.6,MOUTH-5,1.2,.6)}
    for(let i=0;i<22;i++){const t=.2+r()*.6,x=-cos(PI*t)*10.6,y=sin(PI*t)**.8*17.5-6;strand(L,x,y-3,MOUTH+2+(r()-.5)*6,2+r()*5,.16,PAL[i%6][1],1,r,.5)}
    mk(P.done(),prop,gate);mk(L.done(),leaf,gate);
    const sw=den.swirl=new THREE.Mesh(new THREE.PlaneGeometry(13,13),swirlMaterial());sw.position.set(0,3.2,MOUTH+3.4);sw.renderOrder=4;back.add(sw)}
  den.show=(room,stairs,tunnel,outside)=>{for(const o of den.room)o.visible=room;bar.visible=room||stairs;way.visible=stairs;tun.visible=tunnel;gate.visible=outside;back.visible=outside&&!tunnel};
  den.wall=wall;den.shape=shape;
  world.fixed.push([-19,79,11],[19.5,80,11.5],[-15.5,90,9],[-10.8,74,5.8],[10.8,74,5.8],[2,99,18],[-8,99,17],[12,99,17]);
  den.show(false,false,false,true);return den}
