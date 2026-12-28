import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {ScenePass,ShaftPass,GradeShader} from './post.js';
import {stoneTexture} from './rock.js';
import {U,US,worldMaterial,makeBed,waveH,makeSky,makeRipples,makeWater,makeMirror,makeMotes,makeSparks,makeRain,makeSpray,makePetals} from './shaders.js';
import {makeBoat,SAILOR,WHEEL} from './boat.js';
import {makePet} from './pets.js';
import {makeUI,cleanBoat,pack,unpack,forgetLink,LOOKS,WAKES} from './ui.js';
import {makeNight} from './night.js';
import {makeSailor,STYLES,HATS,FITS,DEFAULT} from './sailor.js';
import {makeWorld,REGIONS,regionAt} from './world.js';
import * as snd from './audio.js';
import {makeStory} from './story.js';
import {FLOOR} from './bar.js';
import {makeFlight} from './flight.js';
import {makeLife,NAMES} from './life.js';
import {makeChill} from './chill.js';
const $=id=>document.getElementById(id),{sin,cos,min,max,abs,hypot,PI,exp}=Math,clamp=(v,a,b)=>min(b,max(a,v));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,coarse=matchMedia('(pointer:coarse)').matches;
await new Promise(r=>setTimeout(r,30)); // let the title paint first

// ---- picture quality. Auto starts from a guess about the device, then settles from how fast it really runs
const LEVELS={
 low:{ratio:.85,msaa:0,shadow:0,mirror:.32,detail:26,env:0,shafts:0,sharp:.75,fine:0},
 medium:{ratio:1.1,msaa:2,shadow:1024,mirror:.42,detail:60,env:1,shafts:1,sharp:.6,fine:0},
 high:{ratio:1.5,msaa:4,shadow:2048,mirror:.5,detail:110,env:1,shafts:1,sharp:.5,fine:1},
 ultra:{ratio:2,msaa:4,shadow:4096,mirror:.75,detail:190,env:1,shafts:1,sharp:.45,fine:1}},ORDER=Object.keys(LEVELS);
const ren=new THREE.WebGLRenderer({canvas:$('view'),powerPreference:'high-performance'});
ren.toneMapping=THREE.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.info.autoReset=false;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x88aabb,.002);
const cam=new THREE.PerspectiveCamera(56,1,.3,1700);
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:10,far:420});sun.shadow.normalBias=.35;sun.shadow.bias=-.0006;let tight=false,story=null;
const hemi=new THREE.HemisphereLight(0xffffff,0x334433,1);scene.add(sun,sun.target,hemi);
const lamps=[0,1,2].map(()=>{const l=new THREE.PointLight(0xff9a45,0,34,1.7);scene.add(l);return l});

const sky=makeSky(),water=makeWater(),rip=makeRipples(ren),mirror=makeMirror(512,512),motes=makeMotes(coarse?380:750),sparks=makeSparks(),rain=makeRain(),spray=makeSpray(),petals=makePetals(coarse?240:520),night=makeNight(sky.material.uniforms);
scene.add(sky,night.group,water,motes,sparks,rain,spray,petals);rain.visible=false;
stoneTexture(ren);const bed=makeBed();
const world=await makeWorld(scene,coarse,f=>{$('start').textContent=`Pouring the ocean… ${Math.round(f*100)}%`;$('tide').style.transform=`scaleX(${f})`});
// what you last chose, or what somebody's vibe link says
const save=(()=>{try{return JSON.parse(localStorage.lanternTide||'{}')}catch{return{}}})();
const vibe=unpack('v');if(vibe){Object.assign(save,{mode:vibe.m,theme:vibe.k,trip:vibe.t,style:vibe.s,rain:!!vibe.r,ship:vibe.b,look:vibe.l&&typeof vibe.l==='object'?vibe.l:save.look});forgetLink()}
const ship=cleanBoat(save.ship);let trip=clamp(+save.trip||0,0,1),style=snd.STYLES.some(o=>o[0]===save.style)?save.style:'match',tripNow=trip;
const hull=()=>{const {shape,paint,neon,canopy,sail,sailC,lamp}=ship;return{shape,paint,neon,canopy,sail,sailC,lamp}};
const boat=makeBoat(hull()),pet=makePet(),lampC=new THREE.Color(ship.lamp),sailor=makeSailor();boat.add(pet.root);pet.set(ship.pet);sailor.root.position.set(SAILOR.x,SAILOR.y,SAILOR.z);sailor.root.rotation.y=PI;boat.add(sailor.root);scene.add(boat);
const wheelAt={x:0,y:WHEEL.y-SAILOR.y,z:SAILOR.z-WHEEL.z+.03,r:WHEEL.r-.05};

// ---- four moods of light, blended smoothly
const MODES={
 dawn:{shore:0x8ad8c8,rim:0xffb0a0,sea:0x2a1a1c,vib:0.34,top:0x3a74d6,mid:0xff94b4,fog:0xffb48e,fogSun:[.95,.48,.22],sun:[-.42,.13,-.9],sunC:0xffc49a,sunI:2.5,hs:0xc9cfe6,hg:0x5a5a52,hI:1.25,glow:.55,lan:1.15,stars:.05,aur:0,cl:0xffd9b8,cs:0xc47ab4,cloud:.42,deep:0x0a4a78,shal:0x36a8b4,foam:0xffeee0,dens:.0017,exp:.98,disc:1,glit:1,bio:.12,mist:.62,bloom:.22,pl:.38},
 day:{shore:0x6ff2e2,rim:0x9fdcff,sea:0x1c5a5c,vib:0.36,top:0x0a50c0,mid:0x38a4f0,fog:0x8fd6f2,fogSun:[.20,.17,.10],sun:[-.55,.62,-.34],sunC:0xfff0d6,sunI:4.2,hs:0xb9ddf5,hg:0x55705a,hI:1.55,glow:.22,lan:.62,stars:0,aur:0,cl:0xffffff,cs:0xa9cbe0,cloud:.38,deep:0x03527a,shal:0x12b4bc,foam:0xffffff,dens:.00115,exp:.98,disc:1,glit:.9,bio:0,mist:.34,bloom:.12,pl:.42},
 dusk:{shore:0x5a8fae,rim:0xff7a9a,sea:0x3a1230,vib:0.36,top:0x2b2f6e,mid:0xc8607c,fog:0xf0935f,fogSun:[1.25,.46,.10],sun:[-.40,.085,-.91],sunC:0xff9a52,sunI:2.6,hs:0x8f86c4,hg:0x4a3c40,hI:1.05,glow:1.0,lan:1.7,stars:.22,aur:0,cl:0xff9f78,cs:0x5d4478,cloud:.62,deep:0x15304f,shal:0x39768c,foam:0xffd9c0,dens:.0016,exp:.90,disc:1,glit:1.1,bio:.4,mist:.5,bloom:.34,pl:.75},
 night:{shore:0x0f5f70,rim:0x3f8cff,sea:0x0a5a6e,vib:0.42,top:0x02061a,mid:0x071c3a,fog:0x15465e,fogSun:[.05,.13,.17],sun:[.27,.42,-.80],sunC:0x9fd0ff,sunI:.95,hs:0x3f78a8,hg:0x1c3a44,hI:1.05,glow:2.1,lan:2.5,stars:1,aur:.55,cl:0x1c3c58,cs:0x07162a,cloud:.30,deep:0x021420,shal:0x0b4a5c,foam:0x9fd8e0,dens:.0015,exp:1.10,disc:0,glit:.55,bio:.8,mist:.42,bloom:.52,pl:1},
 bar:{shore:0x0f5f70,rim:0xb04a8a,sea:0x000000,vib:.40,top:0x04040c,mid:0x0a0814,fog:0x140a18,fogSun:[0,0,0],sun:[-.1,.7,.6],sunC:0xffc890,sunI:1.5,hs:0x8a6aa0,hg:0x6a3a2a,hI:.95,glow:1.05,lan:1.25,stars:0,aur:0,cl:0,cs:0,cloud:0,deep:0x021420,shal:0x0b4a5c,foam:0x9fd8e0,dens:.004,exp:1.05,disc:0,glit:0,bio:0,mist:0,bloom:.40,pl:0},
 den:{shore:0x0f5f70,rim:0x3f8cff,sea:0x063038,vib:.42,top:0x02030c,mid:0x041018,fog:0x06141e,fogSun:[0,0,0],sun:[.1,.9,.2],sunC:0x9fd0ff,sunI:0,hs:0x3a5a90,hg:0x123038,hI:.62,glow:1.55,lan:1.9,stars:0,aur:0,cl:0,cs:0,cloud:0,deep:0x010c14,shal:0x083844,foam:0x7fc8d8,dens:.0075,exp:1.12,disc:0,glit:.2,bio:.55,mist:.2,bloom:.5,pl:0},
 under:{shore:0x0f5f70,rim:0x5ad8ff,sea:0x0a5a6e,vib:.40,top:0x0a5ab0,mid:0x0a3f9a,fog:0x06306e,fogSun:[.02,.10,.12],sun:[.15,.95,-.2],sunC:0xbff4ff,sunI:1.3,hs:0x4aa0e8,hg:0x3a2a7a,hI:.85,glow:2.9,lan:2.0,stars:0,aur:0,cl:0,cs:0,cloud:0,deep:0x021420,shal:0x0b4a5c,foam:0x9fd8e0,dens:.0082,exp:1.06,disc:0,glit:0,bio:0,mist:0,bloom:.55,pl:0}};
