// Endless world: regions, chunks, lanterns, creatures. Same place, same scenery, every visit.
import * as THREE from 'three';
import {U,worldMaterial,fallMaterial,mistMaterial,spiritMaterial,waveH} from './shaders.js';
import {makeCatalogue,leafTexture,waterLantern,skyLantern,jelly,manta,spiritFish,rng} from './flora.js';
import {stoneMaterial} from './rock.js';
import {neonText,swirlMaterial} from './bar.js';
import {LANDS,addLands} from './lands.js';
import {makeWonders} from './wonders.js';
import {Build,M,tube,col,hangLamp} from './flora.js';
const CH=180,VIEW=4,RG=640,{sin,cos,floor,hypot,max,min,PI}=Math,TAU=PI*2;
const abs2=Math.abs,hash=(x,y,s=0)=>{let n=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(s+7,83492791);n=Math.imul(n^n>>>15,2246822519);return(n^n>>>13)>>>0};
export const REGIONS=[
  {name:'Lantern Shallows',w:{islet:3,house:3,string:3,lily:1,isle:1,pillar:.5},lan:9},
  {name:'The Hanging Isles',w:{isle:6,pillar:2,islet:1,arch:.6,cliff:.5},lan:4},
  {name:'Willow Reach',w:{willow:5,lily:3,islet:1.5,isle:1.2,cliff:.5},lan:5},
  {name:'The Neon Reef',w:{reef:6,lily:1,islet:1,isle:1.3,arch:.5},lan:4},
  {name:'The Stone Giants',w:{pillar:5,arch:3,cliff:2.2,isle:2,reef:.6},lan:4},...LANDS];
export function regionAt(x,z){let b=1e9,k=0;const X=floor(x/RG),Z=floor(z/RG);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=X+i,c=Z+j,h=hash(a,c,3),px=(a+.25+.5*(h%997)/997)*RG,pz=(c+.25+.5*((h>>>10)%997)/997)*RG,d=hypot(px-x,pz-z);if(d<b){b=d;k=(((X+i)*3+(Z+j)*4+6)%10+10)%10}}
  return hypot(x,z)<230?0:k}
// a composed opening view, so the first look is a good one
const OPEN=[['isle',3,62,40,-190,1],['isle',1,-95,58,-265,2],['isle',0,128,64,-330,4],['isle',2,-40,74,-420,0],['willow',0,-46,0,-92,.4],['arch',0,16,0,-175,.25],['pillar',1,-150,0,-300,1],['pillar',0,150,0,-215,3],['pillar',3,70,0,-400,2],['house',0,40,0,-66,-.7],['string',0,-22,0,-48,.5],['islet',2,88,0,-108,0],['reef',0,-92,0,-160,1],['lily',0,-19,0,-30,0],['lily',2,22,0,-34,2],['isle',4,-150,46,-90,1],['islet',1,75,0,60,1],['willow',1,-70,0,70,2]];

