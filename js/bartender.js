// The bartender: silver hair, a curled moustache, a glowing arrow on his arm. He can walk, reach, look and talk.
import * as THREE from 'three';
import {Build,M,tube,col,lerpC,noise} from './flora.js';
import {worldMaterial} from './shaders.js';
import {HEAD,EYE,EYEZ,faceZ,headGeometry,eyesGeometry,lidsGeometry,browGeometry,HAIR,loft,limbGeometry,handGeometry} from './sailor.js';
const {sin,cos,PI,min,max,abs,sqrt}=Math,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>min(b,max(a,v)),dim=(c,k)=>c.map(v=>v*k),V=(...a)=>new THREE.Vector3(...a);
const SKIN='#a86a45',SILVER='#c9ccd6',SHIRT=col(0xe9dcc6),VEST=col(0x15324a),NEON=col(0x40fff0),PINK=col(0xff5cc8),TROU=col(0x1a1c28);
const smooth=(R,n)=>{const o=[];for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const f=k/n,g=j=>{const a=(R[i-1]||R[i])[j]||0,b=R[i][j]||0,c=R[i+1][j]||0,d=(R[i+2]||R[i+1])[j]||0;return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))};const y=mix(R[i][0],R[i+1][0],f);o.push([y,g(1),g(2),g(3)])}o.push(R.at(-1));return o};
function torsoGeometry(){const B=new Build,paint=p=>{const a=Math.atan2(p[0],p[2]),aa=abs(a),y=p[1];if(y<.90)return[TROU,[0,0,0]];const v=.10+max(0,y-1.10)*1.55;if(aa<v&&y>1.10)return[dim(SHIRT,.95+.1*noise(p[0]*30,y*8,1)),[0,0,0]];
    if(aa<v+.04&&y>1.08)return[dim(VEST,.6),[0,0,0]];return[dim(VEST,.85+.28*sin(a*46)*.5+.2*noise(a*6,y*20,3)),[0,0,0]]};
  const R=smooth([[.78,.165,.122],[.86,.172,.126],[.90,.180,.134],[.95,.176,.130],[1.02,.176,.130],[1.10,.186,.136],[1.18,.198,.140],[1.27,.208,.136],[1.34,.203,.120],[1.39,.176,.100,-.004],[1.425,.12,.084,-.008],[1.45,.075,.07,-.01]],6),prof=y=>{let k=1;while(k<R.length-1&&R[k][0]<y)k++;const f=(y-R[k-1][0])/(R[k][0]-R[k-1][0]);return R[k].map((v,n)=>mix(R[k-1][n],v,f))};loft(B,R,paint,150,.003);
  for(const s of[-1,1])tube(B,Array.from({length:26},(_,k)=>{const y=mix(1.075,1.395,k/25),a=s*(.10+max(0,y-1.10)*1.55-.012),q=prof(y);return[sin(a)*(q[1]+.004),y,cos(a)*(q[2]+.004)+(q[3]||0)]}),.0095,.0095,NEON,[1.0,0,0],8);

  for(const s of[-1,1])B.geo(new THREE.SphereGeometry(.082,20,14),M(s*.186,1.355,-.004,0,0,s*-.3,1,.86,.95),SHIRT);
  loft(B,[[1.38,.086,.078,-.014],[1.46,.070,.070,-.012],[1.56,.067,.071,-.010],[1.63,.069,.073,-.012]],col(SKIN),28);
  tube(B,Array.from({length:25},(_,k)=>{const a=k/24*TAU;return[sin(a)*.086,1.437+.012*cos(a),cos(a)*.082-.010]}),.020,.020,SHIRT,[0,0,0],8);
  for(const s of[-1,1])B.geo(new THREE.ConeGeometry(.034,.066,14),M(s*.036,1.425,.083,0,0,s*PI/2),PINK,[.25,0,0]);B.geo(new THREE.SphereGeometry(.014,10,8),M(0,1.425,.088),PINK,[.5,0,0]);
  for(let i=0;i<3;i++)B.geo(new THREE.SphereGeometry(.0085,8,6),M(0,1.06-i*.055,.139),col(0xe2ad4a));
  tube(B,[[.085,1.235,.140],[.12,1.235,.133],[.155,1.235,.118]],.0045,.0045,PINK,[1.3,0,0],6);tube(B,[[.128,1.255,.132],[.155,1.235,.118],[.128,1.215,.134]],.0045,.0045,PINK,[1.3,0,0],6); // arrow pin
  // apron
  {const o=B.count,N=14,K=10,A=col(0x5a2f3c);for(let k=0;k<=K;k++)for(let j=0;j<=N;j++){const a=(j/N*2-1)*1.15,y=.93-k/K*.46,r=1+.10*k/K+.03*sin(a*9)*k/K;B.v([sin(a)*.186*r,y,cos(a)*.142*r+.004+k/K*.03],[sin(a),0,cos(a)],dim(A,.8+.2*noise(a*9,y*5,1)),[0,0,0]);if(k&&j){const q=o+k*(N+1)+j;B.quad(q-N-2,q-1,q,q-N-1)}}}
  return B.done()}