// ---- what you drank: a colour laid over every time of day. c: hues for sky top, horizon, fog, sea, rim
const THEMES={neon:{c:[0x3a10d8,0xff2fae,0xb43cff,0x10c8ff,0xff3fae],s:.62,glow:1.4,lan:1.15,bloom:1.3,vib:.08},glow:{c:[0x067a4a,0x8ae03a,0x38d070,0x18e08a,0xb8ff5a],s:.88,glow:1.35,lan:1.0,bloom:.85},chill:{c:[0x1a4ad0,0x4a9cff,0x4a90f0,0x2a90e0,0x9ac8ff],s:.90,glow:.9,lan:.9,bloom:1},cosmic:{c:[0x4a18d0,0x8a4aff,0x7a48e0,0x4a48ff,0xd08aff],s:.66,glow:1.35,lan:1.1,bloom:1.25,stars:.45},
 sunset:{c:[0x8a2a9a,0xff6a3a,0xff8a3a,0xd8486a,0xffa040],s:.60,glow:1.1,lan:1.3,bloom:1.15},candy:{c:[0x4a8aff,0xff8ad0,0xffa0d8,0x38e0d0,0xff9ae0],s:.72,glow:1.2,lan:1.1,bloom:1.15,vib:.05},deep:{c:[0x04708a,0x10b8a8,0x0f98a0,0x08c0a8,0x20f0d0],s:.95,glow:1.5,lan:1.0,bloom:1.2,bio:.35},aurora:{c:[0x2a3ac0,0x20e090,0x20c890,0x20c8a0,0x9a7aff],s:.88,glow:1.25,lan:1,bloom:1.2,aur:.8,stars:.3}};
const COL=['shore','rim','sea','top','mid','fog','sunC','hs','hg','cl','cs','deep','shal','foam'],VEC=['fogSun','sun'];
for(const k in MODES){const m=MODES[k];for(const c of COL)m[c]=new THREE.Color(m[c]).toArray();const l=hypot(...m.sun);m.sun=m.sun.map(v=>v/l)}
let near=0,ready=false,life=null,chill=null,soft=0,region=-1,secretT=0;const ex={aur:0,stars:0,moon:0,pop:0,green:0}; // extra sky, borrowed by the rare events
let mode=MODES[save.mode]?save.mode:'dusk';const now=structuredClone(MODES[mode]);
let theme=THEMES[save.theme]?save.theme:'none';const mixed={},lumi=c=>c[0]*.25+c[1]*.62+c[2]*.13;
// two opposite colours blend to grey, so give back the strength they lost
const chroma=c=>max(...c)?1-min(...c)/max(...c):0,vivid=(c,want)=>{const k=chroma(c);if(k<.02||k>=want)return c;const l=lumi(c),f=min(3,want/k),o=c.map(v=>max(0,l+(v-l)*f)),q=l/(lumi(o)||1);return o.map(v=>v*q)};
function scenery(){const own=story?.mode;if(own)return MODES[own];const base=life?.dive?'under':chill?.draw?'night':mode,air=base==='under'?null:REGIONS[region]?.air;if(theme==='none'&&!air)return MODES[base];return mixed[base+theme+(air?region:'')]??=(()=>{let m=structuredClone(MODES[base]);if(theme!=='none')m=tinted(m,THEMES[theme],base);if(air)m=tinted(m,theme==='none'||air.space?air:{...air,s:air.s*.45,glow:1,lan:1,bloom:1},base);return m})()}
function tinted(m,t,mode){const C=t.c.map(h=>new THREE.Color(h).toArray());
  const to={top:[0,1],mid:[1,1],fog:[2,1],deep:[3,.8],shal:[3,1],shore:[3,.7],rim:[4,1],cl:[1,.45],cs:[0,.7],hs:[2,.5],hg:[3,.4],sunC:[1,.42],sea:[3,.5],foam:[3,.12]};for(const k in to){const [i,w]=to[k],a=m[k],b=C[i],q=(lumi(a)+.008)/lumi(b);m[k]=vivid(a.map((v,j)=>{const z=b[j]*q;return v+(min(z,1.1)-v)*w*t.s}),max(chroma(a),chroma(b)*w*.8))}
  const l=lumi(m.fogSun);m.fogSun=m.fogSun.map((v,j)=>v+(C[1][j]*l/lumi(C[1])-v)*t.s*.9);for(const k of['glow','lan','bloom'])m[k]*=t[k];for(const k of['vib','bio','aur'])m[k]+=t[k]||0;m.dens*=.8;if(t.stars)m.stars=max(m.stars,t.stars*(mode==='day'?.3:1));
  // where the sea runs out into space it is always night above, whatever the hour
  if(t.space){const k=mode==='night'?1:.55,d=(c,f)=>{const q=min(1,f/(lumi(m[c])+.001));m[c]=m[c].map(v=>v*q)};d('top',.012);d('mid',.05*k+.02);d('fog',.075);d('cl',.05);d('cs',.02);d('deep',.02);d('shal',.09);m.stars=1;m.pl=1;m.aur+=.35;m.cloud=.2;m.sunI*=.7;m.glow=max(m.glow,1.7);m.lan=max(m.lan,1.7);m.bloom=max(m.bloom,.42);m.bio=max(m.bio,.7);m.dens*=.8;m.fogSun=m.fogSun.map(v=>v*.35)}return m}
function applyMode(k){const m=scenery();for(const a in m)if(Array.isArray(m[a]))m[a].forEach((v,i)=>now[a][i]+=(v-now[a][i])*k);else now[a]+=(m[a]-now[a])*k;
  const s=sky.material.uniforms,w=water.material.uniforms;s.top.value.fromArray(now.top);s.mid.value.fromArray(now.mid);s.cLit.value.fromArray(now.cl);s.cShade.value.fromArray(now.cs);s.uCloud.value=now.cloud+wet*.13;s.uDisc.value=now.disc*(1-wet*.8);s.uStars.value=max(now.stars,ex.stars*.95,chill?.draw||0)*(1-wet*.7);s.uAur.value=(now.aur+ex.aur)*(1-wet*.7);s.uPr.value=.165*(1+ex.moon*1.55+.18*ex.pop*sin(ex.pop*PI));spray.material.uniforms.uC.value.fromArray(now.foam).multiplyScalar(.45+now.hI*.35);petals.material.uniforms.uAmb.value.fromArray(now.hs).multiplyScalar(now.hI*.75);s.uPl.value=max(now.pl,ex.moon*(life?.dive?0:1))*(1-wet*.4);
  US.fogColor.value.fromArray(now.fog);scene.fog.color.fromArray(now.fog);US.fogDensity.value=scene.fog.density=now.dens*(1+wet*.35);U.uFogSun.value.fromArray(now.fogSun).multiplyScalar(1-wet*.45);
  U.uSun.value.fromArray(now.sun).normalize();U.uSunCol.value.fromArray(now.sunC).multiplyScalar(now.sunI*.33*(1-wet*.6)*(1-tripNow*.5));U.uGlow.value=now.glow;U.uLan.value=now.lan;
  U.uRimC.value.fromArray(now.rim);U.uSea.value.fromArray(now.sea);U.uWetAll.value=wet;grade.uniforms.vib.value=now.vib;
  sun.color.fromArray(now.sunC);sun.intensity=now.sunI*(1-wet*.45);hemi.color.fromArray(now.hs);hemi.groundColor.fromArray(now.hg);hemi.intensity=now.hI*(Q.env?.85:1.35);scene.environmentIntensity=.75;
  w.deep.value.fromArray(now.deep);w.shal.value.fromArray(now.shal);w.shoreC.value.fromArray(now.shore);w.foamC.value.fromArray(now.foam);w.uGlit.value=now.glit*(1-soft*.75);w.uBio.value=now.bio;w.uRain.value=wet;world.mistM.uniforms.uMist.value=now.mist;soft+=((gentle?1:0)-soft)*min(1,k*1.5);ren.toneMappingExposure=now.exp*(1-tripNow*.12)*(1-soft*.14);bloom.strength=now.bloom*(1-.6*near)*(1+tripNow*.05)*(1-soft*.5);
  const F=THEMES[theme];for(let i=0;i<3;i++){flA[i]+=((F?hueOf(F.c[1])[i]:1)-flA[i])*k;flB[i]+=((F?hueOf(F.c[4])[i]:1)-flB[i])*k}U.uFloraA.value.fromArray(flA);U.uFloraB.value.fromArray(flB);U.uFloraK.value+=((F&&!story?.mode?F.s*.82:0)-U.uFloraK.value)*k}