export async function makeWorld(scene,lite,progress){
  const cat=await makeCatalogue(lite,f=>progress(f*.72),addLands),wonders=await makeWonders(f=>progress(.72+f*.28)),map=leafTexture(),rock=worldMaterial('rock'),leaf=worldMaterial('leaf',{map,alphaTest:.35,side:THREE.DoubleSide,alphaToCoverage:!lite}),plain=worldMaterial('plain'),stone=stoneMaterial(),fallM=fallMaterial(),mistM=mistMaterial();
  const chunks=new Map(),litIds=new Set(),group=new THREE.Group();scene.add(group);
  const fallG=new THREE.PlaneGeometry(1,1,5,26);fallG.translate(0,-.5,0);{const u=fallG.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,1-u.getY(i))}
  const NL=700,lanG=waterLantern(),lanA=new THREE.InstancedBufferAttribute(new Float32Array(NL),1);lanG.setAttribute('aLit',lanA);const lan=new THREE.InstancedMesh(lanG,plain,NL);lan.frustumCulled=false;lan.count=0;scene.add(lan);
  const NS=190,AMB=90,skyG=skyLantern(),skyA=new THREE.InstancedBufferAttribute(new Float32Array(NS),1);skyG.setAttribute('aLit',skyA);const sky=new THREE.InstancedMesh(skyG,worldMaterial('plain',{side:THREE.DoubleSide}),NS);sky.frustumCulled=false;scene.add(sky);
  const NM=260,mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mistM,NM);mist.frustumCulled=false;mist.count=0;mist.renderOrder=5;scene.add(mist);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3();
  const near=[];let lanN=0,hidden=false;
  // doors home: a ring of light standing in the water, with the bar's name over it
  const porG=(()=>{const B=new Build,P=col(0xff3fae),T=col(0x2ff5e6),D=col(0x2a2028);B.geo(new THREE.TorusGeometry(4.3,.10,12,90),M(0,2.5,0),T,[1.7,0,0]);B.geo(new THREE.TorusGeometry(4.62,.20,12,90),M(0,2.5,0),p=>[D,[0,0,0]]);B.geo(new THREE.TorusGeometry(4.92,.045,8,90),M(0,2.5,0),P,[1.6,0,0]);
    B.geo(new THREE.CapsuleGeometry(.72,4.3,6,20),M(0,8.42,0,0,0,PI/2,1,1,.12),col(0x1a1024));for(const f of[1,-1]){neonText(B,'ARROW’S',0,7.98,f*.14,.88,P,1.3,f);tube(B,[[f*.9,7.62,0],[-f*.9,7.62,0]],.04,.04,T,[1.5,0,0],6)}for(const s of[-1,1])hangLamp(B,s*4.8,3.2,0,1.0,.34);return B.done()})(),porM=swirlMaterial(),porD=new THREE.CircleGeometry(4.3,64);
  function portal(c,x,z,ry){const g=new THREE.Group(),a=new THREE.Mesh(porG,rock),b=new THREE.Mesh(porD,porM);b.position.y=2.5;b.renderOrder=4;g.add(a,b);g.position.set(x,0,z);g.rotation.y=ry;c.g.add(g);c.por.push({x,z,nx:sin(ry),nz:cos(ry),d:1e9})}

  function place(c,kind,vi,x,y,z,ry,sc=1){
    const v=cat[kind][vi%cat[kind].length],g=new THREE.Group();if(v.low!==undefined)y=Math.max(y,9-v.low*sc);g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(sc);
    const it={x,z,v,kind,s:null,l:null,p:null};if(v.stone){const a=new THREE.Mesh(v.stone[2],stone);a.castShadow=a.receiveShadow=true;if(y<=5)a.layers.enable(1);g.add(a);it.s=a}if(v.solid){const a=new THREE.Mesh(v.solid[1],rock);it.p=a;a.castShadow=a.receiveShadow=true;g.add(a)}if(v.leaf){const b=new THREE.Mesh(v.leaf[2],leaf);b.castShadow=true;b.receiveShadow=true;g.add(b);it.l=b}c.items.push(it);
    if(y>5&&v.fall){const f=new THREE.Mesh(fallG,fallM);f.position.set(v.fall[0],v.fall[1],v.fall[2]);f.rotation.y=PI/2-v.fall[3];f.scale.set(2.6+v.R*.05,y/sc+1,1);f.renderOrder=3;g.add(f);g.updateMatrixWorld(true);const w=f.getWorldPosition(new THREE.Vector3());for(let i=0;i<2;i++)c.mist.push([w.x+sin(ry)*2,.5+i*2,w.z,20+i*12,10+i*7])}
    if(y>5)c.floats.push({g,y,ph:x*.03+z*.05,a:.8+(vi%3)*.3});
    const rot=(X,Z)=>[x+(X*cos(ry)+Z*sin(ry))*sc,z+(-X*sin(ry)+Z*cos(ry))*sc];
    // how tall it is, for anyone flying past
    if(v.top===undefined){v.top=0;for(const m of[v.stone,v.solid])if(m){m[0].computeBoundingBox();v.top=max(v.top,m[0].boundingBox.max.y)}}const top=y+v.top*sc;
    if(v.low!==undefined)c.air.push([x,z,v.R*.98*sc,y+v.low*sc*.8,y+9*sc]);
    if(v.span)for(const t of[.16,.27,.38,.5,.62,.73,.84]){const [W,H,k]=v.span,Y=(sin(PI*t)**.8*H*(1+k*(t-.5))-6)*sc,[X,Z]=rot(-cos(PI*t)*W,0);c.air.push([X,Z,5.5*sc,Y-5.5*sc,Y+6*sc])}
    if(y<=5&&v.rad)c.hit.push([x,z,v.rad*sc,top]);if(v.feet)for(const f of v.feet)c.hit.push([...rot(f[0],f[1]),f[2]*sc,v.span?12*sc:f[3]?f[3]*sc:top]);if(v.roof)for(const f of v.roof)c.air.push([...rot(f[0],f[1]),f[2]*sc,f[3]*sc,f[4]*sc]);
    if(kind==='pillar'||kind==='arch'||kind==='cliff')c.mist.push([x+12,3,z+10,90,26],[x-16,8,z-12,70,20]);
    c.g.add(g);
  }
  function lanternRow(c,r,cx,cz,n){ // loose curving trails of lanterns to follow
    let x=cx,z=cz,a=r()*TAU;for(let i=0;i<n;i++){if(!(abs2(x)<16&&z>55&&z<120)&&!c.hit.some(h=>hypot(h[0]-x,h[1]-z)<h[2]+3)){const id=`${Math.round(x)},${Math.round(z)}`;c.lan.push({x,z,id,ph:r()*6,on:r()<.4||litIds.has(id)?1:0,lit:0,s:.85+r()*.5});c.lan.at(-1).lit=c.lan.at(-1).on}a+=(r()-.5)*.9;x+=cos(a)*(8+r()*7);z+=sin(a)*(8+r()*7)}
  }
  function build(cx,cz){
    const c={x:(cx+.5)*CH,z:(cz+.5)*CH,g:new THREE.Group(),hit:[],air:[],lan:[],floats:[],mist:[],items:[],por:[]},r=rng(hash(cx,cz)),reg=REGIONS[regionAt((cx+.5)*CH,(cz+.5)*CH)];
    const opening=cx>=-1&&cx<=0&&cz>=-3&&cz<=0;
    const site=wonders.siteAt(cx,cz),w=site&&wonders.place(c,cx,cz,site),clear=w?(w.big?w.T.r+42:22):0;
    if(opening){for(const o of OPEN)if(floor(o[2]/CH)===cx&&floor(o[4]/CH)===cz)place(c,...o)}
    else for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=(cx+(i+.25+r()*.5)/2)*CH,z=(cz+(j+.25+r()*.5)/2)*CH;if(r()<.27||hypot(x,z)<70||w&&hypot(x-w.x,z-w.z)<clear+(reg.w.cave?18:0))continue;
      let t=0;for(const k in reg.w)t+=reg.w[k];t*=r();let k;for(k in reg.w)if((t-=reg.w[k])<0)break;place(c,k,r()*12|0,x,k==='isle'?32+r()*52:k==='planet'?26+r()*50:0,z,r()*TAU,k==='isle'?.75+r()*.75:.9+r()*.35);
      if(k!=='isle'&&!w&&r()<(reg.air?.05:.28))place(c,'isle',r()*9|0,x+(r()-.5)*50,60+r()*40,z+(r()-.5)*50,r()*TAU,.6+r()*.5)}
    const n=opening?9:reg.lan;for(let i=0;i<2;i++)lanternRow(c,r,(cx+r())*CH,(cz+r())*CH,n);
    if(cx===0&&cz===-1)[[5,-24],[9,-37],[6,-51],[12,-66],[22,-84],[1,-104],[26,-122],[4,-142]].forEach(([x,z],i)=>{const id=`o${i}`,on=i%3===2||litIds.has(id)?1:0;c.lan.push({x,z,id,ph:i,on,lit:on,s:1.1})});
    if(r()<.7)c.mist.push([(cx+r())*CH,2+r()*5,(cz+r())*CH,80+r()*70,14+r()*14]);
    {const q=rng(hash(cx,cz,91));if(cx===-1&&cz===-1)portal(c,-31,-62,.5);else if(!opening&&q()<.17){for(let k=0;k<8;k++){const x=(cx+.15+q()*.7)*CH,z=(cz+.15+q()*.7)*CH;if(hypot(x,z)>150&&!c.hit.some(h=>hypot(h[0]-x,h[1]-z)<h[2]+15)){portal(c,x,z,q()*PI);break}}}}
    group.add(c.g);c.g.traverse(o=>{if(o.isMesh||o.isGroup)o.updateMatrix()});return c;
  }
  function refresh(){let i=0;for(const c of chunks.values())for(const m of c.mist)if(i<NM)mist.setMatrixAt(i++,m4.makeScale(m[3],m[4],1).setPosition(m[0],m[1],m[2]));mist.count=i;mist.instanceMatrix.needsUpdate=true}
  let last='';
  function stream(x,z,all){const X=floor(x/CH),Z=floor(z/CH);let best=null,bd=1e9;
    if(all||last!==X+','+Z){last=X+','+Z;for(const [k,c] of chunks){const [a,b]=k.split(',').map(Number);if(hypot(a-X,b-Z)>VIEW+1.5){group.remove(c.g);wonders.gone(c);chunks.delete(k)}}}
    for(let i=-VIEW;i<=VIEW;i++)for(let j=-VIEW;j<=VIEW;j++){const d=hypot(i,j);if(d>VIEW+.3)continue;const k=(X+i)+','+(Z+j);if(!chunks.has(k)){if(all)chunks.set(k,build(X+i,Z+j));else if(d<bd){bd=d;best=[X+i,Z+j,k]}}}
    if(best)chunks.set(best[2],build(best[0],best[1]));if(best||all){refresh();api.version++}
  }
  // sky lanterns: some always drifting around you, the rest are the ones you let go
  const sl=[...Array(NS)].map((_,i)=>({x:(Math.random()-.5)*420,y:8+Math.random()*95,z:(Math.random()-.5)*420,v:.25+Math.random()*.5,ph:Math.random()*9,s:.9+Math.random()*.7,lit:i<AMB?1:0,free:i>=AMB,vx:0,vz:0}));let ni=AMB;
  const jG=jelly(),mG=manta(),jm=[[0x2fc8ff,0xff8ae0],[0x9a5cff,0x6ffff0],[0xff5cb8,0xffd0a0]].map(c=>spiritMaterial(...c)),mm=[[0x1f9fe0,0x8ffff0],[0x6a4cff,0xff9af0]].map(c=>spiritMaterial(...c,true));
  const jel=[...Array(lite?8:15)].map((_,i)=>{const o=new THREE.Mesh(jG,jm[i%3]);o.x=(Math.random()-.5)*300;o.z=(Math.random()-.5)*300;o.h=6+Math.random()*24;o.ph=Math.random()*9;o.sc=.8+Math.random()*1.5;scene.add(o);return o});
  const man=[...Array(7)].map((_,i)=>{const o=new THREE.Mesh(mG,mm[i%2]);o.i=i;o.sc=1.3+(i*37%5)*.28;scene.add(o);return o});const mc=new THREE.Vector3(0,0,-120);
  // a school of glowing fish that leaps beside the boat
  const fishG=spiritFish(),fishM=worldMaterial('plain',{side:THREE.DoubleSide,roughness:.35}),fish=[...Array(7)].map((_,i)=>{const o=new THREE.Mesh(fishG,fishM);o.visible=false;o.frustumCulled=false;scene.add(o);return Object.assign(o,{t:-9,i})});let leap=6;
  const api={splash:null,fixed:[],portals:[],
    hide(on,part){hidden=on;group.visible=lan.visible=sky.visible=mist.visible=!on;for(const o of[...jel,...man])o.visible=!on;if(on)for(const o of fish)o.visible=false;for(const c of chunks.values())c.g.visible=!(part&&c.z>170);api.part=!!part},
    mirrored(on){for(const c of chunks.values())for(const o of c.items){if(o.p)o.p.visible=!on||o.d<150;if(o.l)o.l.visible=!on||o.d<300}lan.count=on?min(lanN,220):lanN},detail:lite?70:130,version:0,group,stone,hits:[],airHits:[],lanterns:near,litIds,rock,leaf,plain,mistM,stream,chunks,
    jel,man,sl,cat,wonders,release(x,y,z,v=1){const l=sl[ni];ni=ni+1<NS?ni+1:AMB;return Object.assign(l,{x,y,z,v:v*(1+Math.random()*.4),vx:(Math.random()-.5)*.7,vz:(Math.random()-.5)*.7,lit:.01,s:.95+Math.random()*.4,born:U.uTime.value})},
    update(t,dt,bx,bz,h=0,v=0){
      stream(bx,bz);api.hits.length=0;api.airHits.length=0;api.portals.length=0;let n=0;near.length=0;for(const h of api.fixed)if(hypot(h[0]-bx,h[1]-bz)<130)api.hits.push(h);
      const list=[...chunks.values()].sort((a,b)=>hypot(a.x-bx,a.z-bz)-hypot(b.x-bx,b.z-bz));for(const c of list){for(const o of c.items){const d=hypot(o.x-bx,o.z-bz)-(o.kind==='cliff'||o.kind==='cave'?30:o.kind==='arch'?22:8);const D=api.detail,near=d<115;o.d=d;for(const m of[o.s,o.p,o.l])if(m)m.castShadow=near;if(o.s)o.s.geometry=o.v.stone[d<D?0:d<D+190?1:2];if(o.p)o.p.geometry=o.v.solid[d<D+15?0:1];if(o.l)o.l.geometry=o.v.leaf[d<D*1.3?0:d<D+190?1:2]}for(const f of c.floats)f.g.position.y=f.y+sin(t*.22+f.ph)*f.a;for(const h of c.hit)if(hypot(h[0]-bx,h[1]-bz)<130)api.hits.push(h);for(const h of c.air)if(hypot(h[0]-bx,h[1]-bz)<90)api.airHits.push(h);for(const o of c.por){o.d=hypot(o.x-bx,o.z-bz);if(o.d<40)api.portals.push(o)}
        for(const l of c.lan){const d=hypot(l.x-bx,l.z-bz);if(d>430||n>=NL||api.part&&l.z>66)continue;l.lit+=((l.on?1:.07)-l.lit)*Math.min(1,dt*2.2);if(d<90)near.push(l),l.d=d;
          const y=waveH(l.x,l.z,t);e.set(sin(t*.9+l.ph)*.09,l.ph+t*.05,cos(t*.8+l.ph)*.09);m4.compose(p.set(l.x,y,l.z),q.setFromEuler(e),s.setScalar(l.s*1.25));lan.setMatrixAt(n,m4);lanA.array[n++]=l.lit+(l.pop||0);if(l.pop)l.pop=Math.max(0,l.pop-dt*1.2)}}
      lan.count=lanN=n;lan.instanceMatrix.needsUpdate=lanA.needsUpdate=true;
      const wr=(v,c,w)=>((v-c+w/2)%w+w)%w-w/2+c;
      sl.forEach((l,i)=>{l.y+=l.v*dt;l.x+=(l.vx+.25+sin(t*.2+l.ph)*.2)*dt;l.z+=(l.vz+cos(t*.17+l.ph)*.2)*dt;let k=l.lit;
        if(!l.free){l.x=wr(l.x,bx,420);l.z=wr(l.z,bz,420);if(l.y>110){l.y=5}k=Math.min(1,(l.y-5)/8,(110-l.y)/18)}else if(l.lit>0){const a=t-l.born;k=l.lit=Math.max(0,Math.min(1,a*1.4+.05,(75-a)/12))}
        e.set(sin(t*.7+l.ph)*.1,l.ph,cos(t*.6+l.ph)*.1);m4.compose(p.set(l.x,l.y,l.z),q.setFromEuler(e),s.setScalar(k<=0?0:l.s*Math.min(1,k*2)));sky.setMatrixAt(i,m4);skyA.array[i]=k});sky.instanceMatrix.needsUpdate=skyA.needsUpdate=true;
      for(const o of jel){o.x=wr(o.x+.35*dt,bx,300);o.z=wr(o.z+.2*sin(o.ph)*dt,bz,300);o.position.set(o.x,o.h+sin(t*.35+o.ph)*2.4,o.z);const ed=Math.min(1,(150-Math.max(Math.abs(o.x-bx),Math.abs(o.z-bz)))/25);const pk=t-(o.pk??-99),bo=pk<3?1+.42*sin(pk*7)*Math.exp(-pk*1.5):1;if(pk<3)o.h+=dt*2.2*Math.exp(-pk);else if(o.h>30)o.h-=dt*.4;o.scale.set(o.sc*bo,o.sc*(2-bo),o.sc*bo).multiplyScalar(Math.max(.001,ed));o.rotation.set(.12*sin(t*.4+o.ph),o.ph,.12*cos(t*.3+o.ph))}
      leap-=dt;if(leap<0){leap=11+Math.random()*13;const sd=Math.random()<.5?-1:1;fish.forEach((o,i)=>{const f=[-sin(h),-cos(h)],a=9+Math.random()*9+v*.9,b=sd*(6+Math.random()*8);Object.assign(o,{x:bx+f[0]*a-f[1]*b,z:bz+f[1]*a+f[0]*b,h:h+(Math.random()-.5)*.35,t:-i*.24-Math.random()*.2,sp:max(5,v*.75)+Math.random()*2,H:1.6+Math.random()*1.5,D:1.25+Math.random()*.35,hops:2,in:0});o.scale.setScalar(.8+Math.random()*.55)})}
      for(const o of fish){if(!(o.hops>0)){o.visible=false;continue}o.t+=dt;if(o.t<0){o.visible=false;continue}const u=o.t/o.D;if(u>=1){api.splash?.(o.x,o.z,1);o.hops--;o.t=-.45;o.in=0;o.x-=sin(o.h)*o.sp*.45;o.z-=cos(o.h)*o.sp*.45;continue}if(!o.in){o.in=1;api.splash?.(o.x,o.z,.6)}o.x-=sin(o.h)*o.sp*dt;o.z-=cos(o.h)*o.sp*dt;o.visible=true;o.position.set(o.x,-.5+sin(PI*u)*(o.H+.5),o.z);o.rotation.set(Math.atan2(cos(PI*u)*PI*(o.H+.5)/o.D,o.sp),o.h+sin(t*14+o.i)*.10,0,'YXZ')}
      mc.x+=(bx-mc.x)*dt*.05;mc.z+=(bz-40-mc.z)*dt*.05;for(const o of man){const a=t*.055+o.i*.21+(o.i%2)*.08,R=95+o.i%3*11;o.position.set(mc.x+cos(a)*R,34+o.i%4*5+sin(t*.3+o.i)*3,mc.z+sin(a)*R);const pk=min(1,(t-(o.pk??-99))/2.6),ro=pk*pk*(3-2*pk)*TAU;o.rotation.set(0,-a+PI,.22+.08*sin(t*.5+o.i)+ro,'YXZ');o.scale.setScalar(o.sc)}
    }};
  return api;
}
