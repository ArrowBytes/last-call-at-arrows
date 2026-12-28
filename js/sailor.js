// The person at the wheel: a sculpted, blinking head, hair, hats, outfits, and arms that really hold the wheel
import * as THREE from 'three';
import {Build,M,tube,col,lerpC,noise,rng} from './flora.js';
import {worldMaterial} from './shaders.js';
const {sin,cos,PI,min,max,abs,hypot}=Math,TAU=PI*2,clamp=(v,a,b)=>min(b,max(a,v)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,dim=(c,k)=>c.map(v=>v*k),V=(...a)=>new THREE.Vector3(...a);
export const HEAD=.285; // face height in metres, a touch larger than life so it reads from the chase camera
const BACK=-.66,MIDY=.17;
// sweep from the outline of the face over the skull to a point at the back of the head
function skull(p,t,out=0){const a=t*PI/2,w=cos(a),top=clamp((p[1]-MIDY)/.34,-1,1),b=sin(PI*min(1,t*1.12));
  let x=p[0]*w*(1+.20*b),y=MIDY+(p[1]-MIDY)*w+max(0,top)*.235*b,z=p[2]+(BACK-p[2])*sin(a)**1.25;
  if(out){const n=V(x*1.1,y-MIDY,z+.12).normalize();x+=n.x*out;y+=n.y*out;z+=n.z*out}return[x,y,z]}
const RIM=Array.from({length:36},(_,i)=>{const a=i/36*TAU,c=cos(a),s=sin(a);return[s*(.440-.085*max(0,-c)**1.6),.045+(c>0?.375:.405)*c,.15+.27*c*c]});
function outline(){const o=RIM,n=o.length;return u=>{const f=((u%1+1)%1)*n,i=Math.floor(f),t=f-i,q=k=>o[(i+k+n)%n];return[0,1,2].map(k=>{const a=q(-1)[k],b=q(0)[k],c=q(1)[k],d=q(2)[k];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))})}}
const bump=(x,y,cx,cy,sx,sy,h)=>h*Math.exp(-(((x-cx)/sx)**2)-(((y-cy)/sy)**2)),both=(x,y,cx,cy,sx,sy,h)=>bump(x,y,cx,cy,sx,sy,h)+bump(x,y,-cx,cy,sx,sy,h);
export const EYE=[.170,.075],LIP0=-.225,LIP=LIP0,ER=.102,EZ=.388;
export const EYEZ=EZ;let rimAt=null;export function faceZ(x,y){rimAt??=outline();const e=rimAt(Math.atan2(x/.43,(y-.045)/.39)/TAU),r=min(1,hypot(x,y-.045)/max(.01,hypot(e[0],e[1]-.045)));return mix(e[2],.505,Math.sqrt(1-r**2.6))}
// one smooth skin: the face inside the rim, then over the skull to the back of the head
export function headGeometry(skin,open=0){
  const B=new Build,S=col(skin),lum=S[0]*.4+S[1]*.6,blush=lerpC(S,[.85,.22,.18],.35),lips=lerpC(dim(S,.82),[.62,.13,.13],.45),at=outline(),U=144,A=64,K=26,pos=[],tone=[];
  for(let i=0;i<=A+K;i++)for(let j=0;j<U;j++){const e=at(j/U);let q,c=S;
    if(i<=A){const r=(i/A)**.9,x=e[0]*r,y=.045+(e[1]-.045)*r,d=Math.sqrt(max(0,1-r**2.6));let z=mix(e[2],.505,d);
      const nose=bump(x,y,0,.03,.036,.12,.045)+bump(x,y,0,-.055,.044,.050,.092)+both(x,y,.043,-.078,.024,.024,.034)-both(x,y,.022,-.101,.013,.009,.016);
      const LIP=LIP0+min(.030,x*x*2.4);const mouth=both(x,y,.030,LIP+.027,.045,.016,.026)+bump(x,y,0,LIP-.027,.072,.020,.036)-bump(x,y,0,LIP,.095,.0075,.034)+both(x,y,.112,LIP+.012,.020,.020,-.012);
      z+=nose+mouth+both(x,y,EYE[0],EYE[1],.112,.080,-.085)+both(x,y,.225,-.085,.10,.080,.048)+both(x,y,.165,.205,.12,.032,.024)+bump(x,y,0,-.36,.075,.055,.034);
      q=[x,y,z];const lp=min(1,both(x,y,.030,LIP+.020,.058,.015,1)+bump(x,y,0,LIP-.024,.068,.018,1)),bl=min(1,both(x,y,.235,-.07,.085,.065,.55)+bump(x,y,0,-.06,.05,.04,.35));
      c=lerpC(lerpC(S,blush,bl),lips,ss(.35,.8,lp));c=dim(c,1-.30*min(1,both(x,y,EYE[0],EYE[1]+.03,.10,.05,1))-.45*bump(x,y,0,LIP,.09,.006,1)-.28*both(x,y,.022,-.101,.013,.009,1))}
    else q=skull(e,(i-A)/K);
    if(open&&i<=A){const [x,y]=q,lip=LIP+min(.030,x*x*2.4);q=[x,y-open*Math.exp(-((x/.15)**4))*ss(lip+.003,lip-.006,y)*(1-.35*ss(-.3,-.36,y)),q[2]-open*.25*ss(lip,lip-.05,y)]}
    pos.push(q);tone.push(c)}
  const g=new THREE.BufferGeometry(),ix=[];for(let i=0;i<A+K;i++)for(let j=0;j<U;j++){const a=i*U+j,b=i*U+(j+1)%U;ix.push(a,b+U,b,a,a+U,b+U)}g.setAttribute('position',new THREE.Float32BufferAttribute(pos.flat(),3));g.setIndex(ix);g.computeVertexNormals();
  let sum=0;const N=g.attributes.normal;for(let j=0;j<U;j++)sum+=N.getZ(20*U+j);if(sum<0){for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];g.setIndex(ix);g.computeVertexNormals()}
  let n=0;B.geo(g,null,()=>[tone[n++],[0,0,0]]);
  for(const s of[-1,1]){const m=M(s*.415,.03,-.02,0,s*.45,s*-.1);B.geo(new THREE.SphereGeometry(.12,24,16),m.clone().multiply(M(0,0,0,0,0,0,.26,1.05,.62)),dim(S,.92));B.geo(new THREE.TorusGeometry(.082,.020,9,24,PI*1.5),m.clone().multiply(M(s*.026,.022,0,0,PI/2,0,.75,1.15,1)),S)}
  return B.done()}