const flA=[1,1,1],flB=[1,1,1],hues={},hueOf=h=>hues[h]??=(()=>{const c=new THREE.Color(h).toArray(),l=lumi(c);return c.map(v=>min(3.2,v/l))})();
let told=false;function setMode(m){if(m==='night'&&!told&&ready&&playing){told=true;setTimeout(()=>announce('Drag upward to look at the stars',1),1500)}mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m))}

// ---- frame setup and quality
const comp=new EffectComposer(ren,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.4,.75,.92),view=new ScenePass(scene,cam),shafts=new ShaftPass(view),grade=new ShaderPass(GradeShader);comp.addPass(view);{const f=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>f(w/2|0,h/2|0)}comp.addPass(shafts);comp.addPass(bloom);{const m=bloom.materialHighPassFilter,l='vec4 texel = texture2D( tDiffuse, vUv );';m.fragmentShader=m.fragmentShader.replace(l,l+'if(any(isnan(texel))||any(isinf(texel)))texel=vec4(0.);');m.needsUpdate=true} // one bad pixel must never spread
comp.addPass(new OutputPass());comp.addPass(grade);
let choice=LEVELS[save.quality]?save.quality:'auto',level=choice==='auto'?(coarse?'medium':'high'):choice,Q=LEVELS[level],ratio=1;
function resize(){const w=innerWidth||800,h=innerHeight||600;ren.setPixelRatio(ratio);ren.setSize(w,h,false);comp.setPixelRatio(ratio);comp.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?70:56;cam.updateProjectionMatrix();mirror.rt.setSize(max(2,w*ratio*Q.mirror|0),max(2,h*ratio*Q.mirror|0));const px=h*ratio/900;for(const o of[motes,sparks,spray,petals])o.material.uniforms.uPx.value=px;night.px.value=px;grade.uniforms.px.value.set(1/(w*ratio),1/(h*ratio))}
// small screens get sharper pixels for the same amount of work
const topRatio=()=>{const r=Q.ratio*clamp(Math.sqrt(973e3/((innerWidth||1280)*(innerHeight||760))),1,1.6);return Q.ratio<1&&r<=1?r:min(devicePixelRatio||1,r)};
function setLevel(l){level=l;Q=LEVELS[l];ratio=topRatio();
  view.samples(Q.msaa);
  sun.castShadow=!!Q.shadow;if(Q.shadow&&sun.shadow.mapSize.x!==Q.shadow){sun.shadow.mapSize.set(Q.shadow,Q.shadow);sun.shadow.map?.dispose();sun.shadow.map=null}
  grade.uniforms.sharp.value=Q.sharp;world.detail=Q.detail;if(!Q.env)scene.environment=null;envAge=99;
  if(!!world.stone.defines.FINE!==!!Q.fine){if(Q.fine)world.stone.defines.FINE=1;else delete world.stone.defines.FINE;world.stone.needsUpdate=true}
  resize()}
addEventListener('resize',()=>{resize();if(ready)draw()});
let slow=0,fast=0,avg=16,settle=0,climbs=0;function quality(ms){if(ms>150||document.hidden)return;avg+=(ms-avg)*.04;if(settle>0){settle-=ms;return}slow=avg>27?slow+1:0;fast=avg<17.6&&playing?fast+1:0;
  const cap=topRatio();if(slow>80){slow=0;avg=20;settle=1500;if(ratio>cap*.75)ratio=max(.6,ratio*.86),resize();else if(choice==='auto'&&level!=='low')setLevel(ORDER[ORDER.indexOf(level)-1]);else if(ratio>.6)ratio=max(.6,ratio*.86),resize()}
  if(fast>600){fast=-1200;if(ratio<cap){ratio=min(cap,ratio*1.16);resize()}else if(choice==='auto'&&climbs<2&&ORDER.indexOf(level)<ORDER.indexOf(coarse?'medium':'high')){climbs++;setLevel(ORDER[ORDER.indexOf(level)+1])}}}
// the sky lights everything: a small blurred copy of it, renewed while the light is changing
const pm=new THREE.PMREMGenerator(ren),envS=new THREE.Scene(),envSky=new THREE.Mesh(sky.geometry,sky.material);envSky.frustumCulled=false;envS.add(envSky);let envRT=null,envAge=99,envMode='',envLeft=0;
function environment(dt){if(!Q.env)return;envAge+=dt;if(story?.mode){envMode='';return}const k=mode+theme+(raining?1:0);if(k!==envMode){envMode=k;envLeft=5}envLeft-=dt;if(!(envAge>90||envLeft>-1&&envAge>.8))return;envAge=0;const d=sky.material.uniforms.uDisc,o=d.value;d.value=0;const n=pm.fromScene(envS,0,.1,400);d.value=o;scene.environment=n.texture;envRT?.dispose();envRT=n}

// ---- input
const key={},ptr=new Map();let yaw=0,pitch=.20,dist=14.5,idle=9,stick=null,hold=!!save.hold,auto=!!save.auto&&!save.hold,raining=!!save.rain,wet=0,playing=false,close=0;let gentle=save.gentle??calm;const pace=$('vPace');
const act={KeyC:()=>panel('ship'),KeyL:()=>panel('look'),KeyQ:()=>toot(),KeyB:()=>visit(),KeyV:()=>dive(),KeyN:()=>{$('names').checked=!$('names').checked},Space:()=>{if(!trick())letGo()},KeyE:()=>fly.open(),KeyF:()=>toggle('drift'),KeyG:()=>toggle('hold'),KeyR:()=>toggle('rain'),KeyH:()=>quiet(),KeyO:()=>chill.zoneOut(),KeyP:()=>$('photo').click(),KeyM:()=>mute(),KeyT:()=>{const k=['dawn','day','dusk','night'];setMode(k[(k.indexOf(mode)+1)%4])},Digit1:()=>setMode('dawn'),Digit2:()=>setMode('day'),Digit3:()=>setMode('dusk'),Digit4:()=>setMode('night')};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||/range|color|text/.test(e.target.type)||e.target.tagName==='SELECT')return;if(story?.on){key[e.code]=1;if(!e.repeat)story.key(e);if(/^Arrow|Space/.test(e.code)&&e.target.tagName!=='BUTTON')e.preventDefault();return}if(!playing)return;if(chill.wake()){e.preventDefault();return}if(chill.mode){if(e.code==='Escape')chill.leave();return}if(chill.zone){quiet(false);return}if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;key[e.code]=1;if(/^Arrow|Space/.test(e.code))e.preventDefault();if(!e.repeat)life.type(e);if(!e.repeat)act[e.code]?.();if(e.code==='Escape'){quiet(false);panel(null)}});
addEventListener('keyup',e=>key[e.code]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0});
const cv=$('view');
cv.addEventListener('pointerdown',e=>{quiet(false);if(!playing&&!story?.on)return;cv.setPointerCapture(e.pointerId);const t=e.pointerType==='touch',steer=t&&(!stick||stick.pad)&&!chill?.mode;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,steer,x0:e.clientX,y0:e.clientY,t0:performance.now()});if(steer){stick={x:e.clientX,y:e.clientY,dx:0,dy:0};const s=$('stick');s.style.cssText=`display:block;left:${stick.x}px;top:${stick.y}px`}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;if(p.steer){let dx=(e.clientX-stick.x)/55,dy=(e.clientY-stick.y)/55;const l=max(1,hypot(dx,dy));stick.dx=dx/l;stick.dy=dy/l;$('stick').firstElementChild.style.transform=`translate(${stick.dx*42}px,${stick.dy*42}px)`}else{yaw-=(e.clientX-p.x)*.005;pitch=clamp(pitch+(e.clientY-p.y)*.004,-1.05,1.1);p.x=e.clientX;p.y=e.clientY;idle=0}});
const up=e=>{const p=ptr.get(e.pointerId),tap=p&&playing&&e.type==='pointerup'&&performance.now()-p.t0<300&&hypot(e.clientX-p.x0,e.clientY-p.y0)<12&&p.t0>zoned+400,air=fly.mode==='air'||fly.mode==='river';if(tap&&chill.mode){if(chill.mode==='stars'){ndc.set(p.x0/innerWidth*2-1,1-p.y0/innerHeight*2);ray.setFromCamera(ndc,cam);chill.star(ray.ray.direction)}}else if(tap&&!(air&&e.pointerType==='touch'))touchAt(p.x0,p.y0);else if(tap){const u=p.x0/innerWidth;fly.flip(u<.3?1:u>.7?-1:0,p.y0<innerHeight*.4?1:0)}if(p?.steer){stick=null;$('stick').style.display='none';$('stick').firstElementChild.style.transform=''}ptr.delete(e.pointerId)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();dist=clamp(dist*exp(e.deltaY*.001),6,42)},{passive:false});
function toggle(id){if(id==='drift'){auto=!auto;if(auto)hold=false}else if(id==='hold'){hold=!hold;if(hold){auto=false;if(playing)announce(coarse?'Drag left or right to steer. Pull down to slow.':'Steer with A and D or the left and right arrows',1)}}else raining=!raining;pressed()}
function pressed(){$('drift').setAttribute('aria-pressed',auto);$('hold').setAttribute('aria-pressed',hold);$('rain').setAttribute('aria-pressed',raining)}
let zoned=0;function quiet(v=!document.body.classList.contains('quiet')){if(!v&&chill?.zone){chill.zoneOut(false);zoned=performance.now()}const was=document.body.classList.contains('quiet');document.body.classList.toggle('quiet',v);if(v&&!was)announce(coarse?'Tap the water to bring the controls back':'Click the water or press H to bring the controls back',1)}
function announce(s,small){const p=$('place');p.textContent=s;p.style.fontSize=small?'18px':'';p.classList.add('show');clearTimeout(announce.t);announce.t=setTimeout(()=>p.classList.remove('show'),small?3200:5200)}
let muted=false;const sl={music:$('vMusic'),sea:$('vSea'),fx:$('vFx')};let ducked=false;function vols(){for(const k in sl)snd.setVol(k,muted||k==='music'&&ducked?0:+sl[k].value)}function mute(){muted=!muted;vols()}
for(const k in sl){if(save.vol&&k in save.vol)sl[k].value=save.vol[k];sl[k].oninput=()=>{muted=false;vols()}}vols();
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$('drift').onclick=()=>toggle('drift');$('hold').onclick=()=>toggle('hold');$('rain').onclick=()=>toggle('rain');$('release').onclick=()=>letGo();$('hide').onclick=()=>quiet(true);$('dive').onclick=()=>dive();$('tobar').onclick=()=>visit();$('wings').onclick=$('airWings').onclick=()=>fly.open();$('airFlip').onclick=()=>trick();
const SHEETS=['look','ship','sound','chill','panel','persona'];
function panel(id){for(const p of SHEETS){const on=p===id&&$(p).hidden;$(p).hidden=!on;document.querySelector(`[data-sheet=${p}]`)?.setAttribute('aria-expanded',on)}close=!$('persona').hidden;if(close)yaw=pitch=0;onPanel?.(id)}let onPanel=null;
document.querySelectorAll('[data-sheet]').forEach(b=>b.onclick=()=>panel(b.dataset.sheet));$('me').onclick=()=>panel('persona');$('meDone').onclick=()=>panel(null);$('bar').addEventListener('pointerup',()=>setTimeout(()=>document.activeElement?.blur?.()));
pressed();

