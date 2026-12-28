// The boat: overlapping planks, ribs, rivets, a carved prow, a woven canopy, a ship's wheel. Bow points to -z.
import * as THREE from 'three';
import {Build,M,tube,col,lerpC,noise,rng,lampBody,hangLamp,strand} from './flora.js';
import {worldMaterial} from './shaders.js';
const {sin,cos,PI,min,max,abs,hypot}=Math,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,dim=(c,k)=>c.map(v=>v*k);
export const L0=-4.7,L1=4.3;
export const WHEEL={x:0,y:1.50,z:2.80,r:.33},SAILOR={x:0,y:.40,z:3.20};
const DARK=col(0x3a2519),BRASS=col(0xd9a441),ROPE=col(0xc8a774),PAPER=col(0xffa63c),TEAL0=col(0x1d5f66),RED=col(0xb8433a);
const wd=t=>1.3*max(0,sin(PI*min(1,max(0,t))))**.55,sheer=t=>.62+1.25*max(0,.32-t)**1.7*6+.75*max(0,t-.74)**1.6*8,keel=t=>-.48+max(0,.2-t)**1.6*14+max(0,t-.85)**1.6*14;
const pt=(t,q,off=0)=>{const w=max(.03,wd(t)-off),a=(q*2-1)*PI/2,k=sin(a),y0=min(keel(t)+off,sheer(t)-.05),y=mix(sheer(t),y0,cos(a)**.75);return[k*w*(1-.12*cos(a)),y,mix(L0,L1,t)]};
function sheet(B,rows,paint,flip){const g=new THREE.BufferGeometry(),p=[],ix=[],n=rows[0].length;rows.forEach(r=>r.forEach(v=>p.push(...v)));for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;flip?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();B.geo(g,null,paint);g.dispose()}
export const SHAPES=[['fern','Riverboat'],['dragon','Dragon boat'],['swan','Swan'],['moon','Moon boat']],SAILS=[['none','No sail'],['cloth','Cloth sail'],['moth','Glowing moth sail']];
export const BOAT={shape:'fern',paint:'#8a5c36',neon:'#5ff0dc',canopy:'#d8a558',sail:'none',sailC:'#ff8fc8'};
const ratio=(c,a)=>c.map((v,i)=>v/a[i]);
export function makeBoat(first=BOAT){
  const root=new THREE.Group();let live={};
  root.refit=cfg=>{if(JSON.stringify(cfg)===JSON.stringify(live))return;live={...cfg};const g=build(cfg);for(const k of['hull','deck','cloth','rudder']){const o=root[k];o.geometry.dispose();o.visible=g[k].count>0;o.geometry=g[k].count?g[k].done():new THREE.BufferGeometry();if(g[k].count){const L=ratio(col(cfg.lamp||'#ffa63c'),PAPER),f=o.geometry.attributes.fx,c=o.geometry.attributes.color;for(let i=0;i<f.count;i++)if(f.getY(i)>.1)c.setXYZ(i,c.getX(i)*L[0],c.getY(i)*L[1],c.getZ(i)*L[2])}}};
  const hullM=worldMaterial('hull',{side:THREE.DoubleSide,roughness:.62}),wood=worldMaterial('wood',{side:THREE.DoubleSide,roughness:.68}),cloth=worldMaterial('plain',{side:THREE.DoubleSide,roughness:.8}),mk=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;root.add(o);return o},E=()=>new THREE.BufferGeometry();
  root.hull=mk(E(),hullM);root.deck=mk(E(),wood);root.cloth=mk(E(),cloth);root.wheel=mk(wheel().done(),wood);root.wheel.position.set(WHEEL.x,WHEEL.y,WHEEL.z-.03);root.rudder=mk(E(),hullM);root.rudder.position.set(0,.55,4.47);root.refit(first);
  root.bow=[0,1.75,-5.66];return root;
}
const WOODS=[0x9a6438,0x85532d,0xab7443,0x7a4a28,0x94603a].map(col);
function prow(B,shape,hp,INLAY){ // everything at the front that is not the plain fern stem
  const neck=(P,r0,r1,c,fx)=>tube(B,P,r0,r1,c,fx,14),curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  if(shape==='dragon'){const D=lerpC(hp[2],hp[3],.4),P=curve(26,t=>[0,mix(-.42,2.55,t**.85),mix(-3.55,-5.0,sin(t*PI*.5))-.35*sin(t*PI*1.25)*t]),e=P.at(-1);neck(P,.13,t=>.135-.035*t,t=>dim(D,.75+.4*abs(sin(t*60))),[0,0,0]);
    B.geo(new THREE.SphereGeometry(.20,22,16),M(0,e[1]+.04,e[2]-.10,.12,0,0,.92,.86,1.15),D);tube(B,[[0,e[1]+.05,e[2]-.18],[0,e[1]+.02,e[2]-.42],[0,e[1]+.04,e[2]-.62]],.155,t=>.155-.06*t,D,[0,0,0],14);tube(B,[[0,e[1]-.10,e[2]-.12],[0,e[1]-.20,e[2]-.36],[0,e[1]-.17,e[2]-.54]],.10,.05,dim(D,.8),[0,0,0],10);
    for(const s of[-1,1]){B.geo(new THREE.SphereGeometry(.045,14,10),M(s*.125,e[1]+.13,e[2]-.25),INLAY,[1.5,0,0]);tube(B,[[s*.09,e[1]+.17,e[2]-.02],[s*.17,e[1]+.38,e[2]+.16],[s*.15,e[1]+.50,e[2]+.38]],.045,.008,BRASS,[0,0,0],9);tube(B,curve(12,t=>[s*(.09+.26*t),e[1]-.02-.22*sin(t*3),e[2]-.55+.40*t]),.014,.004,INLAY,[1.1,0,0],6);for(let i=0;i<4;i++)B.geo(new THREE.ConeGeometry(.016,.06,6),M(s*.075,e[1]-.075,e[2]-.36-i*.065,PI),[.95,.92,.85]);tube(B,P.slice(4,25).map(p=>[p[0]+s*.115,p[1],p[2]]),.012,.010,INLAY,[.9,0,0],5)}
    for(let i=3;i<26;i+=2){const p=P[i];B.geo(new THREE.ConeGeometry(.055,.20,5),M(0,p[1]+.06,p[2]+.17,.9),BRASS)}
    const T=curve(22,t=>[.0,1.35+1.5*t-.5*sin(t*PI),4.40+.9*sin(t*PI*.9)]);tube(B,T,.09,t=>.09*(1-t*.7),D,[0,0,0],10);B.geo(new THREE.ConeGeometry(.20,.42,4),M(0,T.at(-1)[1]+.16,T.at(-1)[2],-.2,0,0,1,1,.3),INLAY,[.7,0,0])}
  if(shape==='swan'){const W=col(0xf6f1e8),P=curve(34,t=>[0,mix(-.42,3.05,t),-3.6-1.35*sin(min(1,t*1.55)*PI*.5)+.95*ss(.42,.86,t)-.62*ss(.84,1,t)]),e=P.at(-1);neck(P,.15,t=>.16-.075*t,t=>dim(W,.9+.1*sin(t*30)),t=>[.05,0,0]);B.geo(new THREE.SphereGeometry(.145,22,16),M(0,e[1]+.02,e[2]-.06,.2,0,0,.85,.9,1.2),W,[.05,0,0]);B.geo(new THREE.ConeGeometry(.075,.34,14),M(0,e[1]-.045,e[2]-.31,-PI/2-.22,0,0,1,1,.6),col(0xff7a2a),[.12,0,0]);
    for(const s of[-1,1]){B.geo(new THREE.SphereGeometry(.024,10,8),M(s*.105,e[1]+.06,e[2]-.13),[.01,.01,.01]);tube(B,[[s*.07,e[1]+.0,e[2]-.18],[s*.11,e[1]+.05,e[2]-.13]],.022,.012,[.02,.02,.02],[0,0,0],6);
      for(let k=0;k<3;k++)for(let i=0;i<11;i++){const u=i/10,z=2.3-u*2.9+k*.18,q=pt((z-L0)/(L1-L0),s>0?1:0,-.06),l=.85+.45*sin(u*PI)-k*.16;tube(B,curve(7,t=>[q[0]+s*(.05+.16*sin(t*2.2)+.03*k),q[1]-.12+l*t*.62-k*.10,q[2]+l*t*.80]),.03,t=>.085*sin(PI*min(1,t*.86+.10))+.004,lerpC(W,INLAY,k===0?.25*u:0),[.06+(k===0?.12:0),0,0],6)}}}
  if(shape==='moon'){const G=lerpC(INLAY,[1,.95,.8],.65),P=curve(16,t=>[0,mix(-.42,1.75,t),mix(-3.55,-4.95,sin(t*PI*.5))]);neck(P,.105,.06,hp[2],[0,0,0]);const g=new THREE.Shape();g.absarc(0,0,.62,PI*.28,PI*1.72,false);g.absarc(.30,0,.50,PI*1.62,PI*.38,true);const x=new THREE.ExtrudeGeometry(g,{depth:.10,bevelEnabled:true,bevelSize:.035,bevelThickness:.04,bevelSegments:4,curveSegments:40});B.geo(x,M(0.05,2.42,-5.0,0,PI/2,0),p=>[dim(G,.8+.25*noise(p[1]*7,p[2]*7,1)),[1.0,0,0]]);tube(B,[[0,2.76,-5.32],[0,2.45,-5.32]],.006,.006,BRASS,[0,0,0],4);B.geo(new THREE.OctahedronGeometry(.10),M(0,2.34,-5.32,0,.4,0,.7,1.3,.7),G,[1.6,0,0]);
    const e=pt(.97,.5);for(const s of[-1,1])for(let i=0;i<9;i++){const p=pt(.12+i*.09,s>0?1:0,-.03);B.geo(new THREE.OctahedronGeometry(.045),M(p[0],p[1]-.24,p[2],0,0,.4),G,[1.2,0,0])}}
}
const ss=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function sail(B,D,kind,c,INLAY){if(kind==='none')return;const z=-1.35;tube(D,[[0,.1,z],[0,2.6,z],[0,5.6,z+.05]],.075,.035,DARK,[0,0,0],10);
  if(kind==='cloth'){const rows=[];for(let i=0;i<=26;i++){const v=i/26,row=[];for(let j=0;j<=18;j++){const u=j/18,w=(1-v)*2.7*u,b=sin(u*PI*.8)*sin(PI*min(1,v*.9+.12))*.55;row.push([b,1.95+v*3.5,z+.08+w])}rows.push(row)}let n=0;sheet(B,rows,p=>{const j=n%19,i=n/19|0;n++;const st=i%7===0?.72:1,e=j>16||i<2?.6:0;return[dim(lerpC(c,[1,.97,.9],.12),st*(.85+.2*noise(p[1]*2,p[2]*2,3))),[.05+e*.25,0,0]]});tube(D,[[0,1.95,z],[0,1.95,z+2.85]],.05,.035,DARK,[0,0,0],8);tube(D,[[0,5.45,z+.06],[.1,3.6,z+1.6],[0,1.95,z+2.8]],.010,.010,ROPE,[0,0,0],4)}
  else for(const s of[-1,1])for(const [a0,a1,R0,k] of[[.10,1.25,2.75,0],[-.98,.02,1.85,1]]){const N=16,K=14,o=B.count;for(let i=0;i<=N;i++)for(let j=0;j<=K;j++){const u=i/N,v=j/K,a=mix(a0,a1,v),r=R0*(k?.80+.20*sin(v*PI*3.2+.6):.72+.34*v-.10*abs(sin(v*PI*3)))*sin(min(1,v*4+.35)*PI/2)*u,x=s*r*cos(a),y=3.05+r*sin(a),e=u>.93?1:0,eye=exp2(((u-.68)/.11)**2+((v-.52)/.13)**2),pu=exp2(((u-.68)/.05)**2+((v-.52)/.06)**2),rib=abs(((v*7)%1)-.5)<.09?1:0;B.v([x,y,z+.08+.45*u*u],[0,0,1],lerpC(lerpC(lerpC(dim(c,.42),INLAY,u*u*.75),[1,.95,.8],eye*.75),[.05,.02,.12],max(pu,e*.5)),[.06+e*.35+eye*.35*(1-pu)+rib*.22*u,0,0])}for(let i=0;i<N;i++)for(let j=0;j<K;j++)B.quad(o+i*(K+1)+j,o+(i+1)*(K+1)+j,o+(i+1)*(K+1)+j+1,o+i*(K+1)+j+1)}}