export function eyesGeometry(iris){const B=new Build,I=col(iris),R=ER;for(const s of[-1,1]){B.geo(new THREE.SphereGeometry(R,32,24),M(s*EYE[0],EYE[1],EZ),p=>{const x=p[0]-s*EYE[0]*.985,y=p[1]-EYE[1],d=hypot(x,y);if(p[2]<EZ+.02)return[[.9,.88,.84],[0,0,0]];const c=d<.026?[.012,.01,.012]:d<.056?dim(I,.75+1.0*ss(.022,.056,d)):d<.062?dim(I,.25):[.90,.88,.85];return[c,[0,0,0]]});
  B.geo(new THREE.SphereGeometry(.0105,10,8),M(s*EYE[0]+.020,EYE[1]+.026,EZ+R-.005,0,0,0,1.4),[1,1,1],[.55,0,0])}return B.done()}
export function lidsGeometry(skin){const B=new Build,S=dim(col(skin),.86);const g=new THREE.SphereGeometry(ER+.0065,28,12,0,TAU,0,PI*.5);for(const s of[-1,1]){B.geo(g,M(s*EYE[0],0,0),S);tube(B,Array.from({length:15},(_,i)=>{const a=PI*(.10+.80*i/14);return[s*EYE[0]+cos(a)*(ER+.0075),-.002,sin(a)*(ER+.0075)]}),.0075,t=>.004+.006*sin(PI*t),[.02,.015,.02],[0,0,0],6)}return B.done()}
export function browGeometry(c){const B=new Build,C=dim(col(c),.8);for(const s of[-1,1])tube(B,Array.from({length:11},(_,i)=>{const t=i/10;const x=.070+t*.195,y=.212+sin(t*PI*.75)*.034-t*.014;return[s*x,y,faceZ(x,y)+.020]}),.018,t=>.021*(1-t*.55)*ss(-.1,.15,t),C,[0,0,0],8);return B.done()}
export const HAIR={ // everything is in face-height units
  build(style,color){const B=new Build,at=outline(),r=rng(77),C=col(color),lite=C.map(v=>v*1.45+.006),thick={short:.075,long:.085,curly:.09,bun:.05}[style];
    const start=y=>{const k=clamp((y-MIDY)/.34,-1,1);return k>.55?0:k>0?mix(.15,0,k/.55):k>-.35?mix(.15,.30,-k/.35):mix(.30,.74,(-k-.35)/.65)};
    const U=110,T=26,o=B.count;for(let i=0;i<=T;i++)for(let j=0;j<U;j++){const u=j/U,p=at(u),t=i/T,s=start(p[1]),cov=ss(s-.02,s+.13,t),str=noise(u*70,t*2.2,1)*.013+noise(u*23,t*3,5)*.02,q=skull(p,t,-.03+cov*(thick+.03+str));const k=.72+.5*abs(noise(u*90,t*2.5,3));B.v(q,[q[0],q[1]-MIDY,q[2]+.1],dim(k>1?lite:C,min(1.1,k)),[0,0,0])}
    for(let i=0;i<T;i++)for(let j=0;j<U;j++){const a=o+i*U+j,b=o+i*U+(j+1)%U;B.i.push(a,b,b+U,a,b+U,a+U)}
    const lock=(pts,w,k)=>tube(B,pts,w,t=>w*(1-t**2.2)+.002,dim(C,k),[0,0,0],5);
    const base=()=>{for(let i=0;i<60;i++){const u=r(),p=at(u),s=start(p[1]),t=s+.05+r()*(.95-s);if(t<1)return{u,p,t}}return{u:0,p:at(0),t:.4}};
    if(style==='short'||style==='bun')for(let i=0;i<230;i++){const {p,t,u}=base(),d=.13+r()*.1,l=[];for(let k=0;k<=4;k++){const f=k/4;const pu=at(u+(r()-.5)*.004+f*.012*(i%2?1:-1));l.push(skull(pu,min(1,t+f*d),thick-.015+sin(PI*f)*.028+(style==='short'?f*.012:0)))}lock(l,.016+r()*.012,.75+r()*.55)}
    if(style==='curly')for(let i=0;i<430;i++){const {p,t}=base(),q=skull(p,t,thick+r()*.07),g=new THREE.TorusGeometry(.034+r()*.022,.018,5,8);B.geo(g,M(q[0],q[1],q[2],r()*6,r()*6,r()*6),dim(r()>.6?lite:C,.7+r()*.5))}
    if(style==='long')for(let i=0;i<190;i++){const side=i/190,a=mix(-.16,PI+.16,side)+(r()-.5)*.05,x=cos(a),z=-sin(a),len=1.05+r()*.35,in_=r(),R=.50+.05*in_,l=[];for(let k=0;k<=9;k++){const f=k/9,w=R+(f<.3?0:(f-.3)*.13)+sin(f*9+i)*.012,front=1-abs(z);l.push([x*w*(1-.02*f),.40-f*len*(1-.12*front),-.10+z*(w+.02)+(f*f*.04)])}l.unshift([x*.30,.66,-.12+z*.32]);lock(l,.030+r()*.018,.72+r()*.55)}
    if(style==='bun'){for(let i=0;i<46;i++){const a=r()*TAU,l=[];for(let k=0;k<=8;k++){const w=a+k*.42,q=.105+.05*sin(k*.4);l.push([cos(w)*q*1.25,.72+sin(w)*q*1.0+(r()-.5)*.01,-.50+cos(k*.7+i)*.1])}tube(B,l,.03,.022,dim(C,.75+r()*.5),[0,0,0],5)}tube(B,Array.from({length:13},(_,k)=>[cos(k/12*TAU)*.13,.62+sin(k/12*TAU)*.03,-.44+sin(k/12*TAU)*.13]),.022,.022,col(0xd9a441),[0,0,0],6)}
    const g=B.done();g.computeVertexNormals();return g}};
