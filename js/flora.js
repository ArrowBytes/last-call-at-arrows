// Procedural models: islands, pillars, arches, trees, mushrooms, crystals, lanterns, the boat
import * as THREE from 'three';
import {Stone,isle,stack,islet,arch} from './rock.js';
import {rng,noise,col,lerpC} from './util.js';
export {rng,noise,col,lerpC};
const fbm=(x,y,z)=>noise(x,y,z)*.6+noise(x*2.1,y*2.1,z*2.1)*.28+noise(x*4.3,y*4.3,z*4.3)*.12;
const TAU=Math.PI*2,{sin,cos,PI,max,min,abs,hypot}=Math,mix=(a,b,t)=>a+(b-a)*t;
const dim=(c,k)=>c.map(v=>v*k);

export class Build{ // collects many small shapes into one mesh
  constructor(){this.p=[];this.n=[];this.c=[];this.f=[];this.u=[];this.i=[];this.tag=0}
  get count(){return this.p.length/3}
  v(p,n,c,fx,u=[this.tag,0]){this.p.push(...p);this.n.push(...n);this.c.push(...c);this.f.push(...fx);this.u.push(...u);return this.count-1}
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  geo(g,m,c,fx=[0,0,0]){ // any three.js geometry; c is a colour or a function of position
    g=g.clone();if(m)g.applyMatrix4(m);const P=g.attributes.position,N=g.attributes.normal,o=this.count,ix=g.index;
    for(let i=0;i<P.count;i++){const p=[P.getX(i),P.getY(i),P.getZ(i)],n=[N.getX(i),N.getY(i),N.getZ(i)];const r=typeof c==='function'?c(p,n):[c,fx];this.v(p,n,r[0],r[1]||fx)}
    if(ix)for(let i=0;i<ix.count;i++)this.i.push(o+ix.getX(i));else for(let i=0;i<P.count;i++)this.i.push(o+i);g.dispose();return this}
  done(){const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',this.p,3);A('normal',this.n,3);A('color',this.c,3);A('fx',this.f,3);A('uv',this.u,2);g.setIndex(this.i);g.computeBoundingSphere();g.boundingSphere.radius+=3;return g}
}
export const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));

let FAR=false; // while true, everything is built in its light, far-away form
export function tube(B,pts,r0,r1,c,fx=[0,0,0],seg=7){
  if(FAR){seg=max(3,seg>>1);const n=pts.length;if(n>5){const e1=r1,f=typeof r1==='function'?r1:t=>mix(r0,e1,t),g=pts.filter((_,i)=>i%2===0||i===n-1);pts=g;r1=f}}
  const n=pts.length,o=B.count,T=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),ref=new THREE.Vector3(.3,.1,1).normalize();
  for(let i=0;i<n;i++){const p=pts[i],q=pts[min(i+1,n-1)],s=pts[max(i-1,0)];T.set(q[0]-s[0],q[1]-s[1],q[2]-s[2]).normalize();a.crossVectors(T,ref).normalize();b.crossVectors(T,a);
    const t=i/(n-1),r=typeof r1==='function'?r1(t):mix(r0,r1,t),C=typeof c==='function'?c(t):c;
    for(let j=0;j<seg;j++){const w=j/seg*TAU,x=cos(w),y=sin(w),nn=[a.x*x+b.x*y,a.y*x+b.y*y,a.z*x+b.z*y];B.v([p[0]+nn[0]*r,p[1]+nn[1]*r,p[2]+nn[2]*r],nn,C,typeof fx==='function'?fx(t):fx)}}
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const A=o+i*seg+j,D=o+i*seg+(j+1)%seg;B.i.push(A,D,D+seg,A,D+seg,A+seg)}
}
const GRASS=col(0x5b8f3c),GRASS2=col(0x2f7f63);
function surface(B,rings,seg,paint){ // closed stack of rings -> smooth rock skin, painted by slope
  const g=new THREE.BufferGeometry(),p=[],ix=[];rings.forEach(r=>r.forEach(v=>p.push(...v)));
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<seg;j++){const a=k*seg+j,b=k*seg+(j+1)%seg;ix.push(a,b+seg,b,a,a+seg,b+seg)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();B.geo(g,null,paint);g.dispose();
}
// ---- foliage cards: many small leaf sprays with normals of the whole crown, so they shade softly
export function crown(L,c,R,n,size,C,C2,glow,r,flat=.7){
  for(let i=0;i<n;i++){const a=r()*TAU,y=r()*1.7-.7,k=Math.sqrt(max(0,1-min(1,y*y))),d=[cos(a)*k,y,sin(a)*k],q=.62+.42*r(),p=[c[0]+d[0]*R*q,c[1]+d[1]*R*flat*q,c[2]+d[2]*R*q];
    const u=new THREE.Vector3(r()-.5,r()-.5,r()-.5).normalize(),w=new THREE.Vector3(...d).add(new THREE.Vector3(r()-.5,r()-.5,r()-.5).multiplyScalar(.9)).normalize();u.cross(w).normalize();const v=new THREE.Vector3().crossVectors(w,u),s=size*(.7+r()*.6);
    const nn=new THREE.Vector3(d[0],d[1]*.8+.35,d[2]).normalize().toArray(),t=r(),K=dim(lerpC(C,C2,t),(.42+.58*max(0,y*.5+.6))*(.75+.4*r())),f=[glow*(t>.55?1:.35)*(.5+r()*.7),0,.05+.02*R];const o=L.count;
    for(const [x,z] of[[-1,-1],[1,-1],[1,1],[-1,1]])L.v([p[0]+u.x*x*s+v.x*z*s,p[1]+u.y*x*s+v.y*z*s,p[2]+u.z*x*s+v.z*z*s],nn,K,f,[(x+1)/4,(z+1)/2]);L.quad(o,o+1,o+2,o+3)}
}
export function strand(L,x,y,z,len,w,C,glow,r,sway=.5){const a=r()*TAU,dx=cos(a)*w,dz=sin(a)*w,o=L.count,K=5,n=[-sin(a)*.5,.7,cos(a)*.5];
  for(let i=0;i<=K;i++){const t=i/K,b=t*t*len*.05,k=dim(C,.6+.6*t),f=[glow*(.25+t*1.0),0,sway*t*t];L.v([x-dx+b,y-len*t,z-dz],n,k,f,[.52,1-t*max(1,len/7)]);L.v([x+dx+b,y-len*t,z+dz],n,k,f,[.98,1-t*max(1,len/7)])}
  for(let i=0;i<K;i++)L.quad(o+i*2,o+i*2+1,o+i*2+3,o+i*2+2)}