// ---- the boat
let fly=null;const S={thr:0,x:save.x||0,z:save.z||0,h:save.h||0,v:1.2,w:0,steer:0,sx:0,sz:0,wander:0},heave={y:0,p:0,r:0};let lit=save.lit||0,T=save.t||20;
if(Array.isArray(save.ids))save.ids.forEach(i=>world.litIds.add(i));
const showCount=()=>$('count').textContent=lit?`${lit} lantern${lit===1?'':'s'} woken`:'';showCount();
const trick=()=>fly.flip(S.turn||0,S.pull||0);
function letGo(){world.release(S.x-sin(S.h)*1.5,3.2,S.z-cos(S.h)*1.5,1.5);snd.whoosh();sparks.burst(S.x,3,S.z,14,1.5)}
let sinceThud=9;
function sail(dt){
  if(story.on)story.drive(dt);else{
  let go=0,turn=0;
  if(playing&&!chill?.mode){go=(key.KeyW||key.ArrowUp?1:0)-(key.KeyS||key.ArrowDown?.45:0);turn=(key.KeyA||key.ArrowLeft?1:0)-(key.KeyD||key.ArrowRight?1:0);if(stick){go=clamp(-stick.dy*1.25+abs(stick.dx)*.35,-.45,1);turn=-stick.dx}
    if(hold)go=key.KeyS||key.ArrowDown||stick&&stick.dy>.6?0:1} // the boat keeps its own speed; you only steer
  const pull=key.KeyS||key.ArrowDown||stick&&stick.dy>.5?-1:stick?.dy<-.5||key.KeyW||key.ArrowUp?1:0;S.turn=turn;S.pull=pull;
  if((!playing||auto&&!go&&!turn&&!chill.mode)&&fly.mode==='sea'){ // drifting: wander toward sleeping lanterns, steer around rocks
    S.wander+=(Math.random()-.5)*dt*1.3;S.wander*=1-dt*.12;let want=S.wander*.5;const f=[-sin(S.h),-cos(S.h)];let bd=70,b=null;
    if(playing)for(const l of world.lanterns)if(!l.on){const a=(l.x-S.x)*f[0]+(l.z-S.z)*f[1];if(a>l.d*.45&&l.d<bd){bd=l.d;b=l}}
    if(b)want=clamp((f[1]*(b.x-S.x)-f[0]*(b.z-S.z))/b.d*2.2,-.8,.8);
    for(const h of life.dive?world.hits:[...world.hits,...fly.avoid()]){const dx=h[0]-S.x,dz=h[1]-S.z,a=dx*f[0]+dz*f[1],s=f[1]*dx-f[0]*dz,g=h[2]+6;if(a>-4&&a<h[2]+38&&abs(s)<g)want-=(s>=0?1:-1)*(1-abs(s)/g)*clamp(2.4-a/(h[2]+16),.2,2)}
    turn=clamp(want,-1,1);go=playing?6.5:1.7;S.cruise=1}else S.cruise=0;
  const boost=key.ShiftLeft||key.ShiftRight||stick&&hypot(stick.dx,stick.dy)>.985&&stick.dy<-.8?1.9:1,want=S.cruise?go*(playing?.6+pace.value*.4:1):go*30*boost*pace.value*(gentle?.7:1);
  if(!fly.rail(dt,turn)){const fw=fly.want(pull,want),up=fly.mode==='air';
  if(fw)S.v+=(fw[0]-S.v)*(1-exp(-dt*fw[1]));else S.v+=(want-S.v)*(1-exp(-dt*(S.cruise?.6:go?(want>S.v?.85:1.1):.42)));S.w+=(turn*(.80-.22*clamp(abs(S.v)/50,0,1))*clamp(.35+abs(S.v)*.10,0,1)-S.w)*dt*2.1;S.h+=S.w*dt;S.steer+=(turn-S.steer)*(1-exp(-dt*3.5));
  const tx=-sin(S.h)*S.v,tz=-cos(S.h)*S.v,g=1-exp(-dt*(2.2+abs(S.v)*.03));S.sx+=(tx-S.sx)*g;S.sz+=(tz-S.sz)*g;S.x+=S.sx*dt;S.z+=S.sz*dt;
  sinceThud+=dt;for(const h of up?[...world.hits,...world.airHits]:world.hits){if(up&&(h.length>4?fly.y+2<h[3]||fly.y>h[4]:fly.y>(h[3]??999)))continue;const dx=S.x-h[0],dz=S.z-h[1],d=hypot(dx,dz)||1,o=h[2]+1.9-d;if(o>0){const nx=dx/d,nz=dz/d;S.x+=nx*o;S.z+=nz*o;const vn=S.sx*nx+S.sz*nz;if(vn<0){S.sx-=nx*vn*1.25;S.sz-=nz*vn*1.25;S.v*=1-min(.7,-vn*.07);if(up){S.v=max(S.v,12)}else if(sinceThud>.8&&vn<-1){snd.thud(-vn);rip.drop(S.x-nx*2,S.z-nz*2,2.5,.16);sinceThud=0}}}}}
  if(!life.dive)fly.step(dt,turn,pull)}
  const f=[-sin(S.h),-cos(S.h)],H=k=>waveH(S.x+f[0]*k,S.z+f[1]*k,T),Q=k=>waveH(S.x-f[1]*k,S.z+f[0]*k,T),a=H(3),b=H(-3),c=Q(1.2),d=Q(-1.2),fast=clamp(abs(S.v)/45,0,1),k=1-exp(-dt*6),was=heave.y;
  // the hull rides the swell, bobs on its own, lifts its bow with speed and leans into turns
  const off=!story.on&&fly.mode!=='sea';const chop=(sin(T*9.1)*.5+sin(T*13.7+1)*.35+sin(T*5.3)*.4)*fast;
  heave.y+=((a+b+c+d)/4+sin(T*1.15)*.045+chop*.05+fast*.10-heave.y)*k;heave.p+=(Math.atan2(a-b,6)*1.1+sin(T*.9+1)*.016+fast*.075+chop*.012-heave.p)*k;heave.r+=(Math.atan2(c-d,2.4)*.42+clamp(S.w*S.v*.016,-.26,.26)+sin(T*.75)*.026-heave.r)*k;heave.v=off?0:(heave.y-was)/dt;if(off){heave.y=fly.y;heave.p=fly.p;heave.r=fly.r}
  boat.position.set(S.x,heave.y+(off||story.on?0:fly.sag()),S.z);{const q=off?1:1-soft*.65;boat.rotation.set(heave.p*q,S.h,heave.r*q,'YXZ')}boat.wheel.rotation.z=S.steer*1.9;boat.rudder.rotation.y=-S.steer*.55;if(!story.on)fly.pose(dt);
  if(sailor.ready&&sailor.root.visible){let ly=S.steer*.45+sin(T*.23)*.25*(1-fast),lp=.02;if(close){ly=clamp(yaw*.75,-.9,.9)+sin(T*.5)*.05;lp=clamp(pitch*-.3,-.2,.2)}else if(now.stars>.5&&sin(T*.11)>.55&&!fast)lp=-.32;sailor.pose(T,dt,wheelAt,clamp(-S.steer*.6,-.75,.75),S.v,ly,lp)}
  pet.update(T,dt,off&&fly.mode!=='pool',fly.vy,S.turn||0);
  // spray off the bow, more as you go faster
  const sp=abs(S.v);if(sp>7&&!off&&!life.dive){S.sprayAcc=(S.sprayAcc||0)+dt*min(420,(sp-6)*13);while(S.sprayAcc>1){S.sprayAcc--;const s=Math.random()<.5?1:-1,u=Math.random(),al=3.4-u*2.6,r=.45+u*.75,o=sp*(.05+Math.random()*.10);spray.emit(S.x+f[0]*al-f[1]*s*r,.12+heave.y,S.z+f[1]*al+f[0]*s*r,S.sx*.72-f[1]*s*(1.2+o),1+Math.random()*(1.1+sp*.075),S.sz*.72+f[0]*s*(1.2+o),.35+Math.random()*.9)}}spray.flush()
}
let simAcc=0,rainAcc=0;
function ripples(dt){simAcc=min(simAcc+dt,.05);const f=[-sin(S.h),-cos(S.h)];
  let st=0;const steps=Math.floor(simAcc*60)||1,X0=ripples.x??S.x,Z0=ripples.z??S.z;
  while(simAcc>=1/60){simAcc-=1/60;st++;const u=min(1,st/steps),bx=X0+(S.x-X0)*u,bz=Z0+(S.z-Z0)*u,wet_=fly.mode==='sea',q=wet_?abs(S.v):0;ripples.x=bx;ripples.z=bz;rip.hull(bx,bz,S.h,wet_?clamp(.5*exp(-q*.17),.016,.5):0,clamp((heave.v||0)*-.045,-.03,.03));
    if(q>1.5)for(const s of[-1,1]){const j=Math.random();rip.foam(bx-f[0]*(3.9+j)-f[1]*s*.45*Math.random(),bz-f[1]*(3.9+j)+f[0]*s*.45*Math.random(),1.0+min(1,q*.03),min(.95,q*.045));if(q>4)rip.foam(bx+f[0]*(3.0-j*1.5)-f[1]*s*(.7+j*.5),bz+f[1]*(3.0-j*1.5)+f[0]*s*(.7+j*.5),.6+min(.6,q*.015),min(.9,q*.032))}
    if(wet>.2)for(let i=0;i<4;i++)rip.drop(S.x+(Math.random()-.5)*70,S.z+(Math.random()-.5)*70,.55,-.10*wet);
    const n=world.lanterns;if(n.length&&Math.random()<.12){const l=n[Math.random()*n.length|0];rip.drop(l.x,l.z,1.2,.02)}
    const hs=world.hits.map(h=>[h,hypot(h[0]-S.x,h[1]-S.z)-h[2]]).sort((a,b)=>a[1]-b[1]);rip.rocks.forEach((r,i)=>hs[i]?r.set(hs[i][0][0],hs[i][0][1],hs[i][0][2]*1.02,0):r.set(1e6,1e6,0,0));
    rip.step(S.x,S.z)}}
