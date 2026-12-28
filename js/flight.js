// Off the water: ramps, hoops, boost rings, wind, whirlpools, sky rivers, wings. Nothing here can hurt you or be failed.
import * as THREE from 'three';
import {U,US,waveH,worldMaterial} from './shaders.js';
import {Build,M,tube,crystal,fern,mushroom,hangLamp,rope} from './flora.js';
import {rng,noise,col,lerpC} from './util.js';
const {sin,cos,min,max,abs,hypot,PI,exp,floor,sqrt,atan2,sign}=Math,TAU=PI*2,clamp=(v,a,b)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const CH=180,hash=(x,y,s=0)=>{let n=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(s+7,83492791);n=Math.imul(n^n>>>15,2246822519);return(n^n>>>13)>>>0};
const SEAT=.52; // how far the waterline sits above whatever the keel rests on
// sizes: length, width, height at the lip, then how high and long the flight after it is
const SIZES=[{L:20,W:8.4,H:4.0,up:4.5},{L:27,W:9.6,H:6.4,up:10},{L:36,W:11,H:9.6,up:21}].map(o=>{const k=1.7*(o.H+.55)/o.L,c=k*k/(4*o.up),h0=o.H+SEAT;return{...o,k,c,D:(k+sqrt(k*k+4*c*h0))/(2*c)}});
const prof=(o,s)=>-.55+(o.H+.55)*max(0,s/o.L)**1.7;
const HUES=[0x2ff5e6,0xff4fb8,0xffc04a,0xa06bff,0x5dff9a].map(col),HOT=col(0xff7a2a);