const BARK=col(0x4b3a30),PALE=col(0x9a8a86);
export const PAL=[ // leaf, highlight (glows)
  [0x2f8f5a,0x4df0c0],[0x3a7fb0,0x58d8ff],[0x8a55c8,0xc88aff],[0xd0609a,0xff9ad8],[0x4a9a3a,0xb8ff70],[0x1f9a9a,0x40fff0]].map(p=>p.map(col));

function tree(B,L,x,y,z,s,pal,r,lamps=0){ // spreading tree with layered crowns
  const [C,C2]=pal,H=s*(5+r()*2.5),lx=(r()-.5)*s*2.4,lz=(r()-.5)*s*2.4,pts=[];for(let i=0;i<=7;i++){const t=i/7;pts.push([x+lx*t*t+sin(t*5+s)*.25*s,y-.6+H*t,z+lz*t*t+cos(t*4)*.2*s])}
  B.tag=2;tube(B,pts,.55*s,t=>s*(.5*(1-t)**1.5+.16+.35*max(0,.12-t)*6),t=>lerpC(BARK,C2,max(0,noise(t*9,s,1))*.25),t=>[.25*max(0,noise(t*9,s,1)),0,0],12);
  for(let k=0;k<5;k++){const a=k/5*TAU+r()*.6,q=s*(1.1+r()*.6);tube(B,[[x+cos(a)*.2*s,y+.9*s,z+sin(a)*.2*s],[x+cos(a)*.62*s,y+.22*s,z+sin(a)*.62*s],[x+cos(a)*q,y-.35*s,z+sin(a)*q]],.24*s,.06*s,BARK,[0,0,0],7)}
  const top=pts[7],n=4+(r()*3|0);crown(L,[top[0],top[1]+s*.6,top[2]],s*2.5,66,s*.82,C,C2,.55,r);
  for(let i=0;i<n;i++){const a=i/n*TAU+r(),b=pts[4+(i%3)],d=s*(2.3+r()*1.6),e=[b[0]+cos(a)*d,b[1]+s*(.9+r()*1.3),b[2]+sin(a)*d];tube(B,[b,[mix(b[0],e[0],.5),mix(b[1],e[1],.35),mix(b[2],e[2],.5)],e],0.2*s,.07*s,BARK,[0,0,0],7);
    crown(L,[e[0],e[1]+.3*s,e[2]],s*(1.5+r()*.6),40,s*.74,C,C2,.55,r);
    for(let k=0;k<3;k++)strand(L,e[0]+(r()-.5)*s*2,e[1],e[2]+(r()-.5)*s*2,s*(1.2+r()*2),.13*s+.08,C2,.55,r,.25);
    if(i<lamps){B.tag=0;hangLamp(B,e[0],e[1]-.2*s,e[2],s*(1.2+r()*1.4),.5);B.tag=2}}
  B.tag=0;
}
function willow(B,L,x,y,z,s,pal,r,lamps=0){ // great weeping tree of light
  const [C,C2]=pal,H=s*9;const pts=[];for(let i=0;i<=9;i++){const t=i/9;pts.push([x+sin(t*3)*s*.9,y-1+H*t,z+cos(t*2.6)*s*.7])}
  B.tag=2;tube(B,pts,1,t=>s*(1.1*(1-t)**1.4+.3+max(0,.2-t)*4.5),t=>lerpC(PALE,C2,.2+.2*sin(t*20)),t=>[.2+.15*sin(t*20),0,0],18);
  for(let i=0;i<7;i++){const a=i/7*TAU,o=[];for(let k=0;k<=5;k++){const t=k/5;o.push([x+cos(a+t*.5)*s*(.8+3.6*t),y+s*(1.5*(1-t)**2)-.8*t,z+sin(a+t*.5)*s*(.8+3.6*t)])}tube(B,o,.5*s,.05*s,PALE,[.1,0,0],9)}
  const top=pts[9],n=11;for(let i=0;i<n;i++){const a=i/n*TAU+r()*.4,d=s*(4+r()*3.2),b=pts[6+(i%4)],e=[top[0]+cos(a)*d,top[1]+s*(.3+r()*1.4),top[2]+sin(a)*d];tube(B,[b,[mix(b[0],e[0],.45),e[1]+s*.7,mix(b[2],e[2],.45)],e],.34*s,.08*s,PALE,[.15,0,0],9);
    crown(L,[mix(b[0],e[0],.75),e[1]+s*.7,mix(b[2],e[2],.75)],s*2.5,48,s*.92,C,C2,.7,r,.45);
    for(let k=0;k<15;k++){const t=.35+r()*.75;strand(L,mix(top[0],e[0],t)+(r()-.5)*s*1.8,e[1]+s*.2,mix(top[2],e[2],t)+(r()-.5)*s*1.8,s*(3+r()*4.8),.13*s+.05,lerpC(C,C2,r()),1,r,.5)}
    if(i<lamps){B.tag=0;hangLamp(B,e[0],e[1],e[2],s*(2+r()*3),.62);B.tag=2}}
  B.tag=0;
  crown(L,[top[0],top[1]+s,top[2]],s*3.4,56,s*1.2,C,C2,.7,r,.5);
}
export function mushroom(B,x,y,z,s,C,C2,r){const H=s*(2.2+r()*2.4),lx=(r()-.5)*s,pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push([x+lx*t*t,y-.4+H*t,z])}tube(B,pts,.3*s,t=>s*(.17+.2*(1-t)**3),lerpC(PALE,C2,.3),t=>[.12+t*.35,0,0],16);
  const R=s*(1.3+r()*.6),g=new THREE.LatheGeometry([[0,.95],[.18,.94],[.35,.89],[.54,.78],[.7,.62],[.83,.44],[.93,.24],[.985,.10],[1,.02],[1.0,-.04],[.97,-.08],[.86,0],[.7,.08],[.5,.13],[.35,.16],[.1,.12]].map(q=>new THREE.Vector2(q[0]*R,q[1]*R*.62)).reverse(),FAR?12:56);B.tag=3;
  B.geo(g,M(x+lx,y-.45+H,z,(r()-.5)*.2,0,(r()-.5)*.2),(p,n)=>{const d=hypot(p[0]-x-lx,p[2]-z)/R,sp=noise(p[0]*2/s,p[1]*2/s,p[2]*2/s);return n[1]<0?[dim(C2,.72+.28*sin(Math.atan2(p[2]-z,p[0]-x-lx)*28)),[1.0,0,0]]:sp>.35?[lerpC(C,C2,.8),[1,0,0]]:[lerpC(C,C2,d*.35),[.16+d*d*.4,0,0]]});B.tag=0}