function wake(){if(fly.y>10||life.dive)return;for(const l of world.lanterns)if(l.d<3.4&&fly.mode==='sea'){const k=(3.4-l.d)*.12/(l.d||1);l.x+=(l.x-S.x)*k;l.z+=(l.z-S.z)*k}
 for(const l of world.lanterns)if(!l.on&&l.d<8.5&&playing)awake(l)}
function awake(l){{l.on=1;l.pop=2.2;world.litIds.add(l.id);lit++;showCount();
  const r=[cos(S.h),-sin(S.h)];snd.chime(clamp(((l.x-S.x)*r[0]+(l.z-S.z)*r[1])/9,-.8,.8));rip.drop(l.x,l.z,1.6,.15);rip.foam(l.x,l.z,3,.7);sparks.burst(l.x,1.2,l.z,34,3.4);
  if(lit%10===0)setTimeout(()=>{snd.bloomChord();for(let i=0;i<22;i++)setTimeout(()=>{const a=Math.random()*6.28,d=9+Math.random()*30;world.release(S.x+cos(a)*d,1.2,S.z+sin(a)*d,1.6+Math.random())},i*110)},700)}}
// ---- touch anything: find what is under the finger, give it a voice, and send a wave of light out from it
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),tc=new THREE.Vector3(),TINT=[[.25,1,.85],[1,.35,.75],[.45,.6,1],[1,.75,.25],[.7,.4,1],[.5,1,.35]];let tapN=0;
function ball(o,d,x,y,z,r){tc.set(x,y,z).sub(o);const a=tc.dot(d);if(a<0)return 1e9;const q=tc.lengthSq()-a*a;return q<r*r?a-Math.sqrt(r*r-q):1e9}
const touchables=[]; // extra things that react: {x,y,z,r,kind,act}
function touchAt(px,py){ndc.set(px/innerWidth*2-1,1-py/innerHeight*2);ray.setFromCamera(ndc,cam);const o=ray.ray.origin,d=ray.ray.direction;let best=1e9,hit=null;const see=(t,h)=>{if(t<best){best=t;hit=h}};
  see(ball(o,d,boat.position.x,boat.position.y+1.5,boat.position.z,3.1),{kind:'boat'});for(const j of world.jel)see(ball(o,d,j.position.x,j.position.y-1,j.position.z,2.6*j.sc),{kind:'jelly',act:()=>j.pk=T});for(const j of world.man)see(ball(o,d,j.position.x,j.position.y,j.position.z,3.6*j.sc),{kind:'manta',act:()=>j.pk=T});
  for(const l of world.lanterns)see(ball(o,d,l.x,.8,l.z,1.5),{kind:'lantern',act:()=>{if(!l.on)awake(l);else l.pop=2.2}});for(const l of world.sl)if(l.lit>.3)see(ball(o,d,l.x,l.y,l.z,1.7),{kind:'lantern',act:()=>{l.v+=1.6;l.vx+=d.x*1.5;l.vz+=d.z*1.5}});
  for(const q of life.touch)if(q.on!==false){const t=ball(o,d,q.x,q.y,q.z,q.r);if(t>best)continue;if(!q.o?.big){see(t,q);continue}const h=ray.intersectObject(q.o.g,true).find(h=>h.object.material.isMeshStandardMaterial);if(h)see(h.distance,q)}
  for(const q of touchables)if(q.on!==false)see(ball(o,d,q.x,q.y,q.z,q.r),q);
  const L=[];for(const c of world.chunks.values())for(const it of c.items){for(const m of[it.s,it.p,it.l])if(m){const b=m.geometry.boundingSphere;tc.copy(b.center).applyMatrix4(m.matrixWorld);const r=b.radius*m.matrixWorld.getMaxScaleOnAxis(),t=ball(o,d,tc.x,tc.y,tc.z,r);if(t<1e9&&t<450)L.push([t,m,it])}}
  for(const f of fly.live)if(f.type==='ramp'){const t=ball(o,d,f.x+f.d[0]*f.o.L/2,3,f.z+f.d[1]*f.o.L/2,f.o.L*.6);if(t<1e9)L.push([t,f.g.children[0],{ramp:1}])}
  L.sort((a,b)=>a[0]-b[0]);for(const [t,m,it] of L.slice(0,14)){if(t>best)break;const h=ray.intersectObject(m,false)[0];if(h&&h.distance<best){const tag=m===it.p&&h.face?m.geometry.attributes.uv.getX(h.face.a):0;see(h.distance,{kind:it.ramp?'metal':m===it.s?'stone':m===it.l||tag===2?'tree':tag===3?'mushroom':tag===1?'crystal':it.kind==='lily'?'mushroom':'metal'})}}
  if(d.y<0&&!life.dive)see(-o.y/d.y,{kind:'water'});if(life.dive&&best>1e8)see(26,{kind:'crystal'});if(!hit&&d.y>0&&life.skyTouch(d))return;if(!hit||best>1200)hit={kind:'sky'};
  const k=1-py/innerHeight,pan=clamp(px/innerWidth*2-1,-1,1)*.7,c=hit.tint||TINT[tapN%6];
  if(hit.kind==='boat'){pet.poke();return toot()}if(hit.act?.()!==false)snd.touch(hit.kind,k,pan);
  if(hit.kind==='sky'){night.shoot(T,cam,Math.random()<.4);sparks.burst(o.x+d.x*60,o.y+d.y*60,o.z+d.z*60,30,9,[.7,.85,1]);return}
  const x=o.x+d.x*best,y=o.y+d.y*best,z=o.z+d.z*best,i=tapN++%3;U.uTap.value[i].set(x,y,z,T);U.uTapC.value[i].set(c[0],c[1],c[2]).multiplyScalar(hit.kind==='water'?.55:.9);sparks.burst(x,y+.2,z,hit.kind==='water'?16:30,min(9,2.5+best*.05),c);if(hit.kind==='water'&&best<70){rip.drop(x,z,1.7,-.28);rip.foam(x,z,1.3,.6);world.splash(x,z,.8)}}