function hatGeometry(kind){const B=new Build,L=(pts,c,m,seg=36)=>B.geo(new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),seg),m,c);
  if(kind==='straw'){const m=M(0,.56,-.13,-.10),w=k=>(p)=>[dim(col(0xdcb468),(.72+.2*sin(hypot(p[0],p[2]+.13)*95)+.12*sin(Math.atan2(p[0],p[2]+.13)*46))*k),[0,0,0]];
    L([[1.02,-.10],[.86,-.045],[.64,-.0],[.565,.05],[.52,.26],[.42,.36],[.2,.41],[0,.42]],w(1),m,56);L([[0,.39],[.2,.38],[.4,.33],[.5,.24],[.545,.04],[.64,-.03],[.86,-.075],[1.02,-.105]],w(.6),m,56);
    L([[.572,.045],[.585,.06],[.565,.14],[.55,.15]],col(0xb8433a),m,40)}
  else if(kind==='beanie'){const m=M(0,.37,-.12,-.10),C=[col(0x1fb7a6),col(0xffb457)];L([[.555,.0],[.585,.03],[.59,.10],[.575,.17]],p=>[dim(C[1],.72+.28*sin(Math.atan2(p[0],p[2]+.12)*52)),[0,0,0]],m,104);L([[.55,.16],[.56,.26],[.50,.38],[.36,.48],[.16,.53],[0,.54]],p=>[dim(C[0],.72+.28*sin(Math.atan2(p[0],p[2]+.12)*40)),[0,0,0]],m,80);B.geo(new THREE.IcosahedronGeometry(.12,3),M(0,.94,-.17),p=>[dim(C[1],.7+.5*noise(p[0]*40,p[1]*40,p[2]*40)),[0,0,0]])}
  else if(kind==='phones'){const D=col(0x22252e),G=col(0x40fff0);tube(B,Array.from({length:25},(_,i)=>{const a=PI*(-.02+1.04*i/24);return[cos(a)*.545,.06+sin(a)*.655,-.10]}),.036,.036,D,[0,0,0],12);for(const s of[-1,1]){B.geo(new THREE.CylinderGeometry(.155,.165,.11,32),M(s*.53,.05,-.06,0,0,PI/2),D);B.geo(new THREE.TorusGeometry(.115,.016,10,36),M(s*.590,.05,-.06,0,PI/2,0),G,[1.3,0,0]);B.geo(new THREE.TorusGeometry(.125,.045,10,30),M(s*.475,.05,-.06,0,PI/2,0),col(0x3a3f4e))}}
  else{const m=M(0,.44,-.13,-.12),N=col(0x1c2f4a),W=col(0xf2ede0),G=col(0xe0b04c);L([[.57,0],[.59,.03],[.59,.15],[.62,.17]],N,m,48);L([[.61,.165],[.68,.23],[.66,.29],[.45,.335],[0,.35]],W,m,48);
    L([[.596,.02],[.606,.035],[.596,.05]],G,m,48);const v=new THREE.CylinderGeometry(.80,.80,.03,30,1,false,-.75,1.5);B.geo(v,M(0,.40,-.20,.20),N);B.geo(new THREE.TorusGeometry(.055,.018,6,16),M(0,.56,.455,-.12),G);B.geo(new THREE.CylinderGeometry(.015,.015,.15,6),M(0,.56,.46,-.12),G);B.geo(new THREE.SphereGeometry(.026,8,6),M(0,.645,.45),G)}
  const g=B.done();return g}