const exp2=v=>Math.exp(-v);
function build(cfg){
  const H=new Build,B=new Build,C=new Build,r=rng(21),paint=ratio(col(cfg.paint),col(0x8a5c36)),hp=WOODS.map(c=>c.map((v,i)=>min(1,v*paint[i]))),INLAY=col(cfg.neon),TEAL=lerpC(TEAL0,INLAY,.18);
  const planks=WOODS,box=new THREE.BoxGeometry(1,1,1),S=64,N=9;
  const add=(m,c,fx)=>B.geo(box,m,c,fx);
  // outside: nine overlapping planks a side, each with its own edge
  for(const s of[0,1])for(let k=0;k<N;k++){const a=k/N*.5,b=(k+1.10)/N*.5,Q=v=>s?1-v:v,c=k===1?TEAL:hp[(k*3+s*2+(k>4))%5],T=i=>i/S;
    const top=[],low=[],lip=[];for(let i=0;i<=S;i++){const q=Q(min(.5,b));top.push([pt(T(i),Q(a),-.006),pt(T(i),Q((a+b)/2),-.028),pt(T(i),q,-.044)]);low.push([pt(T(i),q,-.044),pt(T(i),q,.004)])}
    const join=T=>p=>{const seam=abs(p[2]-(k%2?-.9:1.1)-(s?.4:0))<.02?.45:1;return[dim(c,(.88+.22*noise(p[2]*.7,k*3.1,s*5))*seam),[0,0,0]]};
    sheet(H,top,join(),!!s);sheet(H,low,()=>[dim(c,.38),[0,0,0]],!!s);
    if(k>0&&k<8)for(let i=3;i<S-2;i+=2){const p=pt(T(i),Q(b-.004),-.05);H.geo(new THREE.OctahedronGeometry(.0125),M(...p),BRASS)}}
  // glowing inlay along the painted plank
  for(const s of[0,1])for(let i=5;i<S-3;i+=1){const p=pt(i/S,s?1-.083:.083,-.036),q=pt((i+1)/S,s?1-.083:.083,-.036),big=i%4===0;H.geo(new THREE.OctahedronGeometry(1),M(p[0],p[1],p[2],0,Math.atan2(q[0]-p[0],q[2]-p[2]),0,.012,big?.042:.012,big?.042:.020),INLAY,[big?.95:.6,0,0])}
  // inside skin and ribs
  sheet(B,Array.from({length:S+1},(_,i)=>Array.from({length:25},(_,j)=>pt(i/S,j/24,.045))),p=>[dim(planks[(Math.floor(p[1]*7+9))%5],.72+.2*noise(p[2],p[1]*4,1)),[0,0,0]],true);
  for(let i=0;i<17;i++){const t=.09+i*.0535;tube(B,Array.from({length:19},(_,j)=>pt(t,.02+j/18*.96,.075)),.034,.034,dim(planks[3],.85),[0,0,0],6)}
  // rails with cap, rope wrap and cleats
  for(const s of[0,1]){tube(B,Array.from({length:S+1},(_,i)=>{const p=pt(i/S,s,-.01);p[1]+=.03;return p}),.058,.058,col(0x5a3520),[0,0,0],9);tube(B,Array.from({length:S+1},(_,i)=>{const p=pt(i/S,s,-.055);p[1]-=.035;return p}),.022,.022,BRASS,[0,0,0],6);
    for(const t of[.30,.60,.84]){const p=pt(t,s,0);add(M(p[0],p[1]+.115,p[2],0,0,0,.035,.03,.22),BRASS);add(M(p[0],p[1]+.09,p[2],0,0,0,.03,.05,.08),BRASS)}
    for(const t of[.36,.52,.68]){const p=pt(t,s?1-.0:0,-.10),x=p[0],y=p[1];tube(H,[[x*.96,y+.05,p[2]],[x*1.03,y-.05,p[2]],[x*1.035,y-.18,p[2]]],.014,.014,ROPE,[0,0,0],5);H.geo(new THREE.CapsuleGeometry(.062,.24,5,12),M(x*1.035,y-.36,p[2]),q=>[dim(ROPE,.62+.38*abs(sin(q[1]*52+Math.atan2(q[0]-x,q[2]-p[2])*2))),[0,0,0]])}}
  // carved prow: a rising stem that curls like a fern
  prow(H,cfg.shape,hp,INLAY);sail(C,B,cfg.sail,col(cfg.sailC),INLAY);
  {if(cfg.shape==='fern'){const l=[];for(let i=0;i<=16;i++){const t=i/16;l.push([0,mix(-.42,1.95,t**.9),mix(-3.55,-4.86,sin(t*PI*.55)/sin(PI*.55))])}for(let i=1;i<=34;i++){const t=i/34,w=PI*.02+t*TAU*1.35,R=.40*(1-t*.80);l.push([0,1.95+.02+sin(w)*R+ (t<.2?t*.2:.04),-4.86-.40+cos(w)*R*1.0])}
   tube(H,l,.105,t=>.105*(1-t*.66)+.02,t=>lerpC(dim(hp[3],.85),hp[2],.5+.5*sin(t*44)),t=>[0,0,0],12);for(const s of[-1,1])tube(H,l.slice(8,46).map(p=>[p[0]+s*.088,p[1],p[2]]),.014,.009,INLAY,[.9,0,0],5);
   H.geo(new THREE.SphereGeometry(.075,16,12),M(0,2.02,-5.27),PAPER,[0,.8,0])}
   const e=[];for(let i=0;i<=10;i++){const t=i/10;e.push([0,mix(-.40,1.62,t),mix(3.6,4.42,sin(t*PI*.5))])}tube(H,e,.085,.05,hp[3],[0,0,0],10);H.geo(new THREE.SphereGeometry(.09,14,10),M(0,1.68,4.42),BRASS)}
  tube(H,Array.from({length:30},(_,i)=>{const t=.09+i/29*.82;return[0,keel(t)-.06,mix(L0,L1,t)]}),.055,.055,DARK,[0,0,0],7);
  // floor boards, seats, foredeck and the raised stern platform
  for(let i=0;i<9;i++){const x=(i-4)*.205;const a=.5-.36*(1-abs(x)*.55),b=.80;for(let k=0;k<2;k++){const z0=mix(mix(L0,L1,a),mix(L0,L1,b),k/2),z1=mix(mix(L0,L1,a),mix(L0,L1,b),(k+1)/2);add(M(x,.10+r()*.006,(z0+z1)/2,0,0,0,.19,.035,z1-z0-.02),p=>[dim(planks[(i*2+k)%5],.85+.25*noise(p[2]*2,i*4,k)),[0,0,0]])}}
  for(const t of[.265,.40]){const p=mix(L0,L1,t),w=wd(t)*1.86;for(let k=0;k<2;k++)add(M(0,.47,p+(k-.5)*.19,0,0,0,w,.045,.175),dim(planks[2+k],1));for(const s of[-1,1])add(M(s*w*.40,.28,p,0,0,s*.25,.05,.36,.07),planks[3])}
  for(let i=0;i<7;i++){const t=.035+i*.024,z=mix(L0,L1,t);add(M(0,sheer(t)-.06,z,-.16,0,0,wd(t)*1.88,.03,.20),planks[i%4])}
  for(let i=0;i<8;i++){const t=.795+i*.0225,z=mix(L0,L1,t);add(M(0,.385,z,0,0,0,wd(t)*1.80,.035,.19),planks[(i*2)%5])}add(M(0,.24,2.36,0,0,0,wd(.79)*1.75,.28,.03),planks[3]);
  // woven rug on the boards
  B.geo(new THREE.PlaneGeometry(.95,1.95,18,40),M(0,.128,-.62,-PI/2),p=>{const u=abs(p[0])/.475,v=abs(p[2]+.62)/.975,b=max(u,v),d=(abs(sin(p[0]*12))+abs(sin((p[2]+.62)*12)))*.5;return[b>.93?col(0xf0dcb0):b>.82?TEAL:d>.72?col(0xe9b85a):d>.45?RED:col(0x7d2b34),[0,0,0]]});
  // canopy: bent hoops, two-layer weave, fringe, tassels
  const CZ=1.02,CL=2.05,arc=(a,R,z,sq=1)=>[cos(a)*R,.70+sin(a)*R*sq,z];
  for(let i=0;i<=5;i++){const z=CZ-CL/2+i*CL/5;tube(B,[[1.20,.42,z],...Array.from({length:19},(_,k)=>arc(PI*k/18,1.19,z,.93)),[-1.20,.42,z]],.034,.034,DARK,[0,0,0],7)}
  for(const [R,c1,c2,inn] of[[1.225,col(cfg.canopy).map(v=>v*.86),col(cfg.canopy).map(v=>v*.42),0],[1.205,col(cfg.canopy).map(v=>min(1,v*1.15)),col(cfg.canopy).map(v=>v*.62),1]]){const rows=[];for(let i=0;i<=72;i++)rows.push(Array.from({length:97},(_,k)=>{const a=.03+(PI-.06)*k/96,w=((i>>1)+(k>>1))%2?.010:-.004;return arc(a,R+w,CZ-CL/2-.10+i/72*(CL+.2),.93)}));let n=0;
    sheet(B,rows,()=>{const i=n/97|0,k=n%97;n++;const w=((i>>1)+(k>>1))%2;return[dim(lerpC(c1,c2,w*.75),.85+.3*noise(i*.4,k*.4,2)),inn?[0,.05,0]:[0,0,0]]},!inn)}
  for(const z of[CZ-CL/2-.11,CZ+CL/2+.11]){tube(B,Array.from({length:33},(_,k)=>arc(.02+(PI-.04)*k/32,1.215,z,.93)),.032,.032,RED,[0,0,0],7);for(let i=0;i<34;i++){const a=.09+(PI-.18)*i/33,p=arc(a,1.19,z,.93),l=i%4===0?.17:.09;tube(B,[p,[p[0],p[1]-l*.6,p[2]],[p[0],p[1]-l,p[2]]],.010,i%4===0?.020:.006,i%4===0?RED:col(0xf0c874),[0,0,.012],5)}}
  for(const s of[-1,1])tube(B,[[s*1.2,.72,CZ-CL/2-.1],[s*1.2,.72,CZ+CL/2+.1]],.026,.026,DARK,[0,0,0],6);
  hangLamp(B,0,1.78,.35,.36,.20);hangLamp(B,0,1.78,1.75,.36,.20);
  // lanterns: bow, two stern poles, and small lights strung between them
  tube(B,[[0,2.27,-5.05],[0,2.42,-5.35],[0,2.36,-5.66]],.026,.018,DARK,[0,0,0],6);hangLamp(B,0,2.36,-5.66,.74,.36);
  const tops=[];for(const s of[-1,1]){const t=.945,p=pt(t,s>0?1:0,.03),x=p[0],z=p[2];tube(B,[[x,.4,z],[x*1.02,1.6,z+.02],[x*1.1,2.62,z+.05],[x*1.5,2.80,z+.06]],.036,.022,DARK,[0,0,0],7);hangLamp(B,x*1.5,2.80,z+.06,.62,.29);tops.push([x*1.1,2.62,z+.05])}
  const garland=(a,b,sag,n)=>{const P=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)];tube(B,Array.from({length:21},(_,i)=>P(i/20)),.009,.009,DARK,[0,0,0],4);const cs=[0xffc46a,0xff8fc0,0x7ff0e0,0xc9a0ff].map(col);for(let i=0;i<n;i++){const p=P((i+.5)/n);B.geo(new THREE.SphereGeometry(.036,9,7),M(p[0],p[1]-.045,p[2],0,0,0,1,1.25,1),cs[i%4],[0,.85,0]);B.geo(new THREE.CylinderGeometry(.013,.017,.03,6),M(p[0],p[1]-.005,p[2]),DARK)}};
  for(const i of[0,1]){const s=i?1:-1;garland([s*.03,2.30,-5.0],[s*.80,1.62,CZ-CL/2-.1],.34,15);garland([s*.80,1.62,CZ+CL/2+.1],tops[i],.17,8)}garland(tops[0],tops[1],.12,5);
  // cargo and comforts
  const coil=(x,y,z,R,n,s=1)=>{for(let i=0;i<n;i++)B.geo(new THREE.TorusGeometry(R-(i%2)*.02,.026,7,26),M(x+(r()-.5)*.02,y+i*.043,z,PI/2,0,0),p=>[dim(ROPE,.65+.4*abs(sin(Math.atan2(p[0]-x,p[2]-z)*22+i))),[0,0,0]])};coil(-.36,.15,-2.62,.21,4);coil(.42,.43,3.62,.15,3);
  const barrel=(x,z,s)=>{B.geo(new THREE.LatheGeometry([[0,0],[.17,0],[.205,.14],[.215,.25],[.205,.36],[.17,.5],[.15,.5],[.14,.47],[0,.47]].map(q=>new THREE.Vector2(...q)),28),M(x,.12,z,0,0,0,s),p=>[dim(planks[Math.floor((Math.atan2(p[0]-x,p[2]-z)+4)*3)%5],.95),[0,0,0]]);for(const y of[.09,.41])B.geo(new THREE.TorusGeometry(.198,.012,6,28),M(x,.12+y*s,z,PI/2,0,0,s,s,s*2),col(0x4d4a48))};barrel(.44,-2.72,1.0);
  const crate=(x,z,a,s)=>{for(let k=0;k<3;k++)for(const f of[0,1,2,3]){const w=a+f*PI/2;add(M(x+sin(w)*.2*s,.19+k*.125*s,z+cos(w)*.2*s,0,w,0,.42*s,.11*s,.022),planks[(k+f)%5])}for(let k=0;k<4;k++){const o=(k-1.5)*.1*s;add(M(x+cos(a)*o,.19+.33*s,z-sin(a)*o,0,a,0,.09*s,.02,.42*s),planks[k])}};crate(.52,-1.62,.15,1);
  {const x=.50,y=.60,z=-1.64;B.geo(new THREE.LatheGeometry([[0,0],[.07,0],[.095,.04],[.09,.09],[.05,.125],[0,.13]].map(q=>new THREE.Vector2(...q)),22),M(x,y-.045,z),TEAL);B.geo(new THREE.SphereGeometry(.016,8,6),M(x,y+.095,z),BRASS);tube(B,[[x-.08,y,z],[x-.13,y+.03,z],[x-.15,y+.075,z]],.018,.010,TEAL,[0,0,0],7);tube(B,Array.from({length:9},(_,i)=>{const a=i/8*PI;return[x,y+.06+sin(a)*.10,z+cos(a)*.075]}),.007,.007,DARK,[0,0,0],5);
   for(const [a,b] of[[.10,.12],[-.02,.15]])B.geo(new THREE.LatheGeometry([[.018,0],[.032,.01],[.038,.045],[.034,.045],[.02,.012]].map(q=>new THREE.Vector2(...q)),16),M(x+a,y-.045,z+b),col(0xe8ddc8));lampBody(B,x+.09,y+.09,z-.10,.17)}
  const cush=(x,y,z,ry,c,s=1)=>B.geo(new THREE.SphereGeometry(.5,26,16),M(x,y,z,0,ry,0,.62*s,.22*s,.62*s),p=>{const a=abs(sin((p[0]-x)*26)*sin((p[2]-z)*26));return[a>.82?col(0xf0d9a0):dim(col(c),.85+.25*a),[0,0,0]]});cush(-.42,.22,.55,.2,0x2f7d86);cush(.40,.22,.42,.5,0xb8433a);cush(-.38,.22,1.25,.1,0xd99a3a);cush(.42,.22,1.30,.9,0x6a4a8a);cush(-.42,.36,.70,.7,0xd8c8a8,.8);
  for(let i=0;i<4;i++)add(M(-.55,.15+i*.055,-1.55,0,.1+i*.05,0,.42-i*.02,.052,.32),[RED,col(0xe9d8b0),TEAL,col(0xd99a3a)][i]); // folded blankets
  for(const [x,z,s] of[[-.62,-.55,1],[.70,-.75,.8]]){B.geo(new THREE.LatheGeometry([[0,0],[.09,0],[.13,.17],[.14,.19],[.12,.19],[.11,.16],[0,.16]].map(q=>new THREE.Vector2(q[0]*s,q[1]*s)),20),M(x,.12,z),col(0xa85a3a));for(let i=0;i<13;i++){const a=i/13*TAU+r(),l=(.22+r()*.16)*s;tube(B,Array.from({length:6},(_,k)=>{const f=k/5;return[x+cos(a)*l*f*.8,.29*s+.0+sin(f*2.2)*l*.9+.02,z+sin(a)*l*f*.8]}),.016*s,t=>.016*s*(1-t*.7),t=>lerpC(col(0x1f6a4a),INLAY,t),t=>[t*.7,0,.012*t],5)}}
  {const z=-3.62,y=.93;tube(B,[[.06,y,z-.25],[.06,y,z+.32]],.024,.024,col(0x5a6468),[0,0,0],8);tube(B,Array.from({length:11},(_,i)=>{const a=PI*i/10;return[.06+cos(a)*.21,y,z-.08-sin(a)*.2]}),.022,.022,col(0x5a6468),[0,0,0],7);B.geo(new THREE.TorusGeometry(.055,.013,6,16),M(.06,y,z+.37,PI/2),col(0x5a6468))} // anchor
  // binnacle for the wheel
  add(M(0,.41,2.63,0,0,0,.36,.05,.30),planks[3]);tube(B,[[0,.4,2.60],[0,.62,2.61],[0,.9,2.62],[0,1.40,2.63]],.10,t=>.10-.03*sin(t*PI)+.02*max(0,sin(t*22)),t=>dim(planks[2],.8+.25*sin(t*22)),[0,0,0],16);add(M(0,1.50,2.62,0,0,0,.17,.22,.13),planks[1]);
  B.geo(new THREE.CylinderGeometry(.075,.085,.04,24),M(0,1.63,2.62),BRASS);B.geo(new THREE.CircleGeometry(.062,24),M(0,1.652,2.62,-PI/2),col(0xf4ecd4),[.12,0,0]);add(M(0,1.656,2.62,0,.5,0,.008,.003,.10),RED);
  const R=new Build;{const g=new THREE.BoxGeometry(.05,1.15,.46,1,6,4);R.geo(g,M(0,-.42,.26),p=>[dim(planks[Math.floor((p[2]+.2)*8+8)%5],.9),[0,0,0]]);tube(R,[[0,.62,0],[0,-.95,0]],.034,.034,DARK,[0,0,0],8);for(const y of[-.1,-.6])R.geo(box,M(0,y,.16,0,0,0,.062,.05,.36),BRASS);tube(R,[[0,.56,0],[0,.60,-.3],[0,.62,-.62]],.026,.02,planks[2],[0,0,0],8)}
  return{hull:H,deck:B,cloth:C,rudder:R};
}
function wheel(){const planks=WOODS,D0=0;
  const w=new Build;{const R=WHEEL.r;w.geo(new THREE.TorusGeometry(R-.05,.021,10,48),null,p=>[dim(planks[1],.9+.2*sin(Math.atan2(p[1],p[0])*16)),[0,0,0]]);w.geo(new THREE.TorusGeometry(R-.05,.012,6,48),M(0,0,.018),BRASS);w.geo(new THREE.TorusGeometry(.085,.014,8,28),null,planks[3]);
   for(let i=0;i<8;i++){const a=i/8*TAU,D=k=>[cos(a)*k,sin(a)*k,0];tube(w,[D(.04),D(.12),D(.2),D(R-.05),D(R-.01),D(R+.05),D(R+.10)],.014,t=>[.014,.018,.012,.016,.012,.019,.012][Math.round(t*6)],planks[i%2?0:2],[0,0,0],9)}
   const h=new THREE.CylinderGeometry(.052,.052,.07,20);w.geo(h,M(0,0,0,PI/2),BRASS);w.geo(new THREE.SphereGeometry(.03,12,8),M(0,0,.04),col(0x5ff0dc),[.8,0,0])}
  return w}