export function crystal(B,x,y,z,s,C,r,n=6){B.tag=1;for(let i=0;i<n;i++){const h=s*(1+r()*2.6),g=new THREE.CylinderGeometry(.02,s*(.2+r()*.2),h,6,3).toNonIndexed();g.computeVertexNormals();const a=r()*TAU,t=.1+r()*.6;B.geo(g,M(x+cos(a)*s*.35*i/n*2,y+h*.38,z+sin(a)*s*.35*i/n*2,sin(a)*t,0,-cos(a)*t),p=>[lerpC(C,[1,1,1],min(.5,max(0,(p[1]-y)/h*.4))),[.30+.6*max(0,(p[1]-y)/h),0,0]])}B.tag=0}
export function fern(B,x,y,z,s,C,r){ // spiral fern, with a frill of leaflets up the stem
  const a=r()*TAU,pts=[],N=60;for(let i=0;i<=N;i++){const t=i/N;if(t<.5){const k=t*2;pts.push([x+cos(a)*s*.5*k*k,y-.2+s*2.4*k,z+sin(a)*s*.5*k*k])}else{const k=(t-.5)*2,w=PI-k*TAU*1.6,q=s*.62*(1-k*.85),cx=.5*s+s*.62;const u=cx+cos(w)*q,v=2.4*s+sin(w)*q;pts.push([x+cos(a)*u,y-.2+v,z+sin(a)*u])}}
  tube(B,pts,.13*s,.03*s,t=>lerpC(GRASS2,C,t),t=>[.1+t*1.1,0,.1*t],10);
  if(!FAR)for(let i=6;i<N-4;i++)for(const e of[-1,1]){const t=i/N,p=pts[i],q=pts[i+1],l=s*.42*sin(PI*min(1,t*1.15))**.7*(1-t*.55),d=[-sin(a)*e*l,l*.25,cos(a)*e*l],w=.035*s,o=B.count,c=lerpC(GRASS,C,t),k=[(.15+t*.8),0,.1*t],nn=[cos(a)*.5,.8,sin(a)*.5],ux=(q[0]-p[0]),uy=(q[1]-p[1]),uz=(q[2]-p[2]),ul=hypot(ux,uy,uz)||1;
    B.v(p,nn,dim(c,.7),k);B.v([p[0]+d[0]*.5+ux/ul*w,p[1]+d[1]*.6+uy/ul*w,p[2]+d[2]*.5+uz/ul*w],nn,c,k);B.v([p[0]+d[0],p[1]+d[1]*.4,p[2]+d[2]],nn,c,k);B.v([p[0]+d[0]*.5-ux/ul*w,p[1]+d[1]*.6-uy/ul*w,p[2]+d[2]*.5-uz/ul*w],nn,c,k);B.quad(o,o+1,o+2,o+3)}}