function toot(){if(!playing)return;snd.horn(ship.horn);pet.poke();rip.drop(S.x-sin(S.h)*5,S.z-cos(S.h)*5,2.2,.22);fly.glow=1;life.honk()}
let regT=0,cy=0,cx=S.x,cz=S.z,cyaw=S.h;const look=new THREE.Vector3();
// doors back to the bar: sail through a ring, or into the cave you came from
function visit(ring=false){if(!playing||story.on)return;fly.reset();playing=false;panel(null);stick=null;$('stick').style.display='none';ptr.clear();for(const k in key)key[k]=0;document.body.classList.remove('on');story.visit(true,ring)}
function doors(){if(fly.y>6||life.dive)return;for(const o of world.portals){const dx=S.x-o.x,dz=S.z-o.z,a=dx*o.nx+dz*o.nz,b=abs(dx*o.nz-dz*o.nx),was=o.was;o.was=a;if(was!==undefined&&was*a<0&&abs(was-a)<8&&b<3.9&&playing&&S.cruise!==1){o.was=undefined;const s=Math.sign(a)*26;S.x=o.x-o.nx*-s;S.z=o.z-o.nz*-s;return visit(true)}}
  if(playing&&story.blend<=0&&S.z>68&&S.z<84&&abs(S.x)<6&&S.cruise!==1){S.z=48;S.h=0;S.v=3;visit(true)}}
function place(dt){regT+=dt;if(regT<1.2)return;regT=0;if(life.dive)return;const r=regionAt(S.x,S.z);if(r!==region&&playing){region=r;announce(REGIONS[r].name)}}
let lifted=0,lean=0;const eye=new THREE.Vector3(),aim=new THREE.Vector3();
function camera(dt){if(chill?.zone)chill.zoneCam(dt);idle+=chill?.zone||chill?.mode?0:dt;if(chill?.zone||chill?.mode)idle=0;near+=((close?1:0)-near)*(1-exp(-dt*2.6));if(idle>5&&abs(S.v)>2&&!ptr.size&&!close){yaw*=1-min(1,dt*.35);if(abs(S.v)>10&&pitch<.12)pitch+=(.14-pitch)*min(1,dt*.5)}let dh=S.h-cyaw;cyaw+=dh*(1-exp(-dt*1.5));const k=1-exp(-dt*(5+abs(S.v)*.22));cx+=(S.x-cx)*k;cz+=(S.z-cz)*k;const up=fly.mode!=='sea';lifted+=((up?1:0)-lifted)*(1-exp(-dt*(up?3:1.6)));cy+=(heave.y-cy)*(1-exp(-dt*(1.5+lifted*8)));lean+=((fly.mode==='river'||fly.mode==='air'?max(0,-fly.p)*(fly.mode==='river'?1.15:.35)*(1-soft*.5):0)-lean)*(1-exp(-dt*3.5));
  const a=cyaw+yaw+(calm||playing?0:sin(T*.05)*.06),d=dist+min(7,abs(S.v)*.12)+lifted*2.5,pt=min(1.35,max(pitch,.03)+lean);let x=cx+sin(a)*cos(pt)*d,z=cz+cos(a)*cos(pt)*d,y=2+cy+sin(pt)*d;
  for(const h of up?[...world.hits,...world.airHits]:world.hits){if(h.length>4?y<h[3]-1||y>h[4]:up&&y>(h[3]??999))continue;const dx=x-h[0],dz=z-h[1],q=hypot(dx,dz)||1,o=h[2]*1.05+1.6-q;if(o>0){x+=dx/q*o;z+=dz/q*o;y+=o*.35}}
  y=max(y,waveH(x,z,T)+1.1);cam.position.set(x,y,z);const fl=playing?4:9;look.set(cx-sin(a)*fl,3+cy+(playing?0:2.6)+pitch*-.6,cz-cos(a)*fl);if(pitch<0)look.y+=Math.tan(-pitch)*(d+fl);cam.lookAt(look);
  if(near>.001){const n=near*near*(3-2*near),w=innerWidth>760?.42:0;aim.set(SAILOR.x,SAILOR.y+1.60,SAILOR.z);const q=clamp(yaw,-2.6,2.6),e=1.95;eye.set(aim.x-sin(q)*e,aim.y+.10+sin(clamp(pitch,-.15,.6))*e,aim.z-cos(q)*e);boat.localToWorld(eye);boat.localToWorld(aim);cam.position.set(x,y,z).lerp(eye,n);look.set(cx-sin(a)*fl,3+cy,cz-cos(a)*fl).lerp(aim,n);cam.lookAt(look);cam.translateX(w*n*.9);cam.translateY(-.10*n*(w?0:1.6))}
  const fov=(cam.aspect<1?70:56)+clamp(abs(S.v)-8,0,50)*.30*(1-soft*.9)-near*14;if(abs(fov-cam.fov)>.02){cam.fov+=(fov-cam.fov)*(1-exp(-dt*2.5));cam.updateProjectionMatrix()}cam.updateMatrixWorld()}
let flashed=-9;const flash=(c,k=1)=>{const q=performance.now()/1000;if(q-flashed<2.5)k=min(k,.25);else flashed=q;k*=gentle?.35:.85; // never two bright moments close together
  wash.style.transition='none';wash.style.background=c;wash.style.opacity=k;requestAnimationFrame(()=>requestAnimationFrame(()=>{wash.style.transition='opacity 1.6s';wash.style.opacity=0;setTimeout(()=>wash.style.transition='',1700)}))};
// one breath down: a second sea under this one
let dove=-9;function dive(on){if(!playing||story.on||T-dove<1.5&&T>dove)return;if(!life.dive&&fly.mode!=='sea')return announce('Land first, then dive',1);if(life.toggle(on)===false)return;dove=T;envMode=''}
function dived(on){flash(on?'#0d6a88':'#dff8ff');snd.splash(.8);snd.muffle(on?.42:1);$('dive').setAttribute('aria-pressed',on);world.lanterns.length=world.hits.length=world.airHits.length=world.portals.length=0;fly.reset();fly.group.visible=!on;applyMode(1);if(on)announce('Dive again to come back up',1);else{world.stream(S.x,S.z,true);world.splash(S.x,S.z,3)}}
// the door in the sea opens in front of something enormous, somewhere else
function through(){const c=[];const X=Math.floor(S.x/180),Z=Math.floor(S.z/180);for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++)if(hypot(i,j)>6){const k=world.wonders.siteAt(X+i,Z+j);if(k&&world.wonders.BIG[k])c.push([k,X+i,Z+j])}const [k,a,b]=c.sort(()=>Math.random()-.5).find(q=>!life.found.has(q[0]))||c[0],x=(a+.5)*180,z=(b+.5)*180,h=Math.random()*6.28;flash('#fff6d8');snd.portal();S.x=x+sin(h)*105;S.z=z+cos(h)*105;S.h=h;S.sx=S.sz=S.w=0;world.stream(S.x,S.z,true);fly.reset();fly.update(0,S.x,S.z,true);cx=S.x;cz=S.z;cyaw=S.h;yaw=0;ripples.x=ripples.z=undefined;regT=0}
const v3=new THREE.Vector3(),WHITE=new THREE.Color(0xffffff);
function lights(){v3.set(0,1.75,-5.5).lerp(eye.set(.5,2.45,2.0),near);boat.localToWorld(v3);lamps[0].position.copy(v3);lamps[0].intensity=now.lan*(26-near*21)*(.95+.05*sin(T*7));lamps[0].color.copy(lampC).lerp(WHITE,.12);const n=world.lanterns.filter(l=>l.on&&l.d<45).sort((a,b)=>a.d-b.d);for(let i=1;i<3;i++){const l=n[i-1];if(l){lamps[i].position.set(l.x,2,l.z);lamps[i].intensity=l.lit*now.lan*15*clamp((45-l.d)/20,0,1)}else lamps[i].intensity=0}
  const q=2*95/sun.shadow.mapSize.x,x=Math.round(S.x/q/8)*q*8,z=Math.round(S.z/q/8)*q*8;sun.target.position.set(x,0,z);sun.position.copy(U.uSun.value).setY(max(.24,U.uSun.value.y)).normalize().multiplyScalar(210).add(sun.target.position);shafts.aim(cam,U.uSun.value,(.55-.30*now.stars)*(1-wet*.8)*(1-near)*Q.shafts)}