function whiskers(){const B=new Build,C=col(SILVER);
  for(const s of[-1,1])for(let i=0;i<9;i++){const f=i/8-.5,l=[];for(let k=0;k<=12;k++){const t=k/12,x=.012+t*.20,y=-.160+f*.052*(1-t)-sin(t*PI*.8)*.030+t*t*.075+(t>.75?(t-.75)*.25:0);l.push([s*x*(t>.85?1-(t-.85)*.9:1),y,faceZ(min(.3,x),y)+.050+.024*(1-abs(f)*2)*(1-t)])}tube(B,l,.014,t=>.021*sin(PI*min(1,.18+t*.86))+.002,dim(C,.78+.35*((i*7)%5)/5),[0,0,0],6)}
  return B.done()}
function chin(){const B=new Build,C=col(SILVER);for(let i=0;i<46;i++){const a=(i/45*2-1),x=a*.085,q=(i*13%7)/7,l=[];for(let k=0;k<=5;k++){const t=k/5,y=-.292-t*(.12-.05*abs(a))-q*.02;l.push([x*(1-t*.55),y,faceZ(min(.2,abs(x)),max(-.35,y))+.028+t*.02])}tube(B,l,.012,t=>.012*(1-t*.8),dim(C,.72+.4*q),[0,0,0],5)}return B.done()}
function glasses(){const B=new Build,G=col(0xe2b45a);for(const s of[-1,1]){B.geo(new THREE.TorusGeometry(.115,.0085,8,40),M(s*EYE[0],EYE[1]-.005,EYEZ+.128,0,s*.10,0),G);tube(B,[[s*.285,EYE[1]+.01,EYEZ+.115],[s*.40,EYE[1]+.02,.25],[s*.435,EYE[1],-.02]],.007,.007,G,[0,0,0],6)}tube(B,[[-.055,EYE[1]+.01,EYEZ+.135],[0,EYE[1]+.03,EYEZ+.145],[.055,EYE[1]+.01,EYEZ+.135]],.008,.008,G,[0,0,0],6);return B.done()}
function forearm(s){const B=new Build,S=col(SKIN);tube(B,Array.from({length:13},(_,k)=>[0,k/12,0]),.050,t=>t<.14?.056:mix(.046,.031,(t-.14)/.86)*(1+.12*sin(PI*min(1,t*1.5))),t=>t<.14?SHIRT:S,[0,0,0],16);
  if(s>0){const z=.041;tube(B,[[0,.34,z+.003],[0,.55,z+.002],[0,.74,z-.004]],.0042,.0042,NEON,[1.5,0,0],6);for(const e of[-1,1])tube(B,[[0,.76,z-.004],[e*.018,.67,z-.006]],.0042,.0042,NEON,[1.5,0,0],6)}return B.done()}
function shoe(){const B=new Build,S=col(0x2a1610);B.geo(new THREE.SphereGeometry(.07,18,12),M(0,0,.05,0,0,0,.72,.62,1.85),p=>[dim(S,p[1]<-.02?.4:1.4),[0,0,0]]);return B.done()}