// ---- body. +z is forward, feet at the origin
export function loft(B,rows,paint,seg=36,fold=.0){const o=B.count,g=new THREE.BufferGeometry(),p=[],ix=[];rows.forEach(([y,rx,rz,z=0,f=1])=>{for(let j=0;j<seg;j++){const a=j/seg*TAU,k=1+fold*f*(sin(a*7+y*3)+.6*sin(a*11-y*8));p.push(sin(a)*rx*k,y,cos(a)*rz*k+z)}});
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg;ix.push(a,b,b+seg,a,b+seg,a+seg)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();B.geo(g,null,paint);g.dispose();return o}
function bodyGeometry(cloth,skin,fit='coat'){
  const B=new Build,J=col(cloth),S=col(skin),lum=J[0]*.3+J[1]*.6+J[2]*.1,cream=col(0xefe3cd),trou=col(lum<.08?0x9a8260:0x2e3440),boot=col(0x4a2c1b),gold=col(0xe2ad4a),red=col(0xc2473a);
  for(const s of[-1,1]){tube(B,[[s*.085,.90,0],[s*.10,.68,.012],[s*.11,.47,.03],[s*.115,.30,.01],[s*.12,.16,0]],.105,t=>mix(.105,.068,t)*(1+.05*sin(t*34)),t=>dim(trou,.85+.2*sin(t*34)),[0,0,0],14);
    tube(B,[[s*.12,.30,0],[s*.12,.18,0],[s*.12,.09,.0],[s*.12,.045,0]],.078,t=>.078-.012*sin(t*PI),t=>dim(boot,t<.12?1.5:1),[0,0,0],14);B.geo(new THREE.SphereGeometry(.075,16,10),M(s*.125,.055,.055,0,s*.12,0,.95,.72,1.95),p=>[dim(boot,p[1]<.022?.4:1),[0,0,0]])}
  const GL=col(0x40fff0),PK=col(0xff5cc8);const paint=fit==='stripes'?p=>{const y=p[1];return y<.985?[y<.95?trou:boot,[0,0,0]]:[(y*22)%1<.5&&y<1.40?J:cream,[0,0,0]]}:fit==='hoodie'?p=>{const a=Math.atan2(p[0],p[2]),y=p[1];if(y<.70)return[dim(J,.62+.2*sin(a*60)),[0,0,0]];const k=abs(a)<.75&&y>.74&&y<.95;return[dim(J,(k?.78:.95)+.14*noise(a*4,y*10,2)),[0,0,0]]}:fit==='neon'?p=>{const a=Math.atan2(p[0],p[2]),y=p[1],aa=abs(a);if(y<.665||abs(y-1.18)<.012||abs(aa-1.25)<.05&&y>.7)return[y>1.1||y<.665?GL:PK,[1.5,0,0]];if(aa<.05&&y<1.4)return[GL,[1.2,0,0]];return[dim(col(0x171a2c),.8+.4*noise(a*3,y*9,2)),[0,0,0]]}:p=>{const a=Math.atan2(p[0],p[2]),y=p[1],front=abs(a)<.24+max(0,y-1.1)*.5;let c=front&&y>.99?cream:dim(J,.86+.2*noise(a*3,y*9,2)),fx=[0,0,0];if(abs(abs(a)-(.28+max(0,y-1.1)*.5))<.055||y<.675){c=gold;fx=[.10,0,0]}if(y>.95&&y<1.0){c=boot}return[c,fx]};
  loft(B,[[.65,.235,.18,0,1.6],[.70,.225,.172,0,1.4],[.80,.200,.152,0,1],[.90,.178,.132,0,.7],[.95,.168,.122],[.975,.170,.124],[1.0,.168,.122],[1.08,.176,.124],[1.17,.190,.130],[1.26,.200,.128],[1.33,.198,.115],[1.385,.172,.098,-.004,.4],[1.425,.12,.082,-.008,0],[1.45,.075,.07,-.01,0]],paint,64,.022);
  if(fit==='coat')B.geo(new THREE.BoxGeometry(.055,.05,.02),M(0,.975,.128),gold);if(fit==='hoodie'){tube(B,Array.from({length:21},(_,k)=>{const a=k/20*TAU;return[sin(a)*.125,1.435+.035*cos(a+PI),cos(a)*.105-.03]}),.040,t=>.040+.022*sin(PI*t),dim(J,.9),[0,0,0],12);for(const s of[-1,1])tube(B,[[s*.04,1.40,.105],[s*.045,1.32,.128],[s*.043,1.24,.134]],.006,.007,cream,[0,0,0],6)}if(fit==='coat')for(let i=0;i<4;i++)B.geo(new THREE.SphereGeometry(.0095,8,6),M(0,1.04+i*.072,.130+(i<2?.004:0)-(i>2?.006:0)),gold);
  for(const s of[-1,1])B.geo(new THREE.SphereGeometry(.078,18,12),M(s*.182,1.352,-.004,0,0,s*-.3,1,.86,.95),fit==='neon'?col(0x171a2c):dim(J,.95)); // shoulders
  loft(B,[[1.38,.082,.074,-.014],[1.46,.066,.066,-.012],[1.56,.064,.068,-.010],[1.63,.066,.070,-.012]],S,24);
  // scarf, with tails that stream behind
  if(fit==='hoodie'||fit==='neon')return B.done();
  for(let i=0;i<3;i++)tube(B,Array.from({length:25},(_,k)=>{const a=k/24*TAU;return[sin(a)*(.098-i*.008),1.425+i*.026+.012*sin(a*2+i),cos(a)*(.092-i*.006)-.012]}),.026,t=>.026+.005*sin(t*50),i%2?dim(red,.8):red,[0,0,0],8);
  for(const s of[-1,1]){const o=B.count,N=14;for(let k=0;k<=N;k++){const t=k/N,c=t>.86?cream:(k%4===0?cream:red);for(const e of[-1,1])B.v([s*.045+e*.034+s*t*.06,1.42-t*.40+sin(t*7+s)*.015,-.10-t*.30],[0,.4,-1],c,[0,0,t*t*.11]);if(k){const a=o+k*2;B.quad(a-2,a-1,a+1,a)}}}
  return B.done()}