const PAPER=col(0xffa63c),HOT=col(0xffd58a),WOOD=col(0x7a4c2c),DARK=col(0x3a2519);
const BODY=[[.30,-.52],[.46,-.40],[.56,-.12],[.56,.16],[.46,.42],[.30,.54]].map(q=>new THREE.Vector2(...q));
export function lampBody(B,x,y,z,s,round=1){const g=new THREE.LatheGeometry(BODY.map(v=>new THREE.Vector2(v.x,v.y*1.15*round)),FAR?6:14);B.geo(g,M(x,y,z,0,0,0,s),p=>{const k=(p[1]-y)/s,rib=.86+.14*cos(k*34);return[dim(lerpC(HOT,PAPER,min(1,abs(k+.12)*1.9)),rib),[0,1,0]]});
  const c=new THREE.CylinderGeometry(.32,.32,.1,FAR?5:12);B.geo(c,M(x,y+.62*s*round,z,0,0,0,s),DARK);B.geo(c,M(x,y-.6*s*round,z,0,0,0,s),DARK)}
export function hangLamp(B,x,y,z,len,s){tube(B,[[x,y,z],[x,y-len/2,z],[x,y-len+.6*s,z]],.025,.025,DARK,[0,0,0],4);lampBody(B,x,y-len,z,s);tube(B,[[x,y-len-.65*s,z],[x,y-len-1.3*s,z]],.03*s,.05*s,PAPER,[0,.35,0],4)}
function pavilion(B,x,y,z,s,r){ // small stilt house with a swept roof
  const box=new THREE.BoxGeometry(1,1,1);B.geo(box,M(x,y+1.5*s,z,0,0,0,7*s,.25*s,7*s),WOOD);
  for(const i of[-1,1])for(const j of[-1,1]){B.geo(new THREE.CylinderGeometry(.14*s,.17*s,8*s,8),M(x+i*3*s,y+1.6*s,z+j*3*s),DARK);hangLamp(B,x+i*4.3*s,y+5.75*s,z+j*4.3*s,1.1*s,.62*s)}
  for(const [i,j,w,d] of[[0,3.2,6.4,.1],[0,-3.2,6.4,.1],[3.2,0,.1,6.4]])for(const h of[2.2,2.8])B.geo(box,M(x+i*s,y+h*s,z+j*s,0,0,0,w*s,.1*s,d*s),WOOD);
  for(const [R,Y,h] of[[5.2,5.3,2.1],[3,7.1,2]]){const N=FAR?3:6,seg=FAR?16:32,rings=[];for(let k=0;k<=N;k++){const t=k/N,q=[];for(let j=0;j<seg;j++){const a=j/seg*TAU+PI/4,sq=1/max(abs(cos(a)),abs(sin(a))),cor=(sq-1)/.414,rr=mix(R,.5,t)*mix(1,sq,.95-.2*t)*.86;q.push([x+cos(a)*rr*s,y+(Y+h*t**1.7+cor**3*.75*(1-t)**2)*s,z+sin(a)*rr*s])}rings.push(q)}
    surface(B,rings,seg,(p,n)=>[lerpC(col(0x27474a),col(0x3f7a70),.5+.5*sin((p[0]+p[2])*5)),[0,0,0]]);surface(B,rings.map(r=>r.map(v=>[v[0],v[1]-.14*s,v[2]])).reverse(),seg,()=>[DARK,[0,0,0]])}
  B.geo(new THREE.SphereGeometry(.4*s,12,8),M(x,y+9.4*s,z),PAPER,[0,.8,0]);lampBody(B,x,y+4*s,z,1.1*s);
}
export function rope(B,a,b,sag,n,s){const P=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)];tube(B,Array.from({length:17},(_,i)=>P(i/16)),.035,.035,DARK,[0,0,0],4);for(let i=1;i<=n;i++){const p=P(i/(n+1));lampBody(B,p[0],p[1]-.75*s,p[2],s)}}
function vines(L,ring,r,n,C,glow,lo,hi){for(let i=0;i<n;i++){const p=ring(r()*TAU);strand(L,p[0],p[1],p[2],lo+r()*(hi-lo),.16+r()*.2,C,glow,r,.6)}}

function grass(B,L,edge,ht,r,n,fl,k,p,floor){ // tufts and small glowing flowers
  if(FAR)B=L=new Build;
  const spot=()=>{for(let i=0;i<8;i++){const a=r()*TAU,d=Math.sqrt(r())*edge(a)*k,x=cos(a)*d,z=sin(a)*d,y=ht(x,z);if(y>floor)return[x,y,z]}return null};
  for(let i=0;i<n;i++){const s=spot();if(!s)continue;for(let j=0;j<3;j++)strand(L,s[0]+(r()-.5)*.7,s[1]-.1,s[2]+(r()-.5)*.7,-(.7+r()*1.1),.05+r()*.05,lerpC(GRASS,p[1],r()*.45),.22,r,.22)}
  for(let i=0;i<fl;i++){const s=spot();if(!s)continue;const h=.5+r()*.8,[x,y,z]=s,c=i%3?p[1]:[1,.75,.4];tube(B,[[x,y-.1,z],[x+.06,y+h*.6,z],[x+.1,y+h,z]],.025,.015,GRASS,[0,0,0],4);for(let j=0;j<5;j++){const w=j/5*TAU;B.geo(new THREE.SphereGeometry(.10,6,4),M(x+.1+cos(w)*.11,y+h+.03,z+sin(w)*.11,0,-w,.5,1.1,.35,.75),c,[.55,0,0])}B.geo(new THREE.SphereGeometry(.055,6,5),M(x+.1,y+h+.05,z),[1,.9,.5],[.9,0,0])}}