// ---- shapes
function skin(B,o,wide,paint,lift=0,down=0,NS=40,NU=16){ // a curved sheet that follows the ramp
  const g=new THREE.BufferGeometry(),p=[],ix=[];for(let i=0;i<=NS;i++){const t=i/NS;for(let j=0;j<=NU;j++){const u=j/NU*2-1,w=wide(t);p.push(u*w,prof(o,t*o.L)+lift+(down?-down*(1-u*u*.6)*(1-t*.55):0)+(1-0)*.0,-t*o.L)}}
  for(let i=0;i<NS;i++)for(let j=0;j<NU;j++){const a=i*(NU+1)+j,b=a+NU+1;down?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();let n=0;B.geo(g,null,(q,nn)=>{const i=n/(NU+1)|0,j=n%(NU+1);n++;return paint(i/NS,j/NU*2-1,q)});g.dispose()}
function edge(B,o,wide,s,y,r,c,fx,t0=.02,t1=1){tube(B,Array.from({length:33},(_,i)=>{const t=mix(t0,t1,i/32);return[s*wide(t),prof(o,t*o.L)+y,-t*o.L]}),r,r,c,fx,8)}
const MODELS=[
 (o,r)=>{ // a giant leaf, curled up by the wind
  const B=new Build,G=col(0x1f8f5c),G2=col(0x8dffb0),D=col(0x0f4a38),half=o.W/2,wide=t=>half*(.80+.28*sin(PI*min(1,t*1.05))**.8+.05*abs(sin(t*46)))*(t>.93?1-(t-.93)*2.2:1);
  skin(B,o,wide,(t,u)=>{const v=abs(((t*11-abs(u)*2.6)%1+1)%1-.5),rib=ss(.09,.03,v),mid=ss(.07,.02,abs(u));return[lerpC(lerpC(G,D,abs(u)*.45+.2*noise(t*9,u*4,1)),G2,max(rib*.75,mid)),[max(rib*.55,mid*.9)+ss(.9,1,abs(u))*.5,0,0]]},.04,0,150,40);
  skin(B,o,wide,()=>[D,[0,0,0]],0,.5);
  for(const s of[-1,1])edge(B,o,wide,s,.04,.10,G2,[.9,0,0]);
  for(const [t,x] of[[.5,-.5],[.5,.5],[.82,0]]){const y=prof(o,t*o.L),z=-t*o.L;tube(B,[[x*half*1.5,-5,z+3],[x*half*1.25,y*.2,z+1.4],[x*half,y*.7,z+.3],[x*half*.85,y-.15,z]],.55,.22,t=>lerpC(D,G,t),[0,0,0],12)}
  for(let i=0;i<5;i++)fern(B,(i%2?1:-1)*(half+1.2+r()),-.4,-r()*o.L*.6-1,.9+r()*.8,G2,r);return B.done()},
 (o,r)=>{ // an old slipway with lanterns
  const B=new Build,W=o.W/2,w=()=>W,C=[0x8a5a36,0x774a2b,0x9a6a40].map(col),D=col(0x3a2519),n=o.L*1.7|0,box=new THREE.BoxGeometry(1,1,1);
  for(let i=0;i<n;i++){const t=(i+.5)/n,s=t*o.L,a=Math.atan((prof(o,s+.1)-prof(o,s-.1))/.2),c=C[r()*3|0].map(v=>v*(.75+r()*.4));B.geo(box,M((r()-.5)*.12,prof(o,s)-.03,-s,a,0,(r()-.5)*.012,W*2,.11,o.L/n-.045),c)}
  for(const s of[-.8,0,.8])tube(B,Array.from({length:20},(_,i)=>{const t=i/19;return[s*W,prof(o,t*o.L)-.22,-t*o.L]}),.16,.16,D,[0,0,0],7);
  for(let i=1;i<=4;i++){const t=i/4.15,y=prof(o,t*o.L),z=-t*o.L;for(const s of[-1,1]){tube(B,[[s*W*.86,-6,z],[s*W*.86,y-.1,z]],.20,.16,D,[0,0,0],9)}if(y>2)tube(B,[[-W*.86,.4,z],[W*.86,y-.5,z]],.09,.09,D,[0,0,0],6)}
  const P=[];for(const s of[-1,1])for(const t of[.04,.5,.97]){const y=prof(o,t*o.L),z=-t*o.L,x=s*(W+.55);tube(B,[[x,-4,z],[x,y+3.2,z],[x-s*.25,y+3.5,z]],.12,.08,D,[0,0,0],7);hangLamp(B,x-s*.25,y+3.5,z,.7,.42);P.push([x,y+3.1,z])}
  for(const i of[0,1,3,4])rope(B,P[i],P[i+1],.8,3,.26);for(const s of[-1,1])edge(B,o,w,s*1.0,.10,.07,HUES[2],[1.2,0,0]);return B.done()},
 (o,r)=>{ // a wave of crystal, caught as it broke
  const B=new Build,A=col(0x2a4fd0),C=col(0x7de8ff),V=col(0xb48aff),half=o.W/2,wide=t=>half*(1.06-.12*t);
  B.tag=1;skin(B,o,wide,(t,u)=>{const n=noise(u*3,t*9,2)*.5+.5;return[lerpC(lerpC(A,V,t*.8),C,n*.6),[.10+n*.16,0,0]]},.04,0,60,20);skin(B,o,wide,(t,u)=>[lerpC(A,V,t),[.12,0,0]],0,1.5,60,20);B.tag=0;
  for(const s of[-1,1]){edge(B,o,wide,s,.06,.11,C,[1.1,0,0]);for(let i=0;i<6;i++){const t=.05+i*.17,x=s*(wide(t)+.5+r()*.5);crystal(B,x,prof(o,t*o.L)*.55-.4,-t*o.L,.55+r()*.5+t*.6,i%2?C:V,r,5)}}
  for(let i=0;i<7;i++){const t=.42+r()*.5,x=(r()-.5)*half*1.3;crystal(B,x,-1.5,-t*o.L,1.0+t*.7,i%2?A:V,r,4)}return B.done()}];
const LANE=[.72,.80,.78];
function lane(o,k){const p=[],uv=[],ix=[],N=40,g=new THREE.BufferGeometry(),w=o.W/2*k;for(let i=0;i<=N;i++)for(let j=0;j<=6;j++){const t=i/N*.985,u=j/3-1;p.push(u*w,prof(o,t*o.L)+.13,-t*o.L);uv.push(u,t*o.L/3.4)}for(let i=0;i<N;i++)for(let j=0;j<6;j++){const a=i*7+j;ix.push(a,a+1,a+7,a+7,a+1,a+8)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}

// ---- light
const FOG=`uniform vec3 fogColor;uniform float fogDensity;float fogK(vec3 w){float d=length(w-cameraPosition)*fogDensity*.8;return exp(-d*d);}`,ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide};
const VW='varying vec2 v;varying vec3 vW;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const laneMat=c=>new THREE.ShaderMaterial({...ADD,uniforms:{...US,c:{value:new THREE.Color(...c)}},vertexShader:VW,fragmentShader:`varying vec2 v;varying vec3 vW;uniform vec3 c;uniform float uTime,uGlow;${FOG}void main(){float k=fract(v.y+abs(v.x)*.55-uTime*.9),e=smoothstep(1.,.8,abs(v.x));float a=smoothstep(.0,.10,k)*smoothstep(.34,.16,k);gl_FragColor=vec4(c*a*e*(.55+uGlow*.45)*fogK(vW),1.);}`});
const INST='attribute vec3 aC;attribute vec4 aK;varying vec3 vC,vW;varying vec4 vK;varying vec2 v;varying vec3 vN;uniform float uTime;';
const hoopMat=()=>new THREE.ShaderMaterial({uniforms:US,vertexShader:`${INST}void main(){v=uv;vC=aC;float t=uTime-aK.y,p=t<0.?0.:exp(-t*2.6)*smoothstep(0.,.05,t);vK=vec4(aK.x,p,aK.zw);vec3 q=position*(1.+p*.42);q+=normal*p*.012;vec4 w=instanceMatrix*vec4(q,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vC,vW,vN;varying vec4 vK;varying vec2 v;uniform float uTime,uGlow;${FOG}void main(){float a=v.x*6.2832,n=vK.w>.5?10.:6.;float run=pow(.5+.5*sin(a*n-uTime*(vK.w>.5?7.:2.6)+vK.z),3.);float f=pow(1.-abs(dot(normalize(cameraPosition-vW),normalize(vN))),1.5);vec3 hot=mix(vC,vec3(1.),.35+.4*run);vec3 c=mix(hot,vC,f)*(.55+run*.85+.25*uGlow)*mix(.16,1.,vK.x)+(vC*1.5+.18)*vK.y*1.1;gl_FragColor=vec4(mix(fogColor,c,fogK(vW)),1.);}`});
const filmMat=()=>new THREE.ShaderMaterial({...ADD,uniforms:US,vertexShader:`${INST}void main(){v=uv*2.-1.;vC=aC;float t=uTime-aK.y;vK=vec4(aK.x,t,aK.zw);vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vC,vW;varying vec4 vK;varying vec2 v;uniform float uTime,uGlow;uniform sampler2D uNoise;${FOG}void main(){float r=length(v),a=atan(v.y,v.x);float n=texture2D(uNoise,v*.22+vec2(uTime*.03,vK.z)).r;float irid=.5+.5*sin(r*9.+n*14.-uTime*1.4);vec3 rain=.5+.5*cos(6.283*(n*1.5+r*.6+vec3(0.,.33,.67)));float s=.035+.30*pow(r,5.);s*=mix(.25,1.,vK.x);
 if(vK.w>.5){float ch=fract(r*2.2+uTime*1.3);s+=.16*smoothstep(.75,1.,ch)*vK.x*(1.-r*.4);}float w=vK.y<0.||vK.y>1.6?0.:exp(-pow((r-vK.y*1.5)*7.,2.))*(1.-vK.y/1.6)*.38;gl_FragColor=vec4((mix(vC,rain,.45)*s*(.6+irid*.6)+(vC*.7+.3)*w)*smoothstep(1.,.97,r)*(.6+uGlow*.5)*fogK(vW),1.);}`});
const windMat=()=>new THREE.ShaderMaterial({...ADD,uniforms:US,vertexShader:VW,fragmentShader:`varying vec2 v;varying vec3 vW;uniform float uTime,uGlow;uniform sampler2D uNoise;${FOG}void main(){float y=v.y;float tw=v.x*6.+y*2.2-uTime*.10;float n=texture2D(uNoise,vec2(tw*.5,y*.35-uTime*.16)).r,m=texture2D(uNoise,vec2(tw*1.7+.3,y*.22-uTime*.27)).a;float s=pow(smoothstep(.48,.78,n),2.)*.8+pow(smoothstep(.55,.80,m),2.);vec3 c=mix(vec3(.45,1.,.9),vec3(.75,.7,1.),y);gl_FragColor=vec4(c*s*.42*smoothstep(0.,.06,y)*smoothstep(1.,.6,y)*(.6+uGlow*.5)*fogK(vW),1.);}`});
const riverMat=()=>new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:US,vertexShader:`varying vec2 v;varying vec3 vW,vN;void main(){v=uv;vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;varying vec3 vW,vN;uniform float uTime,uGlow;uniform vec3 uSunCol,uSun,uRimC;uniform sampler2D uNoise;${FOG}void main(){float u=v.x,s=v.y;vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec2 q=vec2(u*.35,s*.016-uTime*.11);vec4 a=texture2D(uNoise,q),b=texture2D(uNoise,vec2(u*.9+.4,s*.045-uTime*.24)),c=texture2D(uNoise,vec2(u*1.6,s*.10-uTime*.42));N=normalize(N+vec3(b.g-.5,0.,b.b-.5)*1.3+vec3(c.g-.5,0.,c.b-.5)*.8);
 float fr=pow(1.-max(dot(N,V),0.),3.),fast=smoothstep(.55,.95,1.-abs(normalize(vN).y)+.35);float foam=smoothstep(.55,.78,b.r*.5+c.a*.5+abs(u)*abs(u)*.22+fast*.07);float st=pow(smoothstep(.60,.85,a.r*.5+c.r*.5),2.);
 vec3 deep=mix(vec3(.02,.16,.42),vec3(.20,.06,.46),.5+.5*sin(s*.02+uTime*.1)),lit=mix(vec3(.10,.85,.95),vec3(.75,.45,1.),.5+.5*sin(s*.025+1.5));vec3 k=deep*(.7+uSunCol*.5)+lit*(.10+fr*.6)*(.6+uGlow*.35)+fogColor*fr*.5+lit*st*uGlow*.7;k=mix(k,vec3(.82,.97,1.)*(.35+.45*length(uSunCol))+lit*.12*uGlow,foam*.75);
 k+=uSunCol*pow(max(dot(reflect(-V,N),uSun),0.),90.)*1.6;float e=smoothstep(.90,.97,abs(u));k+=lit*e*(1.1+uGlow*.5);float f=fogK(vW);gl_FragColor=vec4(mix(fogColor,k,f),mix(.86,1.,max(foam,e))*smoothstep(0.,3.,s)*smoothstep(.0,.25,f));}`});
const wingMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...US,k:{value:0},c1:{value:new THREE.Color(0x2ff5e6)},c2:{value:new THREE.Color(0xff5cc8)}},vertexShader:`attribute vec2 vein;varying vec2 v,vV;varying vec3 vW,vN;uniform float uTime;void main(){v=uv;vV=vein;vec3 p=position;p.y+=sin(uTime*3.2-uv.x*2.6+uv.y*2.)*uv.x*uv.x*.30;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec2 v,vV;varying vec3 vW,vN;uniform float uTime,uGlow,k;uniform vec3 c1,c2,uSunCol;uniform sampler2D uNoise;void main(){float n=texture2D(uNoise,v*vec2(.7,.5)+uTime*.01).r;float fan=abs(fract(vV.x*7.)-.5)*2.,cross=abs(fract(v.x*9.+vV.x*2.+n*.8)-.5)*2.;float ve=smoothstep(.80,1.,fan)+.6*smoothstep(.88,1.,cross);float rim=smoothstep(.88,1.,v.x)+smoothstep(.07,.0,min(v.y,1.-v.y));float fr=pow(1.-abs(dot(normalize(cameraPosition-vW),normalize(vN))),2.);vec3 c=mix(c1,c2,clamp(v.x*1.1+n*.5-.3,0.,1.));vec3 o=c*(.20+.35*n+fr*.6)*(.55+uGlow*.3+length(uSunCol)*.15)+(c*.7+.3)*(ve*.55+rim*.9)*(.6+uGlow*.35);gl_FragColor=vec4(o,clamp(.30+fr*.35+ve*.4+rim*.6,0.,.95)*k);}`});

function makeWings(){ // two pairs, like a dragonfly that thinks it is a manta
  const g=new THREE.BufferGeometry(),p=[],uv=[],ve=[],ix=[],X=20,Y=14;for(const [z0,sp,ch,sw,y0] of[[-1.5,6.6,2.5,-1.0,.10],[.7,4.9,2.2,1.6,-.05]]){const o=p.length/3;for(let i=0;i<=X;i++)for(let j=0;j<=Y;j++){const a=i/X,b=j/Y,w=ch*(.32+1.0*sin(PI*min(1,a*.80+.10))**.9)*sqrt(max(0,1-max(0,(a-.80)/.2)**2)),z=z0+sw*a**1.4+(b-.5)*w*(1+.06*sin(a*26)*b);p.push(a*sp,y0+sin(a*PI*.55)*.9,z);uv.push(a,b);ve.push(b*(1-a*.15)+a*.1,0)}for(let i=0;i<X;i++)for(let j=0;j<Y;j++){const a=o+i*(Y+1)+j,b=a+Y+1;ix.push(a,b,a+1,b,b+1,a+1)}}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('vein',new THREE.Float32BufferAttribute(ve,2));g.setIndex(ix);g.computeVertexNormals();
  const m=wingMat(),root=new THREE.Group(),L=new THREE.Group(),R=new THREE.Group();for(const [G,s] of[[R,1],[L,-1]]){const o=new THREE.Mesh(g,m);o.scale.x=s;o.frustumCulled=false;o.renderOrder=5;G.add(o);G.position.set(s*1.12,.62,0);root.add(G)}
  return{root,m,set(k,flap){root.visible=k>.01;if(!root.visible)return;m.uniforms.k.value=k;const f=1.35*(1-k)+flap;R.rotation.z=f;L.rotation.z=-f;R.rotation.y=(1-k)*.9;L.rotation.y=-(1-k)*.9;const s=.25+.75*k;R.scale.setScalar(s);L.scale.setScalar(s)}}}

function makeTrail(n=80){ // two ribbons of light behind the boat
  const g=new THREE.BufferGeometry(),P=new THREE.BufferAttribute(new Float32Array(n*2*2*3),3),C=new THREE.BufferAttribute(new Float32Array(n*2*2*3),3),ix=[];P.setUsage(35048);C.setUsage(35048);for(let r=0;r<2;r++)for(let i=0;i<n-1;i++){const a=(r*n+i)*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}g.setAttribute('position',P);g.setAttribute('color',C);g.setIndex(ix);
  const m=new THREE.ShaderMaterial({...ADD,uniforms:US,vertexShader:'attribute vec3 color;varying vec3 c;varying float d;void main(){c=color;vec4 m=viewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 c;varying float d;uniform float uGlow;void main(){gl_FragColor=vec4(c*(.65+uGlow*.45)*smoothstep(1.,6.,d),1.);}'}),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;o.visible=false;
  const pts=[[],[]],c=new THREE.Color(),L=1.9;let live=0;
  o.step=(t,a,b,up,k)=>{ // a and b are where the two ribbons start
    for(let r=0;r<2;r++){const l=pts[r],p=r?b:a,q=l[0];if(k>.01||l.length){if(!q||hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.55)l.unshift({x:p.x,y:p.y,z:p.z,ux:up.x,uy:up.y,uz:up.z,t,k});else Object.assign(q,{x:p.x,y:p.y,z:p.z,k:max(k,q.k*.9)})}while(l.length>n||l.length&&t-l.at(-1).t>L)l.pop();
      for(let i=0;i<n;i++){const e=l[min(i,l.length-1)],j=(r*n+i)*2;if(!e){P.setXYZ(j,0,-99,0);P.setXYZ(j+1,0,-99,0);C.setXYZ(j,0,0,0);C.setXYZ(j+1,0,0,0);continue}const age=clamp((t-e.t)/L,0,1),w=.05+.20*(1-age),f=i>=l.length?0:e.k*(1-age)**1.6;c.setHSL(((.48+t*.05+r*.38+age*.35)%1+1)%1,.95,.55);P.setXYZ(j,e.x-e.ux*w,e.y-e.uy*w,e.z-e.uz*w);P.setXYZ(j+1,e.x+e.ux*w,e.y+e.uy*w,e.z+e.uz*w);C.setXYZ(j,c.r*f,c.g*f,c.b*f);C.setXYZ(j+1,c.r*f,c.g*f,c.b*f)}}
    live=pts[0].length;o.visible=live>1;if(o.visible)P.needsUpdate=C.needsUpdate=true};o.clear=()=>{pts[0].length=pts[1].length=0;o.visible=false};return o}