export function limbGeometry(c,cuff,r0,r1){const B=new Build;tube(B,Array.from({length:9},(_,k)=>[0,k/8,0]),r0,t=>mix(r0,r1,t)*(1+.045*sin(t*26)*(1-t*.4)),t=>cuff&&t>.86?cuff:dim(c,.88+.16*sin(t*26)),[0,0,0],14);return B.done()}
export function handGeometry(skin,s){const B=new Build,S=col(skin);B.geo(new THREE.SphereGeometry(.036,14,10),M(0,.03,0,0,0,0,1.0,1.25,.62),S);
  for(let i=0;i<4;i++){const x=(i-1.5)*.0165;tube(B,[[x,.055,.004],[x,.088,.012],[x,.100,.036],[x,.078,.052],[x,.060,.046]],.0092,.0075,S,[0,0,0],7)}tube(B,[[s*.03,.022,.006],[s*.045,.044,.022],[s*.034,.064,.040]],.0105,.0085,S,[0,0,0],7);return B.done()}

export const STYLES=[['short','Short'],['long','Long'],['curly','Curly'],['bun','Bun'],['none','None']],HATS=[['none','No hat'],['straw','Straw hat'],['cap','Captain’s cap'],['beanie','Beanie'],['phones','Glowing headphones']],FITS=[['coat','Sea coat'],['stripes','Striped shirt'],['hoodie','Hoodie'],['neon','Neon jacket']];
export const DEFAULT={skin:'#b97a52',hair:'#2a1a14',eyes:'#3f8f7a',cloth:'#1f5f8f',style:'short',hat:'straw',fit:'coat'};