export function spiritFish(){const B=new Build,n=18,seg=12,o=B.count,C=col(0x2fb6d8),G=col(0x9ffff0);for(let i=0;i<=n;i++){const t=i/n,w=sin(PI*t**.62)**.8*.30*(1-t*.35)+.012,h=w*1.25;for(let j=0;j<seg;j++){const a=j/seg*TAU,x=cos(a),y=sin(a),s=(i+j)%2;B.v([x*w,y*h,mix(-1.1,1.0,t)],[x,y,0],y<-.3?col(0xe8fbff):lerpC(C,G,s*.5+max(0,y)*.2),[s?.85:.25,0,0])}}
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=o+i*seg+j,b=o+i*seg+(j+1)%seg;B.i.push(a,b+seg,b,a,a+seg,b+seg)}
  const fin=(a,b,c)=>{const k=B.count;[a,b,c].forEach((p,i)=>B.v(p,[0,1,.2],G,[i?1:.4,0,0]));B.i.push(k,k+1,k+2)};fin([0,0,.9],[0,.62,1.65],[0,.06,1.25]);fin([0,0,.9],[0,-.55,1.6],[0,.06,1.25]);fin([0,.3,-.35],[0,.78,.25],[0,.24,.45]);for(const s of[-1,1])fin([s*.2,-.05,-.4],[s*.85,-.15,.15],[s*.2,-.05,.05]);return B.done()}