export function makeFlight(g){
  const {scene,world,boat,S,snd,sparks,spray,rip,calm}=g,group=new THREE.Group();scene.add(group);
  const plain=world.rock,geos={},geo=(m,z)=>geos[m+'-'+z]??=(()=>{const a=MODELS[m](SIZES[z],rng(m*31+z*7+5));a.computeBoundingSphere();return a})(),lanes={},laneG=(m,z)=>lanes[m+'-'+z]??=lane(SIZES[z],LANE[m]),laneM=[HUES[4],HUES[2],HUES[0]].map(laneMat);
  const NH=260,rg=(()=>{const a=new THREE.TorusGeometry(1,.034,10,84),b=new THREE.TorusGeometry(1.10,.011,6,84),n=a.attributes.position.count,o=new THREE.BufferGeometry();for(const k of['position','normal','uv'])o.setAttribute(k,new THREE.BufferAttribute(new Float32Array([...a.attributes[k].array,...b.attributes[k].array]),k==='uv'?2:3));o.setIndex([...a.index.array,...[...b.index.array].map(i=>i+n)]);return o})(),dg=new THREE.CircleGeometry(.97,48);
  const aC=new THREE.InstancedBufferAttribute(new Float32Array(NH*3),3),aK=new THREE.InstancedBufferAttribute(new Float32Array(NH*4),4);for(const q of[rg,dg]){q.setAttribute('aC',aC);q.setAttribute('aK',aK)}
  const rings=new THREE.InstancedMesh(rg,hoopMat(),NH),films=new THREE.InstancedMesh(dg,filmMat(),NH);films.instanceMatrix=rings.instanceMatrix;for(const o of[rings,films]){o.frustumCulled=false;o.count=0;group.add(o)}films.renderOrder=4;
  const windG=new THREE.CylinderGeometry(1,.72,1,40,1,true),windM=windMat(),rivM=riverMat(),wings=makeWings(),trail=makeTrail();windG.translate(0,.5,0);boat.add(wings.root);wings.set(0,0);scene.add(trail);
  // a soft patch of shade under the boat, so you always know how high you are
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;void main(){float r=length(v);gl_FragColor=vec4(0.,.03,.07,smoothstep(1.,.1,r)*k);}'}));shade.renderOrder=2;shade.visible=false;scene.add(shade);

  const F={dt:0,mode:'sea',y:0,vy:0,p:0,r:0,arc:null,s:0,glide:false,wing:0,flap:0,push:0,ts:1,t:0,trick:null,next:null,on:null,dip:0,dipT:9,skip:false,told:0,air:0};
  const cells=new Map(),live=[];let hoops=[],dirty=false,tick0=0;
  const dirOf=h=>[-sin(h),-cos(h)],local=(f,x,z)=>{const dx=x-f.x,dz=z-f.z;return[dx*f.d[0]+dz*f.d[1],dx*-f.d[1]+dz*f.d[0]]}; // along, across (right is plus)

  // ---- where things go: looked up from the same map every time, and only where there is room
  const DEFER={};
  function room(x,z,pad,y0=-1,y1=6){const X=floor(x/CH),Z=floor(z/CH);if(abs(x)<34&&z>14&&y0<40)return false;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=world.chunks.get((X+i)+','+(Z+j));if(!c)throw DEFER;for(const h of c.hit)if(hypot(h[0]-x,h[1]-z)<h[2]+pad&&y0<(h[3]??99))return false;for(const h of c.air)if(hypot(h[0]-x,h[1]-z)<h[2]+pad&&y1>h[3]-3&&y0<h[4]+3)return false;if(y0<6)for(const o of c.por)if(hypot(o.x-x,o.z-z)<9+pad)return false}
    for(const h of world.fixed)if(hypot(h[0]-x,h[1]-z)<h[2]+pad+4)return false;for(const f of live)for(const q of f.pts)if(hypot(q[0]-x,q[1]-z)<q[2]+pad&&y0<q[4]&&y1>q[3])return false;return true}
  function sweep(x,z,rad,y=4){const X=floor(x/CH),Z=floor(z/CH);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=world.chunks.get((X+i)+','+(Z+j));if(c)c.lan=c.lan.filter(l=>hypot(l.x-x,l.z-z)>rad)}}
  const line=(list,hue)=>{const l={n:list.length,got:0};return list.map((h,i)=>({kind:0,R:4.4,c:HUES[hue%5],lit:1,pop:-99,line:l,i,...h}))};
  const along=(x,z,h,s)=>{const d=dirOf(h);return[x+d[0]*s,z+d[1]*s]};
  function arcHoops(f,o,n,boost){const out=[];for(let i=0;i<n;i++){const s=o.D*(n===1?.42:mix(.14,.80,i/(n-1))),y=o.H+SEAT+o.k*s-o.c*s*s+1.15,[x,z]=along(f.x,f.z,f.h,o.L+s),k=o.k-2*o.c*s,q=1/hypot(1,k);out.push({x,y,z,nx:f.d[0]*q,ny:k*q,nz:f.d[1]*q})}if(boost){const s=o.L+o.D+34,[x,z]=along(f.x,f.z,f.h,s);out.push({x,y:2.0,z,nx:f.d[0],ny:0,nz:f.d[1],kind:1,c:HOT,R:4.8})}return out}
  const make={
    ramp(q,x,z,h,z0,m,sure){const n=z0??(q()<.5?0:q()<.68?1:2),o=SIZES[n],d=dirOf(h),end=o.L+o.D+42;for(let s=-22;s<=end;s+=9){const a=s-o.L,y=a>0&&a<o.D?o.H+o.k*a-o.c*a*a:0,p=[x+d[0]*s,z+d[1]*s];if(!sure&&!room(...p,s<o.L?o.W/2+3:6,max(-1,y-5),y+7))return null}
      const M=m??(q()*3|0),f={type:'ramp',M,x,z,h,d,o,pts:[]},a=new THREE.Mesh(geo(M,n),plain),b=new THREE.Mesh(laneG(M,n),laneM[M]);a.castShadow=a.receiveShadow=true;a.layers.enable(1);b.renderOrder=3;f.g=new THREE.Group();f.g.add(a,b);f.g.position.set(x,0,z);f.g.rotation.y=h;for(let s=0;s<=end;s+=12)f.pts.push([x+d[0]*s,z+d[1]*s,8,-2,s<o.L?14:o.H+o.up+6]);
      f.hoops=line(arcHoops(f,o,[2,4,5][n],n>0||q()<.4),q()*5|0);for(let s=-4;s<=o.L+4;s+=5)sweep(x+d[0]*s,z+d[1]*s,o.W/2+4);return f},
    hoops(q,x,z,h){const n=4+(q()*3|0),b=(q()-.5)*.5,L=[];let a=h,X=x,Z=z;for(let i=0;i<n;i++){if(!room(X,Z,8))return null;const d=dirOf(a),e=i===n-1;L.push({x:X,y:2.0,z:Z,nx:d[0],ny:0,nz:d[1],R:4.7,...(e?{kind:1,c:HOT}:{})});a+=b;const w=dirOf(a);X+=w[0]*26;Z+=w[1]*26}for(let i=0;i<3;i++){if(!room(X,Z,6))return null;const w=dirOf(a);X+=w[0]*20;Z+=w[1]*20}
      const f={type:'hoops',x,z,pts:L.map(p=>[p.x,p.z,9,-2,9]),hoops:line(L,q()*5|0)};for(const p of L)sweep(p.x,p.z,7);return f},
    wind(q,x,z,h){if(!room(x,z,14,0,50))return null;const d=dirOf(h),L=[],top=42,b=(q()-.5)*.10;let a=h,X=x,Z=z,y=top-4;for(let i=0;i<7;i++){const w=dirOf(a),s=i?44:34;X+=w[0]*s;Z+=w[1]*s;y-=s*.085;if(!room(X,Z,11,y-7,y+8))return null;L.push({x:X,y,z:Z,nx:w[0]*.996,ny:-.085,nz:w[1]*.996,R:5.4,...(i===3?{kind:1,c:HOT}:{})});a+=b}
      const f={type:'wind',x,z,h,r:9,top,pts:[[x,z,12,-2,60],...L.map(p=>[p.x,p.z,9,p.y-9,p.y+9])],hoops:line(L,q()*5|0)},o=new THREE.Mesh(windG,windM),o2=new THREE.Mesh(windG,windM);o.scale.set(9,top+6,9);o2.scale.set(5.2,top+2,5.2);o2.rotation.y=2;o.renderOrder=o2.renderOrder=4;f.g=new THREE.Group();f.g.add(o,o2);f.g.position.set(x,-.3,z);f.spin=[o,o2];sweep(x,z,11);return f},
    pool(q,x,z,h){if(!room(x,z,21,-1,60))return null;const d=dirOf(h);for(let s=20;s<140;s+=14)if(!room(x+d[0]*s,z+d[1]*s,8,10,46))return null;const L=[14,23,31].map(y=>({x,y,z,nx:0,ny:1,nz:0,R:5.6}));const f={type:'pool',x,z,h,r:17,pts:[[x,z,19,-2,50]],hoops:line(L,q()*5|0)};sweep(x,z,20);return f},
    river(q,x,z,h){const Y=24+q()*12,len=400,A=.55+q()*.5,ph=q()*TAU,P=130+q()*60,st=2,N=len/st,X=[],hs=[];let px=x,pz=z;
      const ht=s=>s<14?-.45+.4*(s/14):s<120?mix(-.05,Y,ss(14,120,s)):s<332?Y+2.5*sin((s-120)*.045)*ss(120,150,s)*ss(332,300,s):s<386?mix(Y,.9,ss(330,388,s)**.92):mix(.9,2.6,((s-386)/14)**2);
      for(let i=0;i<=N;i++){const s=i*st,a=h+A*sin(s/P*TAU*.5+ph)*ss(20,110,s)*ss(385,320,s),d=dirOf(a),y=ht(s);if(i%5===0&&!room(px,pz,y<6?8:7,y-4,y+6))return null;X.push([px,y,pz]);hs.push(a);px+=d[0]*st;pz+=d[1]*st}
      const d=dirOf(h);for(let s=8;s<=40;s+=10)if(!room(x-d[0]*s,z-d[1]*s,6))return null;for(let s=10;s<=70;s+=12)if(!room(px+d[0]*s,pz+d[1]*s,7))return null;
      const f={type:'river',x,z,h,d,X,hs,st,len,hw:4.6,pts:[]};for(let i=0;i<=N;i+=6)f.pts.push([X[i][0],X[i][2],8,X[i][1]-6,X[i][1]+9]);
      const p=[],uv=[],ix=[],C=12;for(let i=0;i<=N;i++){const [a,y,c]=X[i],r=[cos(hs[i]),-sin(hs[i])],w=f.hw*(1+.5*ss(14,0,i*st)+.25*ss(330,372,i*st));for(let j=0;j<=C;j++){const u=j/C*2-1;p.push(a+r[0]*u*w,y+1.15*u*u*ss(0,30,i*st)-.10,c+r[1]*u*w);uv.push(u,i*st)}}for(let i=0;i<N;i++)for(let j=0;j<C;j++){const a=i*(C+1)+j,b=a+C+1;ix.push(a,a+1,b,b,a+1,b+1)}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();f.g=new THREE.Mesh(G,rivM);f.own=G;f.g.renderOrder=3;
      const L=[[6,1],[150,0],[195,0],[240,0],[285,0],[322,1]].map(([s,k])=>{const i=s/st|0,e=dirOf(hs[i]),y=(X[i+1][1]-X[i][1])/st,l=hypot(1,y);return{x:X[i][0],y:X[i][1]+1.7,z:X[i][2],nx:e[0]/l,ny:y/l,nz:e[1]/l,R:5.0,kind:k,...(k?{c:HOT}:{})}});f.hoops=line(L,q()*5|0);for(let i=0;i<30;i+=3)sweep(X[i][0],X[i][2],8);sweep(px,pz,8);return f}};
  // the first cells are chosen by hand, so there is something of each kind close to where you begin
  const FIRST={'0,-1':q=>make.ramp(q,12,-70,-.06,1,0,true),'0,-2':'river','-1,-2':'wind','-1,0':'pool','1,-1':'ramp','1,-2':'hoops','0,0':'ramp','1,0':'wind','-2,-1':'ramp','-1,-1':'hoops'};
  function cell(cx,cz){const q=rng(hash(cx,cz,77)),k=cx+','+cz,first=FIRST[k];if(typeof first==='function')return first(q);const p=q(),type=first||(p<.36?'ramp':p<.45?'hoops':p<.51?'wind':p<.57?'pool':p<.60?'river':null);if(!type)return null;
    for(let i=0;i<(first?70:26);i++){const f=make[type](q,(cx+.08+q()*.84)*CH,(cz+.08+q()*.84)*CH,q()*TAU);if(f)return f}return first&&type!=='ramp'?make.ramp(q,(cx+q())*CH,(cz+q())*CH,q()*TAU,0):null}
  function drop(f){if(f.g){group.remove(f.g);f.own?.dispose()}live.splice(live.indexOf(f),1);dirty=true}
  function stream(x,z,all){const X=floor(x/CH),Z=floor(z/CH);for(const [k,f] of cells){const [a,b]=k.split(',').map(Number);if(hypot(a-X,b-Z)>4.6&&F.on!==f){if(f)drop(f);cells.delete(k)}}
    const L=[];for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const k=(X+i)+','+(Z+j);if(!cells.has(k)&&hypot(i,j)<3.3)L.push([hypot(i,j),X+i,Z+j,k])}L.sort((a,b)=>a[0]-b[0]);
    for(const [,i,j,k] of L){let f;try{f=cell(i,j)}catch(e){if(e!==DEFER)throw e;continue}cells.set(k,f);if(f){f.k=k;f.born=all?-9:U.uTime.value;live.push(f);if(f.g){group.add(f.g);f.g.updateMatrixWorld(true);world.version++}dirty=true}if(!all)break}}
  const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),Z1=new THREE.Vector3(0,0,1),n3=new THREE.Vector3(),p3=new THREE.Vector3(),s3=new THREE.Vector3();
  function fill(){dirty=false;hoops=[];for(const f of live)for(const h of f.hoops||[])if(hoops.length<NH){h.id=hoops.length;hoops.push(h);m4.compose(p3.set(h.x,h.y,h.z),q4.setFromUnitVectors(Z1,n3.set(h.nx,h.ny,h.nz)),s3.setScalar(h.R));rings.setMatrixAt(h.id,m4);aC.setXYZ(h.id,...h.c);aK.setXYZW(h.id,h.lit,h.pop,h.i*1.3,h.kind)}rings.count=films.count=hoops.length;rings.instanceMatrix.needsUpdate=aC.needsUpdate=aK.needsUpdate=true}

  // ---- doing things
  const V=()=>new THREE.Vector3(),fwd=()=>dirOf(S.h);
  function shower(n,up,out,size=1){const f=fwd();for(let i=0;i<n;i++){const a=Math.random()*TAU,o=out*(.35+Math.random()*.9),q=Math.random();spray.emit(S.x+cos(a)*(1+q*2),.1,S.z+sin(a)*(1+q*2),cos(a)*o+S.sx*.35,up*(.25+Math.random()*.85),sin(a)*o+S.sz*.35,size*(.6+Math.random()*1.5))}spray.flush()}
  function splash(k){rip.drop(S.x,S.z,4.5+k*2.5,-.45-.5*k);rip.foam(S.x,S.z,4+k*4,1);for(let i=0;i<8;i++){const a=i/8*TAU;rip.drop(S.x+cos(a)*(4+k*2),S.z+sin(a)*(4+k*2),2.2,.25*k);rip.foam(S.x+cos(a)*(3.5+k*2),S.z+sin(a)*(3.5+k*2),2.6,.8)}shower(90+k*330|0,5+k*9,3+k*6,1+k*.9);if(k>.35)sparks.burst(S.x,1,S.z,20+k*40|0,4+k*5);snd.splash(k)}
  function launch(o,vy){F.mode='air';F.t=0;F.skip=false;F.on=null;if(o){F.arc=o;F.s=0;F.vy=o.k*S.v}else{F.arc=null;F.vy=vy}snd.launch(o?clamp(o.up/21,.25,1):.6);tell()}
  function land(){const hit=-F.vy,soft=F.glide,k=clamp(soft?.12:hit/17,.12,1);F.mode='sea';F.arc=null;F.glide=false;F.trick=F.next=null;F.dip=soft?.12:min(.46,.12+hit*.024);F.dipT=0;splash(k);if(!soft&&hit>9&&!F.skip){F.mode='air';F.vy=hit*.30;F.skip=true;F.t=0}}
  function tell(){if(F.told<2&&S.cruise!==1){F.told++;g.tell()}}
  F.open=on=>{on??=!F.glide;if(!on){F.glide=false;snd.wings(false);return}if(F.mode==='ramp'||F.mode==='pool'||F.mode==='river')return;if(F.mode==='sea'){F.mode='air';F.t=0;F.y=max(waveH(S.x,S.z,U.uTime.value),0)+.1;F.vy=9.5;F.lift=1.6;S.v=max(S.v,15);rip.drop(S.x,S.z,3.5,-.3);shower(90,5,4);F.on=null;tell()}F.arc=null;F.glide=true;F.flap=1;snd.wings(true)};
  const left=()=>F.arc?(F.arc.D-F.s)/max(S.v,1):F.glide?F.y/3+.6:(F.vy+sqrt(max(0,F.vy*F.vy+20*max(0,F.y))))/10;
  // one button does every trick; which way depends on where you lean
  F.flip=(turn,go)=>{if(F.mode==='river'){if(!F.hop)F.hop=.001;else return}else if(F.mode!=='air')return false;const k=abs(turn)>.4?{ax:2,dir:sign(turn)}:go<0?{ax:0,dir:1}:go>.3&&(F.n=(F.n||0)+1)%3!==0?{ax:0,dir:-1}:{ax:1,dir:F.n%2?1:-1};if(F.trick){F.next=k;return true}if(F.mode==='air'&&left()<.35)return true;start(k);return true};
  function start(k){F.trick={...k,t:0};if(F.glide&&F.y<75){F.vy=max(F.vy,5.5);F.lift=.5;F.flap=1}snd.flip(k.ax,k.dir)}
  function pass(h){h.lit=0;h.pop=U.uTime.value;aK.setXYZW(h.id,0,h.pop,h.i*1.3,h.kind);aK.needsUpdate=true;const l=h.line;l.got++;const last=l.got>=l.n;snd.hoop(l.got-1,last);sparks.burst(h.x,h.y,h.z,26,5);F.glow=1;if(h.kind===1)boost();if(last){snd.bloomChord();for(let i=0;i<14;i++)setTimeout(()=>{const a=Math.random()*TAU,d=9+Math.random()*24;world.release(S.x+cos(a)*d+S.sx*.8,max(1.2,F.mode==='air'?F.y-3:1.2),S.z+sin(a)*d+S.sz*.8,1.8+Math.random())},i*90)}}
  function boost(){F.push=1;S.v=max(S.v,26)+9;if(F.arc)S.v=min(S.v,46);if(F.glide)F.vy=max(F.vy,7),F.lift=.7;snd.boost();shower(40,3,5)}

  // before the boat moves: how fast it wants to go. Returns null when it is just sailing
  F.want=(go,want)=>{F.push=max(0,F.push-F.dt*.38);if(F.mode==='ramp')return[max(30,min(S.v,40)),1.6];if(F.mode==='air'){if(F.glide)return[27+F.push*18-(go<0?9:0),.8];return[clamp(S.v,F.arc?24:12,F.arc?46:60),1]}return F.push>.02?[want+F.push*30*(want>=0?1:0),1.3]:null};
  // rails: whirlpool and river carry the boat themselves
  F.rail=(dt,turn)=>{const t=U.uTime.value;if(F.mode==='pool'){const f=F.on;F.t+=dt;const u=clamp(F.t/3.7,0,1),r=mix(F.r0,1.6,u**1.25),w=1.0+u*u*4.6;F.a+=w*dt*F.spin;const x=f.x+cos(F.a)*r,z=f.z+sin(F.a)*r;S.sx=(x-S.x)/max(dt,.001);S.sz=(z-S.z)/max(dt,.001);S.x=x;S.z=z;const h=atan2(-(-sin(F.a)*F.spin),-(cos(F.a)*F.spin));let d=((h-S.h+PI)%TAU+TAU)%TAU-PI;S.h+=d*min(1,dt*7);S.w=F.spin*-w*.5;S.v=9+u*16;F.y=-poolDepth(f)*funnel(r/f.r)+waveH(x,z,t)*.4;F.p+=(-.14-u*.18-F.p)*min(1,dt*4);F.r+=(-F.spin*(.18+u*.42)-F.r)*min(1,dt*4);
        if(Math.random()<dt*50)spray.emit(x,F.y+.2,z,-S.sx*.2,2+u*4,-S.sz*.2,.8+Math.random());if(u>=1){S.sx=S.sz=0;S.x=f.x;S.z=f.z;S.h=f.h;S.v=7;S.w=0;launch(null,27);F.pool=1;F.y=-1;for(let i=0;i<260;i++){const a=Math.random()*TAU,q=Math.random()*2.6;spray.emit(f.x+cos(a)*q,.2,f.z+sin(a)*q,cos(a)*q*.8,8+Math.random()*20,sin(a)*q*.8,1.2+Math.random()*2)}spray.flush();splash(.8);snd.spout()}return true}
    if(F.mode==='river'){const f=F.on;let i=F.s/f.st,k=min(f.X.length-2,floor(i)),u=clamp(i-k,0,1),a=f.X[k],b=f.X[k+1],sl=(b[1]-a[1])/f.st;const want=clamp(29-sl*30,24,46)+F.push*10;S.v+=(want-S.v)*(1-exp(-dt*1.2));F.s+=S.v*dt/sqrt(1+sl*sl*.6);F.off+=(clamp(F.off-turn*9*dt*3,-3.5,3.5)-F.off)*min(1,dt*3.2);if(!turn)F.off*=1-min(1,dt*.5);i=F.s/f.st;if(i>=f.X.length-1.01){F.hop=0;launch(null,max(6,S.v*.22));F.y=f.X.at(-1)[1]+SEAT;snd.flow(0);return true}
      k=floor(i);u=i-k;const A=f.X[k],B=f.X[k+1],h0=f.hs[k],h1=f.hs[k+1],H=mix(h0,h1,u),x=mix(A[0],B[0],u)+cos(H)*F.off,z=mix(A[2],B[2],u)-sin(H)*F.off;S.sx=(x-S.x)/max(dt,.001);S.sz=(z-S.z)/max(dt,.001);S.x=x;S.z=z;const bend=(h1-h0)/f.st*S.v;let d=H+turn*.14-S.h;S.h+=(((d+PI)%TAU+TAU)%TAU-PI)*min(1,dt*8);S.w=bend;S.steer+=(clamp(bend*1.4+turn*.6,-1,1)-S.steer)*min(1,dt*3);
      let hop=0;if(F.hop){F.hop+=dt/1.25;hop=4.4*4*F.hop*(1-F.hop);if(F.hop>=1){F.hop=0;hop=0;shower(60,4,4);snd.splash(.3)}}F.y=mix(A[1],B[1],u)+SEAT-.42+1.15*(F.off/f.hw)**2+hop+.06*sin(t*5);F.p+=(Math.atan(sl)*.92+.05-F.p)*min(1,dt*6);F.r+=(clamp(bend*.55+F.off*-.05,-.5,.5)-F.r)*min(1,dt*4);snd.flow(.5+.5*ss(.1,.7,-sl));
      if(Math.random()<dt*(60+200*max(0,-sl)))spray.emit(x+(Math.random()-.5)*3,F.y-.2-hop,z+(Math.random()-.5)*3,S.sx*.6+(Math.random()-.5)*4,S.v*sl*.6+2+Math.random()*3,S.sz*.6+(Math.random()-.5)*4,.8+Math.random());if(Math.random()<.3)spray.flush();return true}
    return false};
  const funnel=x=>(1-min(1,x))**1.7,poolDepth=f=>5.2;
  const ongoing=(f)=>S.sx*f.d[0]+S.sz*f.d[1];
  // after the boat has moved: height, landing, what is underneath
  F.step=(dt,turn,go)=>{F.dt=dt;const t=U.uTime.value,active=g.playing()&&S.cruise!==1,d=fwd();F.dipT+=dt;
    if(F.mode==='sea'){F.y=0;for(const f of live){const dx=S.x-f.x,dz=S.z-f.z;
        if(f.type==='ramp'){if(abs(dx)>60||abs(dz)>60)continue;const [s,u]=local(f,S.x,S.z),o=f.o,W=o.W/2;if(s<-2||s>o.L+2||abs(u)>W+1.5)continue;if(active&&S.v>1.5&&s<o.L*.4&&abs(u)<W+.5&&d[0]*f.d[0]+d[1]*f.d[1]>.45){F.mode='ramp';F.on=f;snd.ramp();break}const side=u>=0?1:-1,e=(W+1.6-abs(u))*min(1,dt*7);S.x+=-f.d[1]*side*e;S.z+=f.d[0]*side*e;S.v*=1-min(.5,dt)}
        else if(f.type==='pool'){const r=hypot(dx,dz);if(r<f.r){if(active){F.mode='pool';F.on=f;F.t=0;F.r0=r;F.a=atan2(dz,dx);F.spin=dx*d[1]-dz*d[0]>=0?1:-1;snd.swirl();break}S.x+=dx/(r||1)*dt*9;S.z+=dz/(r||1)*dt*9}}
        else if(f.type==='wind'){if(active&&hypot(dx,dz)<f.r){F.open(true);F.vy=5;break}}
        else if(f.type==='river'&&active&&S.v>1){const s=dx*f.d[0]+dz*f.d[1],u=dx*-f.d[1]+dz*f.d[0];if(s>-1&&s<18&&abs(u)<f.hw+1.5&&d[0]*f.d[0]+d[1]*f.d[1]>.3){ride(f,max(0,s),u);break}}}}
    if(F.mode==='ramp'){const f=F.on,o=f.o,[s,u]=local(f,S.x,S.z);let e=f.h-S.h;S.h+=(((e+PI)%TAU+TAU)%TAU-PI)*min(1,dt*4);const c=u*min(1,dt*2.4);S.x-=-f.d[1]*c;S.z-=f.d[0]*c;const q=max(0,s),sl=(prof(o,q+.4)-prof(o,max(0,q-.4)))/(q<.4?.4+q:.8);F.y=max(prof(o,q)+SEAT,waveH(S.x,S.z,t)*ss(5,0,q));F.p+=(Math.atan(sl)-F.p)*(1-exp(-dt*12));F.r+=(0-F.r)*min(1,dt*5);if(q>.5&&Math.random()<dt*60)spray.emit(S.x-d[0]*3,F.y,S.z-d[1]*3,(Math.random()-.5)*5,2+Math.random()*3,(Math.random()-.5)*5,.7);if(s>=o.L){S.v=clamp(S.v,24,42);F.y=o.H+SEAT;launch(o)}else if(s<-3||ongoing(f)<-1){F.mode='sea';F.on=null}}
    else if(F.mode==='air'){F.t+=dt;F.air=F.t;const sp=max(S.v,1);
      if(F.arc){const o=F.arc;F.s+=sp*dt;F.y=o.H+SEAT+o.k*F.s-o.c*F.s*F.s;F.vy=(o.k-2*o.c*F.s)*sp}
      else if(F.glide){F.lift=max(0,(F.lift||0)-dt);const low=ss(9,2,F.y),sink=go<0?-.2:-2.3+low*.9;if(F.lift<=0)F.vy+=(sink-F.vy)*(1-exp(-dt*(F.vy>0?.8:1.5)));F.y+=F.vy*dt;if(F.y>95)F.vy=min(F.vy,0)}
      else{F.vy=max(-15,F.vy-(F.skip?13:10)*dt);F.y+=F.vy*dt;if(F.pool&&F.vy<2){F.pool=0;F.open(true);S.v=max(S.v,20)}}
      for(const f of live){if(f.type==='wind'&&F.y<f.top&&hypot(S.x-f.x,S.z-f.z)<f.r+1){if(!F.glide)F.open(true);F.arc=null;F.vy+=(12-F.vy)*(1-exp(-dt*2.2));F.lift=.3;let e=f.h-S.h;if(!turn)S.h+=(((e+PI)%TAU+TAU)%TAU-PI)*min(1,dt*1.6)}
        else if(f.type==='ramp'&&F.t>.4&&F.vy<0){const [s,u]=local(f,S.x,S.z);if(s>0&&s<f.o.L&&abs(u)<f.o.W/2+1){const y=prof(f.o,s)+SEAT;if(F.y<y&&F.y>y-3){if(d[0]*f.d[0]+d[1]*f.d[1]>.3){F.mode='ramp';F.on=f;F.arc=null;F.glide=false;F.trick=F.next=null;snd.splash(.25)}else{F.y=y;F.vy=6;F.arc=null}break}}}
        else if(f.type==='river'&&F.t>.3&&F.vy<1){let b=1e9,n=0;if(hypot(S.x-f.x,S.z-f.z)>460)continue;for(let i=3;i<f.X.length-10;i+=2){const p=f.X[i],e=hypot(p[0]-S.x,p[2]-S.z);if(e<b){b=e;n=i}}const p=f.X[n];if(b<f.hw+.8&&F.y<p[1]+1.2&&F.y>p[1]-2.6){const e=dirOf(f.hs[n]);if(e[0]*d[0]+e[1]*d[1]>-.2){const r=[cos(f.hs[n]),-sin(f.hs[n])];ride(f,n*f.st,(S.x-p[0])*r[0]+(S.z-p[2])*r[1]);shower(60,4,4);snd.splash(.4);break}}}}
      // hoops ahead pull gently, unless you are steering
      if(F.mode==='air'&&abs(turn)<.35&&!F.pool){let b=null,bd=70;for(const h of hoops)if(h.lit){const dx=h.x-S.x,dz=h.z-S.z,a=dx*d[0]+dz*d[1],e=abs(dx*-d[1]+dz*d[0]);if(a>3&&a<bd&&e<a*.45+3&&abs(h.y-1.2-F.y)<16){b=h;bd=a}}if(b){const e=((b.x-S.x)*-d[1]+(b.z-S.z)*d[0]);S.h-=clamp(e/max(bd,8),-.5,.5)*dt*2.3;const m=clamp(e,-1,1)*min(1,dt*2.2);S.x+=-d[1]*m;S.z+=d[0]*m;if(!F.arc&&F.lift<=0){const T=bd/sp;F.vy+=(clamp((b.y-1.2-F.y)/T,-8,6)-F.vy)*min(1,dt*2.2)}}}
      if(F.mode==='air'){const w=waveH(S.x,S.z,t);if(F.y<=w+.05&&F.vy<=0)land();F.p+=(clamp(atan2(F.vy,max(sp,14))*(F.glide?.55:.8)+(F.glide?.06:0),-.8,.8)-F.p)*(1-exp(-dt*4));F.r+=(clamp(S.w*(F.glide?1.05:.6),-.75,.75)-F.r)*(1-exp(-dt*3))}}
    // hoops: flying or floating through one
    const by=(F.mode==='sea'?waveH(S.x,S.z,t):F.y)+1.15;if(g.playing()&&F.px!==undefined&&abs(S.x-F.px)+abs(S.z-F.pz)<14)for(const h of hoops)if(h.lit&&abs(h.x-S.x)<14&&abs(h.z-S.z)<14&&abs(h.y-by)<14){const a=(F.px-h.x)*h.nx+(F.py-h.y)*h.ny+(F.pz-h.z)*h.nz,b=(S.x-h.x)*h.nx+(by-h.y)*h.ny+(S.z-h.z)*h.nz;if(a*b<=0&&a!==b){const u=a/(a-b),x=mix(F.px,S.x,u)-h.x,y=mix(F.py,by,u)-h.y,z=mix(F.pz,S.z,u)-h.z;if(hypot(x,y,z)<h.R+.5)pass(h)}}
    F.px=S.x;F.py=by;F.pz=S.z;
    if(F.trick){const k=F.trick,T=F.mode==='river'?1.2:1.2,l=F.mode==='river'?9:max(.12,left()*.9);k.t+=dt*max(1/T,(1-k.t)/l);if(k.t>=1){F.trick=F.next&&F.mode==='air'&&left()>.4?null:null;sparks.burst(S.x,F.y+1.5,S.z,16,4);snd.done();F.glow=1;const n=F.next;F.next=null;if(n&&(F.mode==='air'&&left()>.35))start(n)}}
    F.wing+=((F.glide?1:0)-F.wing)*(1-exp(-dt*5));F.flap=max(0,F.flap-dt*.9);F.glow=max(0,(F.glow||0)-dt*.8);snd.wind(F.mode==='air'?clamp(S.v/60+(F.glide?.25:.1)+max(0,-F.vy)*.02,0,1):0)};
  function ride(f,s,u){F.mode='river';F.on=f;F.s=s;F.off=clamp(u,-3.5,3.5);F.hop=0;F.arc=null;F.glide=false;snd.launch(.3)}
  F.sag=()=>F.dipT<3?-F.dip*2.0*exp(-F.dipT*2.4)*cos(F.dipT*5.2):0; // the bob after a landing
  const qa=new THREE.Quaternion(),ax=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)],c0=V(),c1=V(),A=V(),B=V(),up=V();
  F.pose=(dt)=>{if(F.trick){const k=F.trick,e=k.t<.5?2*k.t*k.t:1-(-2*k.t+2)**2/2;c0.set(0,1.1,0).applyQuaternion(boat.quaternion);boat.quaternion.multiply(qa.setFromAxisAngle(ax[k.ax],e*TAU*k.dir));c1.set(0,1.1,0).applyQuaternion(boat.quaternion);boat.position.add(c0).sub(c1)}
    wings.set(F.wing,F.flap>0?-.75*sin(F.flap*PI*2)*F.flap:-.10+.07*sin(U.uTime.value*1.7));boat.updateMatrixWorld();const w=F.wing;boat.localToWorld(A.set(-mix(1.0,6.6,w),mix(.75,1.4,w),mix(3.4,-.6,w)));boat.localToWorld(B.set(mix(1.0,6.6,w),mix(.75,1.4,w),mix(3.4,-.6,w)));up.set(0,1,0).applyQuaternion(boat.quaternion);trail.step(U.uTime.value,A,B,up,F.mode==='air'||F.mode==='river'||F.mode==='ramp'?1:F.push>.05?F.push:0);
    const hi=F.mode==='air'||F.mode==='ramp';shade.visible=hi&&F.y>.8;if(shade.visible){const y=F.y;shade.position.set(S.x,waveH(S.x,S.z,U.uTime.value)+.35,S.z);shade.rotation.y=S.h;shade.scale.set(4+y*.10,1,10+y*.12);shade.material.uniforms.k.value=.42*exp(-y*.035)}};
  // slow motion at the top of a big jump
  F.slow=dt=>{let w=1;if(F.mode==='air'){if(F.arc){const u=F.s/F.arc.D,k=F.arc.up>15?.40:F.arc.up>8?.5:.72;w=mix(1,k,ss(.14,.32,u)*ss(.80,.60,u))}else if(!F.glide&&!F.skip&&F.y>9)w=mix(1,.5,ss(7,2,abs(F.vy)))}if(calm)w=mix(1,w,.4);F.ts+=(w-F.ts)*(1-exp(-dt*5));const m=F.ts>.97?0:1-F.ts;if(m>0||F.muf){snd.muffle(1-m*.62);F.muf=m>0}return dt*F.ts};
  F.avoid=()=>live.flatMap(f=>f.type==='pool'?[[f.x,f.z,f.r]]:f.type==='wind'?[[f.x,f.z,f.r]]:f.type==='ramp'?[.2,.75].map(k=>[f.x+f.d[0]*f.o.L*k,f.z+f.d[1]*f.o.L*k,f.o.W/2+2]):f.type==='river'?[0,8].map(i=>[f.X[i][0],f.X[i][2],7]):[]).filter(h=>hypot(h[0]-S.x,h[1]-S.z)<130);
  F.reset=()=>{Object.assign(F,{mode:'sea',arc:null,glide:false,trick:null,next:null,on:null,hop:0,pool:0,push:0,y:0,vy:0,wing:0,ts:1,px:undefined});trail.clear();shade.visible=false;wings.set(0,0);snd.flow(0);snd.wind(0)};
  F.update=(dt,x,z,all)=>{tick0-=dt;if(all||tick0<=0){tick0=.12;stream(x,z,all)}if(dirty)fill();const t=U.uTime.value;let pool=null,pd=260;
    for(const f of live){if(f.spin&&f.type==='wind'){f.spin[0].rotation.y=t*.25;f.spin[1].rotation.y=-t*.5}if(f.type==='pool'){const d=hypot(f.x-x,f.z-z);if(d<pd){pd=d;pool=f}}
      if(f.g&&f.type!=='river'){const u=clamp((t-f.born)/2.2,0,1);if(f.up!==1){f.up=u;f.g.position.y=(f.type==='wind'?-.3:0)-(1-ss(0,1,u))*14;f.g.updateMatrixWorld(true)}}
      for(const h of f.hoops||[])if(!h.lit&&t-h.pop>24&&hypot(h.x-x,h.z-z)>45){h.lit=1;h.pop=-99;h.line.got=0;if(h.id!==undefined)aK.setXYZW(h.id,1,-99,h.i*1.3,h.kind),aK.needsUpdate=true}}
    if(pool)g.pool(pool.x,pool.z,pool.r,poolDepth(pool)*ss(260,200,pd));else g.pool(1e6,1e6,1,0)};
  Object.assign(F,{live,cells,group,make,SIZES});Object.defineProperty(F,'hoops',{get:()=>hoops});return F}