export function makeBartender(){
  const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();root.add(body);
  const side={side:THREE.DoubleSide},cloth=worldMaterial('plain',{...side,roughness:.8}),skin=worldMaterial('plain',{...side,roughness:.55}),eye=worldMaterial('plain',{roughness:.06}),metal=worldMaterial('plain',{roughness:.25,metalness:.8});
  const mk=(p,g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;p.add(o);return o};
  mk(body,torsoGeometry(),cloth);body.add(head);head.position.set(0,1.628,.012);const inner=new THREE.Group();inner.scale.setScalar(HEAD);head.add(inner);head.rotation.order='YXZ';
  const g=headGeometry(SKIN),open=headGeometry(SKIN,.05);g.morphAttributes.position=[open.attributes.position];const face=mk(inner,g,skin);
  mk(inner,eyesGeometry('#5a86c8'),eye);const lids=mk(inner,lidsGeometry(SKIN),skin);lids.position.set(0,EYE[1],EYEZ);const brows=mk(inner,browGeometry(SILVER),cloth);mk(inner,HAIR.build('short',SILVER),cloth);mk(inner,whiskers(),cloth);const beard=mk(inner,chin(),cloth);mk(inner,glasses(),metal);
  const arms=[-1,1].map(s=>({s,at:V(s*.25,.95,.2),up:mk(body,limbGeometry(SHIRT,null,.064,.054),cloth),lo:mk(body,forearm(s),skin),hand:mk(body,handGeometry(SKIN,-s),skin)}));
  const legs=[-1,1].map(s=>({s,up:mk(root,limbGeometry(TROU,null,.098,.074),cloth),lo:mk(root,limbGeometry(TROU,null,.074,.056),cloth),foot:mk(root,shoe(),cloth)}));
  const put=(o,A,B)=>{o.position.copy(A);const v=V().subVectors(B,A),l=v.length()||1;o.quaternion.setFromUnitVectors(V(0,1,0),v.divideScalar(l));o.scale.set(1,l,1)};
  const bend=(S,W,L1,L2,pole)=>{const d=V().subVectors(W,S);const D=min(d.length(),L1+L2-.004);d.normalize();W.copy(S).addScaledVector(d,D);const x=(L1*L1-L2*L2+D*D)/(2*D),h=sqrt(max(0,L1*L1-x*x));pole.addScaledVector(d,-pole.dot(d)).normalize();return S.clone().addScaledVector(d,x).addScaledVector(pole,h)};
  let blink=2,shut=0,phase=0,mouth=0,brow=0,sway=0;
  return{root,head,body,arms,
    hand:i=>arms[i].hand,
    // want: arms [[x,y,z],[x,y,z]] in his own space, look yaw/pitch, walk in m/s, talking 0..1, mood (brows) -1..1
    update(t,dt,want){const k=1-Math.exp(-dt*7),k3=1-Math.exp(-dt*4);
      blink-=dt;if(blink<0){blink=1.8+Math.random()*4;shut=1}shut=max(0,shut-dt*5.5);lids.rotation.x=-.30+1.40*sin(PI*min(1,shut));
      const aim=want.talk?max(0,.35+.65*sin(t*17)*sin(t*7.3+1)):0;mouth+=(aim-mouth)*(1-Math.exp(-dt*22));face.morphTargetInfluences[0]=mouth;beard.position.y=-mouth*.042;brow+=((want.mood||0)-brow)*k3;brows.position.y=brow*.03+.008*sin(t*.9);
      const w=want.walk||0,wk=min(1,w/1.2);phase+=w*dt*3.6;sway+=(wk-sway)*k3;
      body.position.y=sin(t*1.5)*.004+abs(sin(phase))*.028*sway;body.rotation.set((want.lean||0)+.05*sway,sin(phase)*.05*sway+(want.twist||0),sin(t*.7)*.012*(1-sway)+cos(phase)*.02*sway);
      head.rotation.y+=(clamp(want.yaw||0,-1.2,1.2)-head.rotation.y)*k3;head.rotation.x+=((want.pitch||0)+(want.talk?sin(t*3.1)*.035:0)-head.rotation.x)*k3;head.rotation.z+=(sin(t*.55)*.035+(want.tilt||0)-head.rotation.z)*k3;
      arms.forEach((a,i)=>{const T=V(...want.arms[i]);if(sway>.01&&!want.hold?.[i])T.z+=sin(phase+(i?0:PI))*.22*sway;a.at.lerp(T,k);const S=V(a.s*.200,1.355,0),W=a.at.clone(),d=V().subVectors(W,S).normalize();W.addScaledVector(d,-.05);const E=bend(S,W,.285,.265,V(a.s*.8,-1,-.45));put(a.up,S,E);put(a.lo,E,W);
        const y=V().subVectors(a.at,W).normalize();if(y.lengthSq()<.5)y.copy(d);const z=V(...(want.palm?.[i]||[0,-1,.25]));z.addScaledVector(y,-z.dot(y)).normalize();const x=V().crossVectors(y,z);a.hand.position.copy(W);a.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))});
      for(const l of legs){const f=phase+(l.s>0?PI:0),S=V(l.s*.092,.90,0),W=V(l.s*.10,.115+max(0,cos(f))*.13*sway,sin(f)*.30*sway),E=bend(S,W,.41,.41,V(l.s*.12,0,1));put(l.up,S,E);put(l.lo,E,W);l.foot.position.set(W.x,W.y-.065,W.z);l.foot.rotation.x=-max(0,cos(f))*.4*sway}
    }}}