// ---- the catalogue. rad / feet: what the boat bumps into (none for things in the sky)
export async function makeCatalogue(lite,progress=()=>{},more){
  const cat={},jobs=[],add=(k,tone,vein,fn)=>jobs.push(()=>{const B=new Build,L=new Build,S=new Stone(tone,vein),o=fn(B,L,S)||{},e={solid:null,leaf:null,stone:null,...o};if(B.count){FAR=true;const b=new Build;fn(b,new Build,new Stone(tone,vein));FAR=false;e.solid=[B.done(),b.done()]}
    if(L.count){const g=L.done(),ix=g.index.array;e.leaf=[g,...[2,4].map(k=>{const h=[];for(let i=0;i<ix.length;i+=6*k)for(let j=0;j<6;j++)h.push(ix[i+j]);const f=new THREE.BufferGeometry();for(const n in g.attributes)f.setAttribute(n,g.attributes[n]);f.setIndex(h);f.boundingSphere=g.boundingSphere;return f})]}
    if(S.parts.length)e.stone=[S.build(lite?.6:1),S.build(1/3),S.build(1/6)];(cat[k]=cat[k]||[]).push(e)});
  const inside=(e,r,k=.72)=>{const a=r()*TAU,d=Math.sqrt(r())*e(a)*k;return[cos(a)*d,sin(a)*d]};
  const scatter=(S,r,n,R,y,s0,s1,seed)=>{for(let i=0;i<n;i++){const a=r()*TAU,d=R*(.92+r()*.45),s=s0+r()*r()*(s1-s0);S.boulder(cos(a)*d,y+s*(.1+r()*.25),sin(a)*d,s,seed*31+i)}};
  [[17,1,0,1.35,3],[24,2,1,1.2,0],[13,3,3,1.6,2],[30,4,5,1.0,1],[20,5,2,1.4,4]].forEach(([R,sd,pi,dp,tone])=>add('isle',tone,pi,(B,L,S)=>{const r=rng(sd*991),p=PAL[pi],{ht,edge}=isle(S,R,sd*3.7,dp);
    const n=3+R*.13|0;for(let i=0;i<n;i++){const [x,z]=inside(edge,r);tree(B,L,x,ht(x,z),z,.75+r()*.75,i%3?p:PAL[(pi+2)%6],r,i<2?2:0)}
    if(R>22)willow(B,L,0,ht(0,0),0,1.15,p,r,4);
    for(let i=0;i<4;i++){const [x,z]=inside(edge,r,.85);r()<.5?mushroom(B,x,ht(x,z),z,.7+r()*.8,p[0],p[1],r):fern(B,x,ht(x,z),z,.8+r(),p[1],r)}
    for(let i=0;i<16;i++){const [x,z]=inside(edge,r,.93);crown(L,[x,ht(x,z)+.2,z],1.1+r(),12,.62,GRASS,p[1],.35,r,.5)}
    vines(L,a=>[cos(a)*edge(a)*.97,-.3,sin(a)*edge(a)*.97],r,46,lerpC(p[0],p[1],.4),.6,3,R*.75);
    grass(B,L,edge,ht,r,190,26,.92,p,-9);
    for(let i=0;i<13;i++){const w=r()*TAU,d=edge(w)*(.75+r()*.65),s=.5+r()*r()*2.8;S.boulder(cos(w)*d,-R*(.25+r()*.75),sin(w)*d,s,sd*50+i,.8+r()*.8)}
    const a=r()*TAU;for(let i=0;i<4;i++){const [x,z]=inside(edge,r,.9);crystal(B,x,ht(x,z),z,.8,p[1],r,5)}
    return{R,low:-R*dp*1.5-3,fall:R>15?[cos(a)*edge(a)*.97,-.1,sin(a)*edge(a)*.97,a]:null}}));
  // sea stacks: towers, leaning pairs, families of three
  const stacks=[
    [0,1,[[9,58,{lean:.03}]],7],[1,0,[[12,84,{taper:.42}],[5.5,34,{x:14,z:6,lean:.05}]],10],[2,4,[[7,40,{lean:.12,taper:.2}],[4.6,24,{x:-9,z:5,lean:-.08}]],12],
    [3,3,[[14,62,{belly:.2}]],9],[4,2,[[6,50,{taper:.5}],[5,36,{x:10,z:-4,taper:.45}],[3.6,22,{x:-7,z:7,taper:.4}]],14],[0,5,[[8,30,{sx:1.5,taper:.05,belly:.06}]],10]];
  stacks.forEach(([tone,pi,list,nb],si)=>add('pillar',tone,pi,(B,L,S)=>{const r=rng(si*77+11),p=PAL[pi],feet=[];list.forEach(([R,H,o],k)=>{const sd=si*2.3+k*4.1+1.7,T=stack(S,R,H,sd,o),[tx,ty,tz]=T.top,big=R>6;feet.push([o.x||0,o.z||0,R*1.12*max(o.sx||1,1)**.6]);
      for(let i=0;i<(big?4:2);i++){const a=r()*TAU,d=R*.40*r();tree(B,L,tx+cos(a)*d,ty-.7,tz+sin(a)*d,(big?.8:.6)+r()*.55,p,r,i<1?2:0)}
      for(let i=0;i<(big?36:14);i++){const a=r()*TAU,y=6+r()*(H-8),q=T.at(a,y);crown(L,[q.x,y+.4,q.z],1.1+r()*1.5,15,.72,i%4?PAL[0][0]:p[0],p[1],.4,r,.6);if(i%3===0)strand(L,q.x+cos(a)*.8,y,q.z+sin(a)*.8,4+r()*11,.35,p[0],.6,r,.4)}
      for(let i=0;i<3;i++)crystal(B,(o.x||0)+cos(i*2.1)*R*1.15,.2,(o.z||0)+sin(i*2.1)*R*1.15,1.1,p[1],r,6)});
    scatter(S,r,nb,list[0][0]*1.35,-.3,.7,3,si+3);return{feet}}));
  // cliffs: long walls with a broken crest
  [[1,1,34,9,34],[2,4,26,8,46],[0,0,40,10,26]].forEach(([tone,pi,W,D,H],ci)=>add('cliff',tone,pi,(B,L,S)=>{const r=rng(ci*91+4),p=PAL[pi],sd=ci*5.7+2,crest=x=>.55+.5*(.5+.5*noise(x*.055+sd,sd,1))+.22*noise(x*.16,sd,4),T=stack(S,D,H,sd,{sx:W/D,taper:.16,belly:.05,cols:300,crest}),feet=[];
    for(let i=-3;i<=3;i++)feet.push([i/3*(W-D*.55),0,D*1.12*(1-.10*abs(i))]);
    for(let i=0;i<9;i++){const x=(r()-.5)*W*1.35,z=(r()-.5)*D*.7;tree(B,L,x,(H+D*.2)*crest(x)-.8,z,.8+r()*.9,i%3?p:PAL[(pi+2)%6],r,i<3?2:0)}
    for(let i=0;i<60;i++){const a=r()*TAU,y=5+r()*(H-7),q=T.at(a,y),Y=y*crest(q.x);crown(L,[q.x,Y+.4,q.z],1.1+r()*1.6,15,.74,i%4?PAL[0][0]:p[0],p[1],.4,r,.6);if(i%3===0)strand(L,q.x+cos(a)*.7,Y,q.z+sin(a)*.7,4+r()*9,.35,p[1],.6,r,.4)}
    for(let i=0;i<20;i++){const a=r()*TAU,s=.7+r()*r()*2.6;S.boulder(cos(a)*W*1.12,-.2+s*.2,sin(a)*D*1.35,s,ci*70+i)}
    for(let i=0;i<5;i++){const a=r()*TAU;crystal(B,cos(a)*W*1.05,.1,sin(a)*D*1.2,1.3,p[1],r,7)}return{feet}}));
  [[13,3,1,0,0],[17,4,2,2,4],[11,2.4,3,3,2],[15,3.4,4,4,3]].forEach(([R,h,sd,pi,tone])=>add('islet',tone,pi,(B,L,S)=>{const r=rng(sd*313),p=PAL[pi],{ht,edge}=islet(S,R,h,sd*5.1);
    for(let i=0;i<4;i++){const [x,z]=inside(edge,r,.45);tree(B,L,x,ht(x,z),z,.9+r()*.8,i%2?p:PAL[(pi+1)%6],r,2)}
    for(let i=0;i<7;i++){const [x,z]=inside(edge,r,.68),y=ht(x,z);if(y>.3)[()=>mushroom(B,x,y,z,.6+r()*.7,p[0],p[1],r),()=>fern(B,x,y,z,.8+r()*.8,p[1],r),()=>crystal(B,x,y,z,.7,p[1],r,5)][i%3]()}
    for(let i=0;i<18;i++){const [x,z]=inside(edge,r,.66),y=ht(x,z);if(y>.3)crown(L,[x,y+.2,z],1+r()*.8,12,.56,GRASS,p[1],.4,r,.5)}grass(B,L,edge,ht,r,210,30,.72,p,.45);
    scatter(S,r,13,R*.74,.1,.5,2.2,sd+20);return{rad:R*.86}}));
  [2,3,1].forEach((pi,i)=>add('willow',[4,2,1][i],pi,(B,L,S)=>{const r=rng(i*57+5),p=PAL[pi],{ht,edge}=islet(S,13,2.6,i*3+1);willow(B,L,0,ht(0,0),0,2.1+i*.3,p,r,6);
    for(let k=0;k<20;k++){const [x,z]=inside(edge,r,.64),y=ht(x,z);if(y>.3)k%4?crown(L,[x,y+.2,z],1.1,12,.56,GRASS2,p[1],.6,r,.5):mushroom(B,x,y,z,.45+r()*.5,p[0],p[1],r)}grass(B,L,edge,ht,r,190,34,.70,p,.45);scatter(S,r,11,9.6,.1,.5,1.9,i+40);return{rad:11.2}}));
  [[24,33,1,1,1,0],[30,42,2,0,0,.18],[21,26,3,4,2,-.25]].forEach(([W,H,sd,pi,tone,skew])=>add('arch',tone,pi,(B,L,S)=>{const r=rng(sd*31),p=PAL[pi],Y=t=>(sin(PI*t)**.8)*H*(1+skew*(t-.5))-6;arch(S,W,H,sd*4,skew);
    for(let i=0;i<40;i++){const t=.12+r()*.76,x=-cos(PI*t)*W,y=Y(t),z=(r()-.5)*7;crown(L,[x,y+4.6,z],1.6+r()*1.5,17,.82,i%3?PAL[0][0]:p[0],p[1],.45,r,.6);if(i%2)strand(L,x,y-3,z,4+r()*11,.3,p[1],.8,r,.7)}
    for(let i=0;i<7;i++){const t=.27+i*.077;hangLamp(B,-cos(PI*t)*W,Y(t)-3.4,(r()-.5)*4,3+r()*6,1)}
    for(const s of[-1,1])for(let i=0;i<8;i++){const a=r()*TAU,q=.6+r()*r()*2.4,x=s*W+cos(a)*9.5;if(abs(x)<W-10)continue;S.boulder(x,q*.2-.2,sin(a)*10.5,q,sd*60+i+s*9)}
    return{span:[W,H,skew],feet:[[-W,0,8.6],[W,0,8.6]]}}));
  [0,1,2].forEach(i=>add('reef',[4,1,2][i],[2,5,3][i],(B,L,S)=>{const r=rng(i*71+9),p=PAL[[5,3,1][i]],q=PAL[[2,5,3][i]],{ht,edge}=islet(S,10+i*2,1.7,i*7+2);
    for(let k=0;k<4;k++){const [x,z]=inside(edge,r,.5);mushroom(B,x,ht(x,z),z,1.5+r()*2.4,k%2?p[0]:q[0],k%2?p[1]:q[1],r)}
    for(let k=0;k<7;k++){const [x,z]=inside(edge,r,.72);crystal(B,x,max(0,ht(x,z)),z,1+r()*1.3,k%2?p[1]:q[1],r,7)}
    for(let k=0;k<6;k++){const [x,z]=inside(edge,r,.68);fern(B,x,ht(x,z),z,1.2+r()*1.6,q[1],r)}grass(B,L,edge,ht,r,110,20,.72,q,.3);scatter(S,r,10,(10+i*2)*.78,.1,.4,1.8,i+60);return{rad:(10+i*2)*.88}}));
  add('house',0,0,(B,L)=>{const r=rng(5);pavilion(B,0,0,0,1.15,r);for(let i=0;i<5;i++)B.geo(new THREE.BoxGeometry(1.8,.14,1.5),M(0,1.5-i*.12,4.9+i*1.7,.07),WOOD);
    const pole=(x,z,h)=>B.geo(new THREE.CylinderGeometry(.1,.14,h+4,7),M(x,h/2-2,z),DARK);pole(12,3,5.4);pole(-12,5,5.2);rope(B,[4.4,6.2,4],[12,5.3,3],1,3,.55);rope(B,[-4.4,6.2,4],[-12,5.1,5],1,3,.55);return{rad:6.4}});
  [[26,5],[34,7]].forEach(([w,n])=>add('string',0,0,B=>{const pole=x=>{B.geo(new THREE.CylinderGeometry(.13,.2,13,8),M(x,2.8,0),DARK);B.geo(new THREE.BoxGeometry(2.4,.16,.16),M(x,8.4,0),WOOD);hangLamp(B,x+(x>0?1:-1),8.4,0,1.2,.6)};pole(-w/2);pole(w/2);rope(B,[-w/2,8.9,0],[w/2,8.9,0],1.7,n,.72);return{feet:[[-w/2,0,.7],[w/2,0,.7]]}}));
  [0,1,2].forEach(i=>add('lily',0,0,B=>{const r=rng(i+40),p=PAL[[3,2,5][i]];for(let k=0;k<7;k++){const a=r()*TAU,d=r()*9,s=.9+r()*1.9,g=new THREE.CircleGeometry(s,20,.35,TAU-.7);B.geo(g,M(cos(a)*d,.16+k*.012,sin(a)*d,-PI/2,0,r()*TAU),q=>{const e=hypot(q[0]-cos(a)*d,q[2]-sin(a)*d)/s;return[lerpC(col(0x1c6a4a),p[1],e**5*.8),[.05+e**6*.45,0,0]]});
      if(k%2===0)for(let l=0;l<3;l++)for(let j=0;j<8;j++){const w=j/8*TAU+l*.4,t=.35+l*.33,S=.62-l*.08,q=new THREE.SphereGeometry(.5,7,5);B.geo(q,new THREE.Matrix4().makeTranslation(cos(a)*d,.28,sin(a)*d).multiply(M(0,0,0,0,w,0)).multiply(M(0,0,0,0,0,-(1.35-t))).multiply(M(0,.5*S,0,0,0,0,.18,S,.36)),v=>[lerpC(p[1],[1,1,1],max(0,.5-(v[1]-.2)*.7)),[.3,0,0]])}}return{}}));
  more?.(add);let n=0;for(const j of jobs){j();progress(++n/jobs.length);await new Promise(r=>setTimeout(r))}
  return cat;
}
export function waterLantern(){const B=new Build;B.geo(new THREE.CylinderGeometry(.62,.5,.16,16),M(0,.1,0),WOOD);for(let l=0;l<2;l++)for(let j=0;j<9;j++)B.geo(new THREE.SphereGeometry(.5,7,5),M(0,.16,0,0,j/9*TAU+l*.35,0).multiply(M(0,0,0,0,0,-(1.12-l*.38))).multiply(M(0,.42,0,0,0,0,.1,.78,.4)),lerpC(col(0xffb0b8),PAPER,l*.4),[0,.22,0]);lampBody(B,0,.82,0,.66);return B.done()}
export function skyLantern(){const B=new Build,g=new THREE.LatheGeometry([[.42,-.85],[.6,-.3],[.74,.3],[.66,.72],[.36,.95],[0,1.0]].map(q=>new THREE.Vector2(...q)),14);B.geo(g,null,p=>[lerpC(HOT,PAPER,min(1,max(0,(p[1]+.85)*.75))),[0,1.05-max(0,p[1])*.35,0]]);return B.done()}
export function jelly(){const B=new Build,g=new THREE.SphereGeometry(1.5,26,12,0,TAU,0,PI*.56);B.geo(g,M(0,0,0,0,0,0,1,.85,1),[1,1,1]);
  for(let i=0;i<10;i++){const a=i/10*TAU,l=3.5+(i*37%10)*.45,o=B.count,q=i%2?1.15:.5;for(let k=0;k<=9;k++){const t=k/9;for(const s of[-1,1])B.v([cos(a)*q-sin(a)*s*.11*(1-t*.7),-.1-l*t,sin(a)*q+cos(a)*s*.11*(1-t*.7)],[cos(a),0,sin(a)],[1,1,1],[0,0,0],[.35+.65*t,t])}for(let k=0;k<9;k++)B.quad(o+k*2,o+k*2+1,o+k*2+3,o+k*2+2)}
  const c=B.done();for(let i=0;i<g.attributes.position.count;i++)c.attributes.uv.setXY(i,.15,0);return c}