// inside Arrow's: small, warm and close, so the lights and shadows are set up differently
let barEnv=null;function snug(on){if(on===tight)return;tight=on;const c=sun.shadow.camera;Object.assign(c,on?{left:-6.5,right:6.5,top:5,bottom:-5,near:.05,far:9}:{left:-95,right:95,top:95,bottom:-95,near:10,far:420});c.updateProjectionMatrix();sun.shadow.normalBias=on?.012:.35;sun.shadow.bias=on?-.0004:-.0006}
function indoors(){applyMode(1);story.lights(lamps,sun,T,now);snug(true);scene.environment=null;if(Q.env){if(!barEnv){const rt=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType}),cc=new THREE.CubeCamera(.1,40,rt);cc.position.set(6,FLOOR+1.9,327.4);scene.add(cc);for(const o of[water,sky,motes,petals,night.group])o.visible=false;ren.shadowMap.needsUpdate=true;cc.update(ren,scene);scene.remove(cc);barEnv=pm.fromCubemap(rt.texture).texture;rt.dispose()}scene.environment=barEnv}if(!indoors.warm){indoors.warm=true;const d=story.den;d.show(true,true,true,false);boat.visible=water.visible=true;ren.compile(scene,cam);boat.visible=false;d.show(true,true,false,false)}}
function inStory(dt){const s=story;s.tick(T,dt);if(!s.on)return;applyMode(1-exp(-dt*(s.mode?1.6:.55)));if(!s.dry){sail(dt);ripples(dt)}
  if(s.out)world.update(T,dt,0,min(S.z,40),0,0);else world.stream(0,0);world.lanterns.length=0;world.hits.length=0;s.camera(T,dt);snug(s.dry);s.lights(lamps,sun,T,now);
  if(!s.dry){const x=S.x,z=S.z;sun.target.position.set(0,0,min(z,20));sun.position.copy(U.uSun.value).setY(max(.24,U.uSun.value.y)).normalize().multiplyScalar(210).add(sun.target.position)}shafts.aim(cam,U.uSun.value,s.mode?0:.5*Q.shafts);
  if(s.mode){scene.environmentIntensity=s.dry?.8:.10;hemi.intensity=now.hI}
  const w=water.material.uniforms;w.uHull.value.set(S.x,S.z,cos(S.h),sin(S.h));w.uHullY.value.set(boat.position.y,sin(heave.p),sin(heave.r));w.uSpd.value=abs(S.v);U.uBoat.value.set(S.x-sin(S.h)*4.5,S.z-cos(S.h)*4.5,0);water.position.set(S.x,0,S.z);rain.visible=false;night.update(T,dt,cam,now.stars);snd.ambience(s.dry?0:abs(S.v),1,s.dry?.35:0)}
function tick(dt){{secretT=max(0,secretT-dt);tripNow+=(max(trip,secretT>0?gentle?.3:1:0)-tripNow)*min(1,dt*(secretT>0?.4:1.5));{const k=clamp(ex.green/6,0,1);grade.uniforms.uTint.value.setRGB(.02*k,.42*k,.10*k)}const u=grade.uniforms,k=story.on&&story.dry?tripNow*.4:tripNow;u.trip.value=k;u.t.value=T;u.move.value=gentle?0:1;U.uTrip.value=k;const w=WAKES.find(o=>o[0]===(secretT>0?'rainbow':ship.wake)),q=water.material.uniforms.wakeC.value;w[2]?q.set(...w[2],ship.wake==='rainbow'?2:1):q.set(1,1,1,0)}if(!story.on)dt=fly.slow(dt)*(1-.62*clamp(life.slow,0,1));T+=dt;U.uTime.value=T;fly.group.visible=!life.dive&&(!story.on||story.out);if(story.on){if(story.out)fly.update(dt,0,min(S.z,0)),life.update(T,dt);return inStory(dt)}story.tick(T,dt);snug(false);U.uTime.value=T;wet+=((raining?1:0)-wet)*min(1,dt*.7);applyMode(1-exp(-dt*(chill.zone?.09:.85)));sail(dt);if(!life.dive){world.update(T,dt,S.x,S.z,S.h,S.v);fly.update(dt,S.x,S.z)}life.update(T,dt);wake();ripples(dt);camera(dt);chill.update(dt);story.after(dt);document.body.classList.toggle('air',playing&&fly.mode!=='sea');lights();place(dt);if(playing)doors();
  {const w=water.material.uniforms,k=fly.mode==='sea'||fly.mode==='pool'?0:1e5;w.uHull.value.set(S.x+k,S.z,cos(S.h),sin(S.h));w.uHullY.value.set(boat.position.y,sin(heave.p),sin(heave.r));w.uSpd.value=k?0:abs(S.v);night.update(T,dt,cam,sky.material.uniforms.uStars.value);const nl=night.lines;nl.value+=(($('names').checked?1:0)-nl.value)*min(1,dt*2)}
  U.uBoat.value.set(S.x-sin(S.h)*4.5+(fly.y>6?1e5:0),S.z-cos(S.h)*4.5,0);water.position.set(S.x,0,S.z);rain.visible=wet>.02&&!life.dive;rain.material.uniforms.uRain.value=wet;snd.ambience(abs(S.v),mode==='night'||mode==='dusk'?1:0,wet)}
let frame=0;ren.shadowMap.autoUpdate=false;
function drawBar(){const f=story.den.floor,o=[water,sky,motes,petals,night.group,sparks,spray];const was=o.map(x=>x.visible);for(const x of o)x.visible=false;ren.shadowMap.needsUpdate=(frame++&1)===0;f.visible=false;const m=f.material.uniforms;mirror.render(ren,scene,cam,FLOOR);f.visible=true;m.refl.value=mirror.rt.texture;m.texM.value.copy(mirror.tm);comp.render();o.forEach((x,i)=>x.visible=was[i])}
function draw(){ren.info.reset();if(story.on&&story.dry)return drawBar();if(life.dive){water.visible=petals.visible=night.group.visible=false;sky.visible=motes.visible=true;ren.shadowMap.needsUpdate=(frame++&1)===0;return comp.render()}const deep=story.on&&!story.out;sky.visible=night.group.visible=!deep;const w=water.material.uniforms;bed.update(ren,scene,S.x,S.z,world.version);w.uHt.value=bed.rt.texture;w.uHtC.value.copy(bed.at);water.visible=motes.visible=petals.visible=false;const rv=rain.visible;rain.visible=false;ren.shadowMap.needsUpdate=(frame++&1)===0;world.mirrored(true);mirror.render(ren,scene,cam);world.mirrored(false);water.visible=true;motes.visible=petals.visible=!deep;rain.visible=rv;
  w.refl.value=mirror.rt.texture;w.texM.value.copy(mirror.tm);w.sim.value=rip.texture;w.simC.value.copy(rip.center);comp.render()}
function store(){try{localStorage.lanternTide=JSON.stringify({mode,quality:choice,theme,trip,style,rain:raining,ship,gentle,found:[...life.found],sky:chill.sky,met:story.met,look:sailor.look,auto,hold,lit,x:S.x,z:S.z,h:S.h,t:T,ids:[...world.litIds].slice(-400),pace:+pace.value,names:$('names').checked,vol:Object.fromEntries(Object.entries(sl).map(([k,e])=>[k,+e.value]))})}catch{}}
setInterval(()=>playing&&store(),4000);addEventListener('pagehide',()=>playing&&store());

