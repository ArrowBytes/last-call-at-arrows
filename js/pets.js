// Someone to keep you company. They sit on the canopy, look around, and enjoy the jumps more than you do.
import * as THREE from 'three';
import {Build,M,tube,col,lerpC,noise} from './flora.js';
import {worldMaterial} from './shaders.js';
const {sin,cos,PI,min,max,abs,exp}=Math,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,dim=(c,k)=>c.map(v=>v*k);
export const PETS=[['none','No pet'],['cat','Cat'],['otter','Otter'],['fox','Glowing fox'],['dragon','Tiny dragon'],['duck','Rubber duck']];
const ball=(B,x,y,z,r,c,sx=1,sy=1,sz=1,fx=[0,0,0],n=22)=>B.geo(new THREE.SphereGeometry(r,n,n*.7|0),M(x,y,z,0,0,0,sx,sy,sz),typeof c==='function'?c:p=>[dim(c,.88+.24*noise(p[0]*22,p[1]*22,p[2]*22)),fx]);
const LOOK={cat:{f:0xd98a45,b:0xf5e4cc,e:0x7dffb0,ear:.15,mz:.055},otter:{f:0x6a4630,b:0xd8b890,e:0x1a1210,ear:.055,mz:.07},fox:{f:0xff6a28,b:0xffe8c8,e:0x7df6ff,ear:.19,mz:.10,g:.42},dragon:{f:0x2fae8f,b:0xf6d879,e:0xffc04a,ear:0,mz:.10,g:.10}};
export function parts(kind,own){const b=new Build,h=new Build,t=new Build,w=new Build;
  if(kind==='duck'){const Y=col(0xffcf2a),O=col(0xff7a1a);ball(b,0,.24,.04,.27,Y,1,.82,1.22);tube(b,[[0,.30,.30],[0,.42,.42],[0,.47,.50]],.10,.02,Y);for(const s of[-1,1])ball(b,s*.24,.27,.06,.15,dim(Y,.92),.38,.7,1.15);ball(h,0,.10,-.02,.185,Y);ball(h,0,.075,-.20,.085,O,1.15,.42,1.1);for(const s of[-1,1]){ball(h,s*.085,.15,-.145,.034,[.01,.01,.012]);ball(h,s*.092,.163,-.172,.010,[1,1,1],1,1,1,[.6,0,0],8)}return{b,h,t,w,neck:[0,.45,-.14],tail:[0,0,0]}}
  const L={...LOOK[kind],...own},F=col(L.f),C=col(L.b),g=L.g||0,fur=p=>{const n=noise(p[0]*16,p[1]*16,p[2]*16);const s=kind==='cat'&&sin(p[1]*38+n*3)>.45?.62:1;return[dim(F,(.85+.3*n)*s),[g*(.6+n*.6),0,0]]},G=[g,0,0],dr=kind==='dragon';
  ball(b,0,.17,.10,.19,fur,1.02,.92,1.05);tube(b,[[0,.16,.10],[0,.28,.02],[0,.40,-.06],[0,.52,-.09]],.18,t=>mix(.18,.095,t),p=>F,G,18);ball(b,0,.30,-.085,.105,C,.82,1.45,.75,[g*1.2,0,0]);
  for(const s of[-1,1]){tube(b,[[s*.075,.32,-.10],[s*.082,.16,-.15],[s*.082,.03,-.17]],.050,.036,F,G,10);ball(b,s*.082,.028,-.195,.046,kind==='fox'?col(0x2a1a1a):C,1,.7,1.35);ball(b,s*.15,.10,.09,.105,fur,.72,1,1.25);ball(b,s*.15,.028,-.02,.045,kind==='fox'?col(0x2a1a1a):C,1,.7,1.6)}
  // head: pivot is at the neck
  ball(h,0,.10,-.03,.150,fur,1.06,.92,.98);ball(h,0,.062,-.15-L.mz*.3,.068+L.mz*.12,C,1.05,.74,.9+L.mz*4,[g,0,0]);ball(h,0,.090,-.215-L.mz*.95,.020,dr?F:col(kind==='cat'?0xe07a7a:0x120c0c),1.25,.8,.9);
  for(const s of[-1,1]){const ez=-.150,ex=s*.067;ball(h,ex,.128,ez,.030,[.012,.010,.014],1,1.1,.75);ball(h,ex,.128,ez-.010,.022,col(L.e),1,1.05,.75,[kind==='otter'?0:.7,0,0]);ball(h,ex,.128,ez-.024,.009,[.005,.005,.005],.55,1.7,.8);ball(h,ex+.009,.140,ez-.030,.0055,[1,1,1],1,1,1,[1,0,0],6);
    if(L.ear>.1){const x=s*.088,g2=new THREE.ConeGeometry(.052,L.ear,14);h.geo(g2,M(x,.215+L.ear*.22,.0,-.1,0,-s*.24,1,1,.55),p=>[p[1]>.24+L.ear*.42&&kind==='fox'?col(0x2a1a1a):F,G]);h.geo(new THREE.ConeGeometry(.032,L.ear*.72,12),M(x,.205+L.ear*.22,-.020,-.1,0,-s*.24,1,1,.4),lerpC(C,[1,.6,.6],.35),G)}
    else if(L.ear)ball(h,s*.125,.185,.01,.034,F,1,1,.6);
    if(!dr)for(let i=0;i<3;i++)tube(h,[[s*.045,.058+i*.010,-.20-L.mz*.5],[s*.13,.055+i*.022,-.18-L.mz*.3],[s*.19,.045+i*.03,-.14]],.0022,.0010,[.95,.92,.88],[0,0,0],4)}
  if(dr){const V=col(0xffa04a);for(const s of[-1,1]){tube(h,[[s*.06,.205,.02],[s*.095,.30,.08],[s*.085,.38,.17]],.026,.004,V,[.35,0,0],9);const q=[];for(let i=0;i<=4;i++)q.push([s*(.14+.03*i),.10-.01*i,.02+.03*i]);tube(h,q,.03,.004,F,G,7)}for(let i=0;i<7;i++){const u=i/6;b.geo(new THREE.ConeGeometry(.026,.085,7),M(0,mix(.50,.20,u),mix(.02,.30,u),.55+u*.7),V,[.4,0,0])}
    for(let i=0;i<=8;i++)for(let j=0;j<=5;j++){const a=i/8,c=j/5,x=a*.62,sc=.30*(1-a*.5)*(1+.18*cos(a*PI*6)*c);w.v([x,.16*sin(a*PI*.8),-.05+c*sc+a*.06],[0,1,0],lerpC(lerpC(F,col(0x7a5cff),a),V,c>.9||j===0?.7:0),[.25+a*.3+(j===0?.5:0),0,0])}for(let i=0;i<8;i++)for(let j=0;j<5;j++)w.quad(i*6+j,i*6+j+1,i*6+j+7,i*6+j+6)}
  // tail: pivot at the rump
  const N=16,curl={cat:i=>[sin(i*2.4)*.10,.02+i*.42+sin(i*3)*.05,.12+sin(i*2.6)*.16],otter:i=>[sin(i*2)*.10,.02-i*.02,i*.50],fox:i=>[sin(i*2.2)*.22,.03+i*i*.42,.05+sin(i*2.3)*.34],dragon:i=>[sin(i*3.3)*.26,.02+i*i*.16,i*.62]}[kind],rad={cat:t=>.030-.008*t,otter:t=>.062*(1-t*.75),fox:t=>.032+.085*sin(PI*min(1,t*.92+.04))**.8,dragon:t=>.062*(1-t*.88)}[kind],P=Array.from({length:N+1},(_,i)=>curl(i/N));tube(t,P,.03,rad,i=>kind==='fox'&&i>.72?C:kind==='cat'?dim(F,sin(i*40)>.3?.62:1):F,i=>[g*(kind==='fox'&&i>.72?2.2:1),0,0],14);{const e=P.at(-1);ball(t,...e,rad(1)*1.05,kind==='fox'?C:F,1,1,1,[g*2,0,0],12);if(dr)t.geo(new THREE.ConeGeometry(.075,.15,4),M(e[0],e[1]+.02,e[2]+.05,1.2),col(0xffa04a),[.5,0,0])}
  return{b,h,t,w,neck:[0,.485,-.10],tail:[0,.12,.24]}}