export function manta(){const B=new Build,X=22,Z=8;for(let j=0;j<=Z;j++)for(let i=0;i<=X;i++){const x=(i/X*2-1),a=abs(x),z0=-1.6+a*1.9+a*a*.6,z1=1.5+a*.9-(1-a)**4*-.6,z=mix(z0,max(z0+.02,mix(z1,z0,a**2.2)),j/Z);B.v([x*4.2,.32*(1-a)**1.5*sin(PI*j/Z),z*1.5],[x*.3,1,0],[1,1,1],[0,0,0],[min(1,a**3+(j===0||j===Z?.7:0)+max(0,noise(x*6,j*.7,3))*.8),0])}
  for(let j=0;j<Z;j++)for(let i=0;i<X;i++){const a=j*(X+1)+i;B.quad(a,a+1,a+X+2,a+X+1)}const o=B.count;for(let k=0;k<=12;k++)for(const s of[-1,1])B.v([s*.07*(1-k/12),0,2.4+k*.5],[0,1,0],[1,1,1],[0,0,0],[k/12,0]);for(let k=0;k<12;k++)B.quad(o+k*2,o+k*2+1,o+k*2+3,o+k*2+2);const g=B.done();g.computeVertexNormals();return g}

export function leafTexture(){ // left half: leaf spray, right half: hanging strand
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=rng(8);
  const leaf=(x,y,a,l,w)=>{g.save();g.translate(x,y);g.rotate(a);const v=150+r()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.5,-w,l,0);g.quadraticCurveTo(l*.5,w,0,0);g.fill();g.strokeStyle=`rgba(255,255,255,.5)`;g.lineWidth=1.5;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()};
  g.save();g.beginPath();g.rect(0,0,254,512);g.clip();g.translate(0,0);g.scale(.5,1);for(let i=0;i<95;i++){const a=r()*TAU,d=Math.sqrt(r())*165;leaf(254+cos(a)*d,256+sin(a)*d,a+(r()-.5)*1.7,62+r()*34,17+r()*8)}g.restore();
  g.save();g.beginPath();g.rect(258,0,254,512);g.clip();g.fillStyle='#ddd';g.fillRect(380,0,10,512);for(let i=0;i<34;i++){const y=i*15.06,s=i%2?1:-1;for(const o of[-512,0,512])leaf(385,y+o,s>0?.55:PI-.55,96+(i*29%23),17)}g.restore();
  const d=g.getImageData(0,0,512,512),a=new Uint8Array(d.data);for(let i=0;i<a.length;i+=4)if(a[i+3]<8)a[i]=a[i+1]=a[i+2]=200;
  const t=new THREE.DataTexture(a,512,512);t.colorSpace=THREE.SRGBColorSpace;t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
}
