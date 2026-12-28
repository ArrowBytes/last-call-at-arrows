// The quiet tools: zone out, photos, your own stars, message lanterns, the sleep timer and game controllers.
import * as THREE from 'three';
import {U} from './shaders.js';
import {chips} from './ui.js';
const {sin,min,max,abs,PI,exp}=Math,$=id=>document.getElementById(id),clamp=(v,a,b)=>min(b,max(a,v)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// saturation, warmth, faded blacks, dark corners
export const FILMS={plain:['Natural',[0,0,0,0]],gold:['Golden',[.12,.85,.10,.35]],dream:['Dream',[.10,.25,.75,.10]],vivid:['Vivid',[.45,0,0,.25]],cool:['Moonlit',[-.10,-.9,.12,.45]],noir:['Silver',[-1,0,.10,.55]]};
const cleanSky=a=>(Array.isArray(a)?a:[]).slice(0,12).filter(c=>c&&Array.isArray(c.p)&&c.p.length>1&&c.p.length<=30&&c.p.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))&&Array.isArray(c.l)).map(c=>({n:String(c.n||'').slice(0,28),p:c.p,l:c.l.filter(e=>Array.isArray(e)&&c.p[e[0]]&&c.p[e[1]]).slice(0,60)}));

export function makeChill(g){ // g: scene, cam, cv, S, world, snd, sparks, save, announce, panel, quiet, setMode, mode, store, stars, playing, snap, film, view{yaw,pitch,dist}, cruise(on), run(on), act
  const C={mode:null,zone:false,draw:0,sky:cleanSky(g.save.sky)},V=g.view;let old={},zt=0,lock=null;
  const show=(id,on)=>$(id).hidden=!on,enter=m=>{leave();g.panel(null);C.mode=m;old={yaw:V.yaw,pitch:V.pitch,dist:V.dist};document.body.classList.add('tool');show(m==='photo'?'photoBar':'starBar',true)};
  function leave(){if(!C.mode)return;const m=C.mode;C.mode=null;document.body.classList.remove('tool');show('photoBar',false);show('starBar',false);show('print',false);if(m==='photo')g.film.set(0,0,0,0);if(m==='stars'){now=null;redraw()}V.yaw=0;V.pitch=max(.12,old.pitch);V.dist=old.dist}
  C.leave=leave;

  // ---- zone out: nothing on screen, the boat finds its own way, the camera takes its time, the hours go by
  C.zoneOut=on=>{on??=!C.zone;if(on===C.zone||on&&!g.playing())return;if(on){leave();g.panel(null);old={dist:V.dist,pitch:V.pitch,auto:g.cruise()};g.cruise(true);C.zone=true;zt=0;g.quiet(true);navigator.wakeLock?.request('screen').then(l=>C.zone?lock=l:l.release()).catch(()=>{})}else{C.zone=false;g.cruise(old.auto);V.dist=old.dist;V.pitch=.2;lock?.release().catch(()=>{});lock=null}};
  C.zoneCam=dt=>{const was=zt;zt+=dt;const k=1-exp(-dt*.5);V.yaw+=dt*.05*ss(0,6,zt);if(V.yaw>PI)V.yaw-=2*PI;V.pitch+=(.20+.13*sin(zt*.061)-V.pitch)*k;V.dist+=(19+8*sin(zt*.043+.6)-V.dist)*k*.5;if((was/140|0)!==(zt/140|0)){const m=['dawn','day','dusk','night'];g.setMode(m[(m.indexOf(g.mode())+1)%4])}};

  // ---- photos: the world holds its breath while you look around
  let film='plain';chips('cFilm',Object.entries(FILMS).map(([k,v])=>[k,v[0]]),()=>film,k=>{film=k;g.film.set(...FILMS[k][1])});
  $('photo').onclick=()=>{enter('photo');g.film.set(...FILMS[film][1])};$('photoDone').onclick=leave;
  let shotFile=null,url='';$('snap').onclick=async()=>{const b=await g.snap(c=>{const w=c.width,h=c.height,s=max(15,min(w,h)*.026);c=c.getContext('2d');c.font=`700 ${s}px "Kaisei Decol",Georgia,serif`;c.textAlign='right';c.fillStyle='rgba(255,244,223,.88)';c.shadowColor='rgba(0,10,20,.7)';c.shadowBlur=s*.6;c.fillText('Last Call at Arrow’s',w-s*1.1,h-s*1.1)});if(!b)return g.announce('The picture would not develop. Try once more.',1);
    g.snd.clink();URL.revokeObjectURL(url);url=URL.createObjectURL(b);shotFile=new File([b],'last-call-at-arrows.jpg',{type:'image/jpeg'});$('printImg').src=url;$('printSave').href=url;$('printShare').hidden=!navigator.canShare?.({files:[shotFile]});show('print',true)};
  $('printAgain').onclick=()=>show('print',false);$('printShare').onclick=()=>navigator.share({files:[shotFile]}).catch(()=>{});

  // ---- your own constellations, kept in your own sky
  const ADD={transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide},group=new THREE.Group();g.scene.add(group);
  const VS='attribute vec2 a;attribute float k;varying vec2 q;varying float K;void main(){q=a;K=k;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',vis={value:0};
  function mesh(c){const p=[],a=[],k=[],ix=[],D=c.p.map(v=>new THREE.Vector3(...v).normalize()),up=new THREE.Vector3(0,1,0),quad=(vs,as,t)=>{const o=p.length/3;vs.forEach((v,i)=>{p.push(v.x,v.y,v.z);a.push(...as[i]);k.push(t)});ix.push(o,o+1,o+2,o,o+2,o+3)};
    for(const [i,j] of c.l){const A=D[i].clone().multiplyScalar(60),B=D[j].clone().multiplyScalar(60),d=B.clone().sub(A),n=d.clone().cross(D[i]).normalize().multiplyScalar(.085),e=d.clone().normalize().multiplyScalar(min(1.0,d.length()*.25));A.add(e);B.sub(e);quad([A.clone().sub(n),A.clone().add(n),B.clone().add(n),B.clone().sub(n)],[[-1,0],[1,0],[1,0],[-1,0]],1)}
    D.forEach((d,i)=>{const r=up.clone().cross(d).normalize(),u=d.clone().cross(r),s=1.35+.5*((i*7)%3)/2,at=(x,y)=>d.clone().multiplyScalar(60).addScaledVector(r,x*s).addScaledVector(u,y*s);quad([at(-1,-1),at(1,-1),at(1,1),at(-1,1)],[[-1,-1],[1,-1],[1,1],[-1,1]],2+(i%5)*.1)});
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('a',new THREE.Float32BufferAttribute(a,2));G.setAttribute('k',new THREE.Float32BufferAttribute(k,1));G.setIndex(ix);
    const o=new THREE.Mesh(G,mat);o.frustumCulled=false;o.renderOrder=-7;const all=[o];
    if(c.n){const cv=document.createElement('canvas');cv.width=512;cv.height=80;const x=cv.getContext('2d');x.font='500 44px "Zen Maru Gothic",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(c.n,256,42,500);const m=D.reduce((s,d)=>s.add(d),new THREE.Vector3()).normalize(),r=up.clone().cross(m).normalize(),u=m.clone().cross(r),low=min(...D.map(d=>d.dot(u)))*60-3,P=[[-1,-1],[1,-1],[1,1],[-1,1]],q=new THREE.BufferGeometry(),z=P.map(([X,Y])=>m.clone().multiplyScalar(60).addScaledVector(r,-X*11).addScaledVector(u,low+Y*1.72));q.setAttribute('position',new THREE.Float32BufferAttribute(z.flatMap(v=>[v.x,v.y,v.z]),3));q.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));q.setIndex([0,1,2,0,2,3]);
      const l=new THREE.Mesh(q,new THREE.ShaderMaterial({...ADD,uniforms:{t:{value:new THREE.CanvasTexture(cv)},v:vis},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float v;void main(){gl_FragColor=vec4(vec3(1.,.88,.72)*texture2D(t,u).a*v*.75,1.);}'}));l.frustumCulled=false;l.renderOrder=-7;all.push(l)}
    return all}
  const mat=new THREE.ShaderMaterial({...ADD,uniforms:{v:vis,uTime:U.uTime},vertexShader:VS,fragmentShader:'varying vec2 q;varying float K;uniform float v,uTime;void main(){float a;if(K<1.5)a=(1.-abs(q.x))*.34;else{float r=length(q);a=(exp(-r*r*14.)*2.2+exp(-r*r*3.)*.30)*smoothstep(1.,.7,r)*(.85+.15*sin(uTime*1.3+K*40.));}gl_FragColor=vec4(vec3(1.,.86,.66)*a*v,1.);}'});
  let now=null,last=-1;const steps=[];
  function redraw(){for(const o of[...group.children]){group.remove(o);o.geometry.dispose();if(o.material!==mat){o.material.uniforms.t.value.dispose();o.material.dispose()}}for(const c of now?.p.length?[...C.sky,now]:C.sky)group.add(...mesh(c));list()}
  function list(){$('mySky').replaceChildren(...C.sky.map(c=>{const b=document.createElement('button');b.type='button';b.textContent=(c.n||'Unnamed stars')+'  ×';b.setAttribute('aria-label','Let go of '+(c.n||'unnamed stars'));b.onclick=()=>{C.sky=C.sky.filter(q=>q!==c);redraw();g.store()};return b}));$('mySkyBox').hidden=!C.sky.length}
  $('stars').onclick=()=>{if(C.sky.length>=12)return g.announce('Your sky is full. Let one go first.',1);enter('stars');now={n:'',p:[],l:[]};last=-1;steps.length=0;$('starName').value='';V.yaw=0;V.pitch=-.72;g.announce('Tap the sky to place stars',1)};
  C.star=d=>{if(!now||d.y<.05)return;let k=-1,b=.99930;now.p.forEach((v,i)=>{const q=v[0]*d.x+v[1]*d.y+v[2]*d.z;if(q>b){b=q;k=i}});steps.push([last,now.p.length,now.l.length]);if(k<0){if(now.p.length>=30){steps.pop();return}now.p.push([d.x,d.y,d.z].map(v=>+v.toFixed(4)));k=now.p.length-1}if(last>=0&&last!==k&&!now.l.some(e=>e.includes(last)&&e.includes(k)))now.l.push([last,k]);last=k;g.snd.touch('crystal',clamp(now.p.length/9,.1,1),clamp(d.x,-.6,.6));redraw()};
  $('starUndo').onclick=()=>{const s=steps.pop();if(!s)return;last=s[0];now.p.length=s[1];now.l.length=s[2];redraw()};$('starCancel').onclick=leave;
  const keep=()=>{if(!now||now.p.length<2)return g.announce('Two stars make a constellation',1);now.n=$('starName').value.trim().slice(0,28);C.sky.push(now);leave();g.snd.bloomChord();g.store()};$('starKeep').onclick=keep;$('starName').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')keep()};

  // ---- message lanterns: the words go up with the light and are gone. Nothing is stored or sent
  let fly=null;const v=new THREE.Vector3();$('noteGo').onclick=()=>{const t=$('note').value.trim();if(!t)return $('note').focus();$('note').value='';g.panel(null);$('note').blur();const S=g.S,a=S.h+.32,l=g.world.release(S.x-sin(a)*9,2.6,S.z-Math.cos(a)*9,.75);l.s=2.3;l.vx=l.vz=0;$('words').textContent=t;fly={l,t:0};g.snd.whoosh();g.snd.touch('lantern',.4)};
  function words(dt){if(!fly)return;fly.t+=dt;const l=fly.l,e=$('words');l.x+=g.S.sx*dt;l.z+=g.S.sz*dt;v.set(l.x,l.y-2.6,l.z).project(g.cam);const k=ss(0,1,fly.t)*ss(12,8,fly.t),on=v.z<1&&k>0&&fly.t<12.5;e.hidden=!on;if(on){e.style.opacity=k;e.style.transform=`translate(-50%,0) translate(${clamp((v.x*.5+.5),.2,.8)*innerWidth}px,${clamp(.5-v.y*.5,.06,.8)*innerHeight}px) scale(${1-.35*ss(2,12,fly.t)})`}if(fly.t>8&&!fly.pop){fly.pop=true;g.sparks.burst(l.x,l.y-1,l.z,60,4,[1,.8,.45]);g.snd.touch('crystal',.9)}if(fly.t>12.5)fly=null}

  // ---- sleep timer: picture and sound sink together, then everything rests
  let sleepLen=0,left=0,out=false;const dark=$('night');chips('cSleep',[['0','Off'],['15','15 min'],['30','30 min'],['60','1 hour']],()=>String(sleepLen),m=>C.sleep(+m));
  C.sleep=m=>{sleepLen=m;left=m*60;dark.style.opacity=0;g.snd.fade(1);if(m)g.announce(`Everything goes quiet in ${m===60?'an hour':m+' minutes'}`,1)};
  C.wake=()=>{if(!out)return false;out=false;C.sleep(0);sleepLen=0;document.querySelectorAll('#cSleep button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==='0'));$('nightNote').hidden=true;dark.style.pointerEvents='';g.run(true);return true};dark.onclick=()=>C.wake();
  Object.defineProperty(C,'left',{get:()=>left,set:n=>{left=n}});Object.defineProperty(C,'asleep',{get:()=>out});
  function sleepy(dt){if(!left)return;left=max(0,left-dt);const f=min(240,sleepLen*60*.4),k=clamp(left/f,0,1);if(k<1){dark.style.opacity=(1-k)**1.6;g.snd.fade(k**1.3)}if(!left){out=true;C.zoneOut(false);dark.style.opacity=1;dark.style.pointerEvents='auto';$('nightNote').hidden=false;g.store();g.run(false)}}

  // a sip of water now and then
  let sip=0;C.frame=dt=>{sleepy(dt);if(g.playing()){sip+=dt;if(sip>2700){sip=0;if(!C.mode&&!C.zone)g.announce('A sip of water would be nice',1)}}pad(dt)};
  C.update=dt=>{words(dt);C.draw=C.mode==='stars'?1:0;vis.value=C.mode==='stars'?1:g.stars();group.visible=vis.value>.01&&!g.under()};

  // ---- game controllers. Sticks steer and look; A does the thing in front of you; the arrows walk through menus
  const was=[];let padStick=null;const focusable='button:not([disabled]),input:not([type=color]),select,a[href]',seen=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const menu=()=>{for(const q of['#print','#talk.show #picks','#title:not(.gone)','#photoBar','#starBar','.sheet:not([hidden])','#persona']){const b=[...document.querySelectorAll(q)].find(seen);if(b){const L=[...b.querySelectorAll(focusable)].filter(seen);if(L.length)return L}}return null};
  function pad(dt){const p=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected&&p.buttons.length>=10);if(!p)return;const z=v=>abs(v)<.16?0:(v-Math.sign(v)*.16)/.84,b=i=>!!p.buttons[i]?.pressed,hit=i=>b(i)&&!was[i],[lx,ly,rx,ry]=[0,1,2,3].map(i=>z(p.axes[i]||0)),rt=p.buttons[7]?.value||0,lt=p.buttons[6]?.value||0;
    if(p.buttons.some((_,i)=>hit(i))&&C.wake()){p.buttons.forEach((_,i)=>was[i]=b(i));return}if(C.zone&&p.buttons.some((_,i)=>hit(i)))g.quiet(false);
    const m=menu(),on=g.playing()&&!m;let dx=lx,dy=ly;if(rt>.05)dy=-max(rt,-ly);if(lt>.1)dy=max(lt,ly);
    if(!m&&(dx||dy)){padStick=padStick||{pad:1};const l=max(1,Math.hypot(dx,dy));padStick.dx=dx/l;padStick.dy=dy/l;g.stick(padStick)}else if(padStick){g.stick(null);padStick=null}
    if(rx||ry){V.yaw-=rx*dt*2.4;V.pitch=clamp(V.pitch+ry*dt*1.5,-1.05,1.1);V.idle=0}
    if(m){const i=m.indexOf(document.activeElement),e=m[i],go=(hit(15)||hit(13)?1:0)-(hit(14)||hit(12)?1:0),range=e?.type==='range'&&(hit(14)||hit(15));if(range){e.value=+e.value+(hit(15)?1:-1)*(e.max-e.min)/10;e.dispatchEvent(new Event('input'))}else if(go||i<0&&hit(0))m[(i<0?0:i+go+m.length)%m.length].focus();else if(hit(0))e.click();if(hit(1)||hit(9))C.mode?leave():g.panel(null)}
    else if(on){if(hit(0))g.act.Space();if(hit(1))g.act.KeyE();if(hit(2))g.act.KeyQ();if(hit(3))g.act.KeyV();if(hit(4))g.act.KeyT();if(hit(5))g.act.KeyF();if(hit(8))g.act.KeyH();if(hit(9))g.panel('chill');if(hit(12))g.panel('look');if(hit(13))C.zoneOut()}
    p.buttons.forEach((_,i)=>was[i]=b(i))}
  addEventListener('gamepadconnected',()=>g.announce('Controller found. A for tricks, B for wings.',1));
  $('zone').onclick=()=>C.zoneOut(true);redraw();return C}