export function makeSailor(){
  const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();root.add(body);
  const mat=worldMaterial('plain',{side:THREE.DoubleSide,roughness:.82}),hairM=worldMaterial('plain',{side:THREE.DoubleSide,roughness:.78}),mk=(p,m=mat)=>{const o=new THREE.Mesh(new THREE.BufferGeometry(),m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;p.add(o);return o};
  const torso=mk(body);body.add(head);head.position.set(0,1.628,.012);const inner=new THREE.Group();inner.scale.setScalar(HEAD);head.add(inner);
  const skinM=worldMaterial('plain',{side:THREE.DoubleSide,roughness:.58}),eyeM=worldMaterial('plain',{roughness:.08}),skullM=mk(inner,skinM),eyes=mk(inner,eyeM),lids=mk(inner,skinM),brows=mk(inner,hairM),hair=mk(inner,hairM),hat=mk(inner);inner.position.set(0,0,.0);
  const arms=[-1,1].map(s=>({s,up:mk(body),lo:mk(body),hand:mk(body)}));
  let blink=2,shut=0;lids.position.set(0,EYE[1],EZ);const set=(o,g)=>{o.geometry.dispose();o.geometry=g;o.visible=!!g.attributes.position};
  const api={root,head,ready:false,look:null,
    wear(look){ // skin, hair, eyes, cloth colours; style, hat, fit
      const o=api.look||{},ch=(...k)=>k.some(n=>o[n]!==look[n]);api.look={...look};
      if(ch('skin')){set(skullM,headGeometry(look.skin));set(lids,lidsGeometry(look.skin))}if(ch('eyes'))set(eyes,eyesGeometry(look.eyes));if(ch('hair'))set(brows,browGeometry(look.hair));
      if(ch('hair','style'))look.style==='none'?hair.visible=false:set(hair,HAIR.build(look.style,look.hair));
      if(ch('hat'))look.hat==='none'?hat.visible=false:set(hat,hatGeometry(look.hat));
      if(ch('cloth','skin','fit')){set(torso,bodyGeometry(look.cloth,look.skin,look.fit));const neon=look.fit==='neon',J=col(neon?0x171a2c:look.cloth),cuff=neon?col(0x40fff0):look.fit==='coat'?col(0xe2ad4a):look.fit==='stripes'?col(0xefe3cd):null;for(const a of arms){set(a.up,limbGeometry(J,null,.062,.050));set(a.lo,limbGeometry(J,cuff,.050,.038));set(a.hand,handGeometry(look.skin,-a.s))}}
      api.ready=true;root.visible=true},
    // wheel: centre and radius in sailor space, angle in radians
    pose(t,dt,wheel,ang,speed,yaw,pitch){
      blink-=dt;if(blink<0){blink=2+Math.random()*4;shut=1}shut=max(0,shut-dt*5.5);lids.rotation.x=-.50+1.60*sin(PI*min(1,shut));
      const lean=clamp(speed*.0022,-.03,.09);body.position.y=sin(t*1.6)*.0035;torso.scale.set(1,1,1+.012*sin(t*1.6));body.rotation.set(lean,0,ang*-.05);
      const k=1-Math.exp(-dt*4);head.rotation.order='YXZ';head.rotation.y+=(clamp(yaw,-1.15,1.15)-head.rotation.y)*k;head.rotation.x+=(clamp(pitch,-.45,.4)-lean-head.rotation.x+sin(t*.6)*.02)*k;head.rotation.z+=(ang*.07+sin(t*.43)*.02-head.rotation.z)*k;
      for(const a of arms){const g=clamp(ang,-.75,.75),b=(a.s>0?0:PI)+g,T=V(wheel.x+cos(b)*wheel.r,wheel.y+sin(b)*wheel.r,wheel.z);const S=V(a.s*.198,1.355,0),L1=.27,L2=.25,d=V().subVectors(T,S),wr=d.clone().normalize().multiplyScalar(-.055);const W=T.clone().add(wr);d.subVectors(W,S);let D=min(d.length(),L1+L2-.004);d.normalize();W.copy(S).addScaledVector(d,D);
        const x=(L1*L1-L2*L2+D*D)/(2*D),h=Math.sqrt(max(0,L1*L1-x*x)),pole=V(a.s*.75,-1,-.25);pole.addScaledVector(d,-pole.dot(d)).normalize();const E=S.clone().addScaledVector(d,x).addScaledVector(pole,h);
        const put=(o,A,B)=>{o.position.copy(A);const v=V().subVectors(B,A),l=v.length();o.quaternion.setFromUnitVectors(V(0,1,0),v.divideScalar(l));o.scale.set(1,l,1)};put(a.up,S,E);put(a.lo,E,W);
        const yv=V().subVectors(T,W).normalize(),zv=V(0,-1,.2);zv.addScaledVector(yv,-zv.dot(yv)).normalize();const xv=V().crossVectors(yv,zv);a.hand.position.copy(W).addScaledVector(yv,-.012);a.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xv,yv,zv))}
    }};
  root.visible=false;return api}