// ---- the sailor: the default one, or you
if(save.pace)pace.value=save.pace;if(save.names===false)$('names').checked=false;
world.splash=(x,z,k)=>{rip.drop(x,z,1.2,.14*k);rip.foam(x,z,1.6,.6*k);for(let i=0;i<14;i++){const a=Math.random()*6.28,q=Math.random()*1.6;spray.emit(x,.1,z,cos(a)*q,1.5+Math.random()*2.4*k,sin(a)*q,.4+Math.random()*.6)}};
try{localStorage.removeItem('lanternTideSailor')}catch{} // the old photo sailor is gone for good
const PICK={meFit:['fit',FITS],meHair:['style',STYLES],meHat:['hat',HATS],meCloth:['cloth'],meHairC:['hair'],meSkin:['skin'],meEyes:['eyes']};
for(const id in PICK)if(PICK[id][1])$(id).innerHTML=PICK[id][1].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
function dress(l){for(const id in PICK){const [k,o]=PICK[id];if(o?!o.some(e=>e[0]===l[k]):!/^#[0-9a-f]{6}$/i.test(l[k]))l[k]=DEFAULT[k]}sailor.wear(l);for(const id in PICK)$(id).value=l[PICK[id][0]]}
let tw;for(const id in PICK)$(id).oninput=()=>{clearTimeout(tw);tw=setTimeout(()=>dress(Object.fromEntries(Object.values(PICK).map(([k],i)=>[k,$(Object.keys(PICK)[i]).value]))),60)};
$('meMix').onclick=()=>{const one=a=>a[Math.random()*a.length|0];dress({fit:one(FITS)[0],style:one(STYLES.slice(0,4))[0],hat:one(HATS)[0],cloth:one(['#1f5f8f','#8f2f5f','#2f8f6a','#c2572f','#5a3fa0','#d99a2a','#e0508a','#20303f']),hair:one(['#2a1a14','#5a3018','#c08a3a','#d85a9a','#3fb8c8','#8a5ae0','#e8e0d0']),skin:one(['#f0c8a4','#d8a078','#b97a52','#8a5535','#5a3522']),eyes:one(['#3f8f7a','#4a6fd0','#6a3f1a','#8a5ae0','#c08a2a'])});snd.chime(0)};
dress({...DEFAULT,...(save.look||{})});
const ui=makeUI({cfg:ship,snd,announce,theme:()=>theme,setTheme:k=>{theme=k;snd.setStyle(style,theme)},trip:()=>trip,setTrip:v=>{trip=v},style:()=>style,setStyle:k=>{style=k;snd.setStyle(style,theme)},horn:()=>toot(),duck:v=>{ducked=v;vols()},
  boat:k=>{boat.refit(hull());pet.set(ship.pet);lampC.set(ship.lamp);$('sailC').hidden=ship.sail==='none';if(k==='pet'||k==='all')pet.poke()},link:()=>pack('v',{m:mode,k:theme,t:trip,s:style,r:raining?1:0,b:ship,l:sailor.look})});snd.setStyle(style,theme);
$('gentle').checked=gentle;const setGentle=v=>{gentle=v;$('gentle').checked=v;$('gentle2').setAttribute('aria-pressed',v)};setGentle(gentle);$('gentle').onchange=()=>{setGentle($('gentle').checked);store()};$('gentle2').onclick=()=>setGentle(!gentle);$('vQual').value=choice;$('vQual').onchange=()=>{choice=$('vQual').value;if(choice!=='auto')setLevel(choice);else{setLevel(coarse?'medium':'high');slow=fast=0;settle=1500}};

// ---- the bar downstairs of everything
const wash=$('wash');{const h=world.hide;world.hide=(on,part)=>{h(on,part);life?.hide(on)}}story=makeStory({scene,world,boat,sailor,S,U,snd,sparks,rip,ren,cam,lite:coarse,calm,key,save,stick:()=>stick,aspect:()=>cam.aspect,theme:k=>{theme=k;snd.setStyle(style,theme);ui.sync()},bar:indoors,bump:v=>{heave.y-=v},wash:(c,k)=>{wash.style.background=`radial-gradient(circle,transparent 10%,${c} 120%)`;wash.style.opacity=k*.75},
  snap:()=>{cx=S.x;cz=S.z;cyaw=S.h;yaw=0;pitch=.2;near=0;ripples.x=ripples.z=undefined},reveal:()=>{lamps.forEach(l=>l.color.set(0xff9a45));scene.environmentIntensity=.75},
  fireworks:()=>{for(let i=0;i<40;i++)setTimeout(()=>{const a=Math.random()*6.28,d=8+Math.random()*34;world.release(S.x+cos(a)*d,1.2,S.z-26+sin(a)*d*.8,1.8+Math.random()*1.4)},i*90);for(let i=0;i<5;i++)sparks.burst((i-2)*2.4,2+i%2*2,68,34,4)},
  begin:()=>{lamps.forEach(l=>l.color.set(0xff9a45));if(story.blend){cx=S.x;cz=S.z;cyaw=S.h;yaw=0;pitch=.2}else{applyMode(1)}begin();store()}});
fly=makeFlight({scene,world,boat,S,snd,sparks,spray,rip,calm,playing:()=>playing,pool:(x,z,r,d)=>water.material.uniforms.uPool.value.set(x,z,r,d),tell:()=>announce(coarse?'Tap to flip. The wings button lets you glide.':'Space to flip, E for wings',1)});
life=makeLife({scene,world,wonders:world.wonders,fly,S,snd,sparks,spray,rip,night,skyM:sky,cam,ex,save,story:()=>story,playing:()=>playing,announce,theme:()=>theme,style:()=>style,gentle:()=>gentle,stars:()=>sky.material.uniforms.uStars.value,heave:()=>heave.y,
  secret:()=>{secretT=80;snd.bloomChord();flash('#c8ff9a',.7)},through,dived,roulette:()=>{$('boMix').click();const k=Object.keys(THEMES);theme=k[Math.random()*k.length|0];snd.setStyle(style,theme);trip=max(trip,.35);ui.sync();flash('#ffd0f0',.6)}});
const showFound=()=>{$('found').replaceChildren(...[...life.found].map(k=>{const li=document.createElement('li');li.textContent=NAMES[k];return li}));$('foundNone').hidden=life.found.size>0};showFound();life.onFind=k=>{showFound();announce(NAMES[k],1);store()};
chill=makeChill({scene,cam,S,world,snd,sparks,save,announce,panel:k=>{if(k===null){for(const p of SHEETS)if(!$(p).hidden)return panel(p)}else panel(k)},quiet,setMode,mode:()=>mode,store,stars:()=>sky.material.uniforms.uStars.value,playing:()=>playing,under:()=>life.dive||story.on&&!story.out,film:grade.uniforms.film.value,act,stick:v=>{stick=v},
  cruise:v=>{if(v!==undefined){auto=v;if(v)hold=false;pressed()}return auto},run:v=>{if(v){prev=performance.now();snd.rest(false);ren.setAnimationLoop(loop)}else{ren.setAnimationLoop(null);snd.rest(true)}},
  snap:mark=>new Promise(ok=>{const was=ratio;ratio=clamp(2200/max(innerWidth,innerHeight),was,2.6);resize();draw();const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);ratio=was;resize();draw();mark(c);c.toBlob(ok,'image/jpeg',.93)}),
  view:{get yaw(){return yaw},set yaw(v){yaw=v},get pitch(){return pitch},set pitch(v){pitch=v},get dist(){return dist},set dist(v){dist=v},set idle(v){idle=v}}});
setMode(mode);setLevel(level);world.stream(S.x,S.z,true);fly.update(0,S.x,S.z,true);for(let i=0;i<12;i++)tick(.03);applyMode(1);draw();
let prev=performance.now();const loop=t=>{const ms=t-prev;prev=t;chill.frame(min(1,ms/1000));if(chill.asleep)return;if(chill.mode==='photo')camera(clamp(ms/1000,.001,.05));else tick(clamp(ms/1000,.001,.05));quality(ms);environment(ms/1000);draw()};ren.setAnimationLoop(loop);
window.game={chill,setGentle,store,camera,life,ex,dive,region:()=>region,through,fly,sailor,boat,night,key,panel,dress,play(){sea()},pub(){pub()},S,loop,scene,sun,water,sky,bloom,setMode,toggle,tick,draw,world,ren,cam,snd,get lit(){return lit},get ratio(){return ratio},get avg(){return avg},get level(){return level},setLevel,comp,mirror,bed,U,story,visit,set theme(k){theme=k;snd.setStyle(style,theme);ui.sync()},get theme(){return theme},ship,ui,pet,touchAt,set trip(v){trip=tripNow=v;ui.sync()},refit(o){Object.assign(ship,o);boat.refit(hull());pet.set(ship.pet);lampC.set(ship.lamp);ui.sync()},view(y,p,d){yaw=y;pitch=p;dist=d;idle=-999}};
ready=true;document.body.classList.add('ready');const b=$('start');b.disabled=false;
if(document.fullscreenEnabled){$('full').hidden=false;$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}
$('more').onclick=()=>{const o=document.body.classList.toggle('more');$('more').setAttribute('aria-expanded',o);if(o)for(const p of SHEETS)$(p).hidden=true};$('rest').addEventListener('click',()=>{document.body.classList.remove('more');$('more').setAttribute('aria-expanded',false)});
function begin(){playing=true;$('load')?.remove();document.body.classList.add('on');regT=-2;fast=slow=0;settle=1500}
const first=!story.met,b2=$('start2'),enter=()=>{snd.startAudio();vols();$('title').classList.add('gone');b.blur();b2.blur()};
const sea=()=>{enter();story.met=true;begin()},pub=()=>{enter();first?story.begin():(story.met=true,playing=false,story.visit(true))};
b.textContent=first?'Step into Arrow’s':'Set sail';b2.textContent=first?'Straight to the ocean':'Visit the bar';b2.hidden=false;b.onclick=first?pub:sea;b2.onclick=first?sea:pub;