export function makePet(){
  const root=new THREE.Group(),m=worldMaterial('plain',{side:THREE.DoubleSide,roughness:.72}),mk=p=>{const o=new THREE.Mesh(new THREE.BufferGeometry(),m);o.castShadow=true;o.frustumCulled=false;p.add(o);return o},body=mk(root),head=mk(root),tail=mk(root),wl=mk(root),wr=mk(root);head.rotation.order='YXZ';wl.position.set(.07,.40,.06);wr.position.set(-.07,.40,.06);wr.scale.x=-1;
  let kind='',look=0,want=0,tilt=0,tw=0,hop=9,y0=0,vy=0,happy=0;const api={root,get kind(){return kind},
    set(k){if(k===kind)return;kind=k;root.visible=k!=='none';if(!root.visible)return;const p=parts(k),put=(o,b)=>{o.geometry.dispose();o.visible=b.count>0;o.geometry=b.count?b.done():new THREE.BufferGeometry()};put(body,p.b);put(head,p.h);put(tail,p.t);put(wl,p.w);wr.visible=wl.visible;wr.geometry=wl.geometry;head.position.set(...p.neck);tail.position.set(...p.tail);hop=0},
    poke(){hop=0;happy=3},
    update(t,dt,air,vyBoat,turn,back){if(!root.visible)return;happy=max(0,happy-dt);hop+=dt;tw-=dt;if(tw<0){tw=1.4+Math.random()*3.5;want=Math.random()<.42?PI*.78*(Math.random()<.5?1:-1):(Math.random()-.5)*1.9;tilt=(Math.random()-.5)*.5}const k=1-exp(-dt*4);if(air)want*=.9;look+=(want-turn*.4-look)*k;
      const lift=air?min(.30,max(0,-vyBoat*.018)):0;vy+=((lift-y0)*60-vy*7)*dt;y0=max(0,y0+vy*dt);const j=hop<.9?abs(sin(hop/.45*PI))*.28*(1-hop*.6):0;root.position.set(0,1.80+y0+j,1.02);const br=sin(t*2.1);body.scale.set(1+.012*br,1+.016*br-j*.1,1+.012*br);root.rotation.set(0,.0,-turn*.10);
      head.rotation.set((air?-.25:0)+.05*sin(t*.9)-(happy?.18:0),look*(kind==='duck'?.7:.85),tilt*.6+(happy?.12*sin(t*7):0));body.rotation.y=look*.12;tail.rotation.set(air?.5:0,sin(t*(happy||air?7:1.3))*(kind==='otter'?.35:.30),0);
      if(kind==='dragon'){const f=air||happy?sin(t*15)*.75+.15:.95+.08*sin(t*1.6);wl.rotation.set(0,air?0:-.55,f);wr.rotation.set(0,air?0:.55,-f);if(air)root.position.y+=.12+.05*sin(t*15)}}};
  root.visible=false;return api}
