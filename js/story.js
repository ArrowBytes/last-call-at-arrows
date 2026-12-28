// The opening: one last customer, one strange drink, down the stairs, into the boat, out into the world.
// It is written as a script that runs on the game's own clock, so it can be left at any moment.
import * as THREE from 'three';
import {Build,M,tube,col,noise} from './flora.js';
import {worldMaterial} from './shaders.js';
import {makeDen,FLOOR as F,DOCK,MOUTH,CANAL,pathX,pathH} from './bar.js';
import {makeBartender} from './bartender.js';
const {sin,cos,PI,min,max,abs,hypot,exp,atan2,sqrt}=Math,clamp=(v,a,b)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},V=(...a)=>new THREE.Vector3(...a),$=id=>document.getElementById(id);
export const DRINKS=[
  ['Short Circuit','neon','#ff3fc4','tastes like a sign flickering on','Bold. That one hums if you hold it to your ear.'],
  ['Firefly Fizz','glow','#8dff5a','warm, green, slightly alive','Don’t worry, they like being swallowed. I asked.'],
  ['Slow Blue','chill','#58a8ff','for people with nowhere to be','Good. That one takes its time, and so should you.'],
  ['Star Soup','cosmic','#a06bff','served from very far away','Sip it. There’s a whole Tuesday in there.'],
  ['Last Light','sunset','#ff8a3a','the end of a good day','I bottle it myself. Up a ladder, about seven o’clock.'],
  ['Sugar Moon','candy','#ff9ad6','pink, and proud of it','You’ll taste colours by the second sip. Mostly pink.'],
  ['The Low Tide','deep','#18d8c0','quiet, salty, glowing underneath','That’s from the bottom of the bottom shelf.'],
  ['Northern Drip','aurora','#5affa8','cold sky, slow curtains','Hold still while you drink it. It’s shy.']];

export function makeStory(g){ // g: scene, world, boat, sailor, S, U, snd, sparks, ren, cam, lite, calm, key, stick(), aspect(), begin(place), theme(k), save
  const {scene,world,boat,sailor,S,U,snd,cam,key}=g,den=makeDen(scene,world,g.lite),man=makeBartender();scene.add(man.root);man.root.visible=false;
  // his glass and his cloth
  const glass=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.030,0],[.036,.12],[.032,.12],[.026,.008]].map(q=>new THREE.Vector2(...q)),24),new THREE.MeshStandardMaterial({color:0xbfe4ff,emissive:0x3a6a80,emissiveIntensity:.5,roughness:.05,transparent:true,opacity:.42,side:THREE.DoubleSide}));
  const clothB=new Build;clothB.geo(new THREE.SphereGeometry(.05,22,16),M(0,0,0,0,0,0,1.25,.55,1.1),p=>[col(p[0]*40%1>.5?0xf0ead8:0xe2d8c0),[0,0,0]])
  const cloth=new THREE.Mesh(clothB.done(),worldMaterial('plain',{roughness:.95}));man.body.add(glass,cloth);man.props=[glass,cloth];
  const ropeB=new Build;tube(ropeB,Array.from({length:15},(_,i)=>{const t=i/14;return[mix(3.2,2.25,t),mix(1.0,.92,t)-.22*sin(PI*t),mix(300.8,300.4,t)]}),.026,.026,col(0xcfae78),[0,0,0],8);const rope=new THREE.Mesh(ropeB.done(),world.rock);scene.add(rope);rope.visible=false;

  const st={on:false,dry:false,blend:0,mode:null,den,man,met:!!g.save.met,out:false};
  let run=null,hold=null,from=null,visits=Math.random()*3|0,door=false;
  // ---- camera
  const c0={p:V(),l:V(),f:56},c1={p:V(),l:V(),f:56},cn={p:V(),l:V(),f:56};let ct=1,cd=1,ride=false,backoff=0;
  const shot=(p,l,f=56,d=0)=>{ride=false;c0.p.copy(cn.p);c0.l.copy(cn.l);c0.f=cn.f;c1.p.set(...p);c1.l.set(...l);c1.f=f;cd=max(.001,d);ct=d?0:1;if(!d){cn.p.copy(c1.p);cn.l.copy(c1.l);cn.f=f}};
  // ---- the bartender's body
  const pose={arms:[[-.3,1.0,.2],[.3,1.0,.2]],hold:[0,0],palm:[],look:'you',act:'wipe',talk:false,mood:0};let path=null,seg=0,face=0,speed=0,actT=0,gest=0,gestT=0;
  const act=a=>{pose.act=a;actT=0},walkTo=(pts,v=1.75,end=null)=>{path={pts,v,end};seg=0},walked=()=>!path;
  function body(t,dt){actT+=dt;const r=man.root;let w=0;
    if(path){const [x,z]=path.pts[seg],dx=x-r.position.x,dz=z-r.position.z,d=hypot(dx,dz);if(d<.12){if(++seg>=path.pts.length){if(path.end!==null)face=path.end;path=null}}else{w=path.v*min(1,d*2+.4);r.position.x+=dx/d*w*dt;r.position.z+=dz/d*w*dt;face=atan2(dx,dz)}}
    speed+=(w-speed)*min(1,dt*6);let da=((face-r.rotation.y+PI)%(PI*2)+PI*2)%(PI*2)-PI;r.rotation.y+=da*(1-exp(-dt*5));const fy=den.floorAt(r.position.x,r.position.z);r.position.y+=(fy-r.position.y)*(1-exp(-dt*11));
    let yaw=0,pitch=0,lean=0,tilt=0,twist=0,A=[[-.27,.86,.14],[.27,.86,.14]],H=[0,0],P=[];
    const dx=cam.position.x-r.position.x,dz=cam.position.z-r.position.z,to=((atan2(dx,dz)-r.rotation.y+PI)%(PI*2)+PI*2)%(PI*2)-PI;
    if(pose.look==='you'){yaw=clamp(to,-1.1,1.1);pitch=clamp(-atan2(cam.position.y-r.position.y-1.68,hypot(dx,dz)),-.4,.4)}
    const s=pose.act,k=t*4.2;glass.visible=cloth.visible=s==='wipe';
    if(s==='wipe'){A=[[-.10,1.20,.33],[.03+.035*cos(k),1.29+.03*sin(k*.5),.36+.03*sin(k)]];H=[1,1];if(pose.look!=='you'){yaw=-.05;pitch=.42}else if(sin(t*.7)>.86){pitch+=.3}P=[[.6,-.2,.7],[-1,-.3,0]]}
    else if(s==='lean'){A=[[-.40,1.215,.37],[.40,1.215,.37]];H=[1,1];lean=.13;tilt=.05*sin(t*.4)}
    else if(s==='pour'){const u=ss(0,.6,actT)*ss(3.1,2.6,actT);A=[[-.32,1.19,.42],mix3([.45,1.18,.35],[.20,1.42,.46],u)];H=[1,1];pitch=.35;yaw=.05;lean=.06}
    else if(s==='slide'){const u=ss(0,.7,actT);A=[[-.38,1.21,.40],[.06,1.25,mix(.42,.58,u)]];H=[1,1];lean=.05+.12*u}
    else if(s==='shrug'){A=[[-.48,1.28,.30],[.48,1.28,.30]];H=[1,1];P=[[0,1,.3],[0,1,.3]];tilt=.10}
    else if(s==='secret'){A=[[-.38,1.24,.36],[.07,1.50,.20]];H=[1,1];lean=.17;P=[0,[0,0,-1]]}
    else if(s==='point'){A=[[-.27,.90,.16],[.62,1.45,.28]];H=[0,1];P=[0,[0,-1,0]]}
    else if(s==='beckon'){A=[[-.27,.86,.14],[.34,1.30+.05*sin(t*6),.40]];H=[0,1];P=[0,[0,1,-.6]]}
    else if(s==='untie'){A=[[-.08+.05*sin(t*5),.98,.50],[.10+.05*cos(t*5),.95,.50]];H=[1,1];lean=.36;pitch=.35;yaw=0}
    else if(s==='push'){const u=ss(.1,1.0,actT);A=[[-.22,1.12,mix(.30,.62,u)],[.22,1.12,mix(.30,.62,u)]];H=[1,1];lean=.05+.30*u;P=[[0,.3,-1],[0,.3,-1]]}
    else if(s==='wave'){A=[[-.27,.86,.14],[.40+.12*sin(t*5.2),1.78,.16]];H=[0,1];P=[0,[0,.1,1]]}
    if(pose.talk&&(s==='idle'||s==='lean'||s==='wipe')){gestT-=dt;if(gestT<0){gest=Math.random()*4|0;gestT=1.1+Math.random()*1.3}if(s!=='wipe'){if(gest===1){A[1]=[.42,1.34+.04*sin(t*5),.42];P[1]=[0,1,.4]}else if(gest===2){A[0]=[-.40,1.36+.04*sin(t*4.3),.40];P[0]=[0,1,.4]}}}
    man.update(t,dt,{arms:A,hold:H,palm:P,yaw,pitch,lean,tilt,twist,walk:speed,talk:pose.talk,mood:pose.mood});
    const hl=man.hand(0),hr=man.hand(1);glass.position.copy(hl.position).add(V(.02,.0,.055));glass.rotation.set(.35,0,-.35);cloth.position.copy(hr.position).add(V(-.01,.03,.05));cloth.rotation.set(k*.3,k*.2,0)}
  const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));

  // ---- words on the screen
  const line=$('line'),picks=$('picks'),talk=$('talk');let typing=null;
  function say(text,mood=0){talk.classList.add('show');picks.innerHTML='';line.textContent='';pose.mood=mood;pose.talk=true;const o=typing={text,i:0,t:0,after:0,done:false};o.need=.55+text.length*.018;return()=>o.done}
  const hush=()=>{talk.classList.remove('show');picks.innerHTML='';pose.talk=false;typing=null};
  function type(dt){const o=typing;if(!o)return;if(o.i<o.text.length){o.t+=dt;while(o.t>.023&&o.i<o.text.length){const c=o.text[o.i++];o.t-=.023;if(/[.!?,]/.test(c)&&o.i<o.text.length)o.t-=c===','?.14:.26;if(o.i%3===0&&/\w/.test(c))snd.murmur(o.i)}line.textContent=o.text.slice(0,o.i);if(o.i>=o.text.length)pose.talk=false}else if((o.after+=dt)>o.need)o.done=true}
  talk.addEventListener('pointerup',e=>{if(e.target.tagName!=='BUTTON')hurry()});function hurry(){if(!typing)return;if(typing.i<typing.text.length){typing.i=typing.text.length;line.textContent=typing.text;pose.talk=false}else typing.after=99}
  let picked=-1;function ask(list,cls=''){picked=-1;picks.className=cls;picks.innerHTML='';list.forEach((o,i)=>{const b=document.createElement('button');b.type='button';if(Array.isArray(o)){b.style.setProperty('--c',o[2]);b.innerHTML='<i></i><span><b></b><small></small></span>';b.querySelector('b').textContent=o[0];b.querySelector('small').textContent=o[3]}else b.textContent=o;b.onclick=()=>{if(picked<0){picked=i;snd.clink();picks.innerHTML=''}};picks.append(b)});return()=>picked>=0}
  const veil=v=>$('veil').classList.toggle('show',v);

  // ---- the script
  const SEAT=[6.05,F+1.62,326.85],EYES=[6,F+1.38,324.7];
  const place=(who,x,z,a)=>{man.root.position.set(x,den.floorAt(x,z),z);man.root.rotation.y=face=a;path=null};
  function room(){st.dry=true;st.mode='bar';world.hide(true);den.show(true,true,false,false);boat.visible=false;man.root.visible=glass.visible=cloth.visible=true;rope.visible=false;den.door.rotation.y=0;den.drink.level(0);den.drink.g.position.copy(den.drink.home);den.drink.g.rotation.set(0,0,0);den.drink.g.visible=false;den.drink.bottle.visible=den.drink.stream.visible=false;place(man,6,324.68,0);act('wipe');snd.muffle(.27);U.uSwell.value=.12;S.x=pathX(302);S.z=302;S.h=0;S.v=0;S.w=S.sx=S.sz=S.steer=0;g.bar()}
  function* chat(){
    pose.look='glass';shot([10.7,F+1.75,331.1],[4.6,F+1.9,323.5],58);if(g.aspect()<1)shot([9.2,F+1.7,331.2],[5.6,F+1.9,323.5],70);yield .25;veil(false);shot(SEAT,EYES,50,5.2);yield 3.6;pose.look='you';pose.mood=.6;yield 1.3;
    yield say('Hey. You’re the last one in tonight. Good. I like the last one.',.6);
    yield ask(['Rough day.','Just looking around.','How’d I get here?']);act('lean');
    yield say(['They all are, till about now. Leave it by the door. Nobody steals those.','Best way to find things. That’s how I found the bar.','Same as everyone. You took a left somewhere.'][picked],[.1,.7,1][picked]);
    yield say('So. What are you after?',.3);
    yield ask(['Something quiet.','Something strange.','Surprise me.']);act(['idle','secret','shrug'][picked]);
    yield say(['Quiet I’ve got. There’s a whole ocean of it under the stairs.','Good answer. The strange stuff’s downstairs. It’s wet and it goes on forever.','Ha. Careful. The last one who said that came back with a whale.'][picked],[.3,.9,1][picked]);act('lean');
    yield say('One question first. Can you swim?',-.4);
    yield ask(['Like a fish.','Like a brick.','Do I need to?']);act(['idle','shrug','secret'][picked]);
    yield say(['The fish’ll be flattered.','Then stay in the boat. She’s never tipped anyone who was nice to her.','No. I just like seeing people’s faces when I ask.'][picked],[.6,.2,1][picked]);
    yield* drinks('Pick a glass. Careful, they pick back.');yield* down()}
  function* drinks(intro){act('lean');yield say(intro,.5);
    yield ask([...DRINKS,['Just water','none','#d8f2ff','good idea, honestly']],'menu');const d=DRINKS[picked]||['Just water','none','#d8f2ff','','Smart. The ocean’s strange enough on its own.'];g.theme(d[1]);
    // he pours it, slides it over, and you drink
    const D=den.drink,o=D.g;D.color(d[2]);o.visible=D.bottle.visible=true;o.position.set(6.02,F+1.12,325.26);D.bottle.visible=true;hush();act('pour');shot([6.05,F+1.50,326.75],[6.02,F+1.25,325.1],46,1.4);let t=0,said=false;yield .5;snd.pour(1.9);
    yield dt=>{t+=dt;D.level(ss(.15,1.9,t)*.92);D.stream.visible=t>.12&&t<1.9;return t>2.1};D.stream.visible=false;act('slide');D.bottle.visible=false;yield .25;t=0;
    yield dt=>{t+=dt;o.position.z=mix(325.26,325.80,ss(0,.7,t));return t>.8};shot(SEAT,EYES,50,1.6);act('lean');yield say(d[4],.7);hush();
    t=0;snd.clink();const eye=V(),a=V(6.02,F+1.12,325.80);yield dt=>{t+=dt;const u=ss(0,.9,t)*ss(3.0,2.3,t),k=ss(.8,1.5,t);eye.set(0,-.13,-.36).applyMatrix4(cam.matrixWorld);o.position.lerpVectors(a,eye,u);o.rotation.x=u*k*.75;D.level(.92*(1-ss(1.1,2.2,t)));g.wash(d[2],ss(1.2,2.0,t)*ss(3.2,2.2,t));return t>3.1};g.wash(d[2],0);snd.bloomChord();yield .5}
  function* down(){ // round the counter, through the door, down the old stairs
    act('beckon');yield say('Come with me.',.6);hush();const C=9.75;pose.look='ahead';act('idle');walkTo([[C,324.5],[10.9,323.6]],1.9);
    shot([9.7,F+1.62,327.3],[10.6,F+1.3,323.2],56,2.6);yield walked;act('point');snd.whoosh();let t=0;st.tunnel=true;den.show(true,true,true,false);boat.visible=true;sailor.root.visible=false;rope.visible=true;
    yield dt=>{t+=dt;den.door.rotation.y=1.85*ss(.1,1.0,t);return t>.9};act('idle');walkTo([[11,321.5],[11,309.2],[10.4,307.4],[4.6,303.0],[3.92,301.2]],2.35,-PI/2);
    // you follow a few steps behind
    const P=[[9.7,327.3],[10.9,325.2],[11,322],[11,309.4],[10.3,307.4],[6.4,304.9]].map(p=>V(p[0],0,p[1]));const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+P[i].distanceTo(P[i-1]));const at=(s,o)=>{s=clamp(s,0,L.at(-1));let i=1;while(i<P.length-1&&L[i]<s)i++;return o.lerpVectors(P[i-1],P[i],(s-L[i-1])/(L[i]-L[i-1]))};
    let s=0,v=0,y=F+1.62,foot=0,said=0;const p=V(),q=V();c0.p.copy(cn.p);ride=true;st.eye=dt=>{v+=((s>L.at(-1)-1.2?.7:2.35)-v)*min(1,dt*2);s=min(L.at(-1),s+v*dt);foot+=v*dt;if(foot>.72){foot=0;snd.footstep()}at(s,p);const fy=den.floorAt(p.x,p.z);y+=(fy+1.62-y)*(1-exp(-dt*6));cn.p.set(p.x,y+(g.calm?0:abs(sin(foot/.72*PI))*.035),p.z);const m=man.root.position;q.set(m.x,m.y+1.35,m.z);cn.l.lerp(q,1-exp(-dt*3.2));cn.f+=(58-cn.f)*min(1,dt*2)};
    yield .9;yield()=>cam.position.z<321.8;st.dry=false;st.mode='den';den.show(false,true,true,false);snd.muffle(.13);
    say('Mind the third step. It isn’t always there.',.5);yield()=>s>L.at(-1)-1.4;hush();yield()=>s>=L.at(-1)-.05;st.eye=null;yield* board()}
  function* board(){ // into the boat, and off
    const x=S.x;pose.look='you';shot([5.2,DOCK+1.75,305.6],[1.4,1.4,300.6],58,1.6);yield 1.7;
    shot([x+.1,2.55,304.75],[3.7,1.9,301.2],60,2.3);yield 1.9;snd.thud(1.5);g.bump(.12);yield say('She knows the way.',.3);act('untie');pose.look='ahead';hush();yield 1.0;rope.visible=false;snd.tap2?.();sailor.root.visible=true;
    shot(...(g.aspect()<1?[[-2.4,2.85,308.6],[3.0,1.25,300.6]]:[[-2.4,2.75,308.2],[2.3,1.35,300.2]]),58,2.1);yield 1.4;act('idle');pose.look='you';yield say('Have a nice trip.',.9);act('push');pose.look='ahead';hush();yield .75;snd.whoosh();g.rip.drop(x-1.5,302,2.4,.16);
    drive={v:.6,off:0};yield 1.5;act('wave');pose.look='you';yield .6;chase=true;backoff=0;c0.p.copy(cn.p);c0.l.copy(cn.l);c0.f=cn.f;$('hint').classList.add('show');
    yield()=>S.z<258;$('hint').classList.remove('show');man.root.visible=false;den.way.visible=false;yield()=>S.z<150;world.hide(false,true);st.out=true;yield()=>S.z<108;st.mode=null;snd.muffle(1);g.reveal();
    yield()=>S.z<MOUTH+3;snd.bloomChord();g.fireworks();yield()=>S.z<58;leave()}
  let drive=null,chase=false;
  function* again(){pose.look='glass';shot([7.4,F+1.7,329.6],[6,F+1.6,324.4],54);yield .25;veil(false);shot(SEAT,EYES,50,2.4);yield 1.2;pose.look='you';pose.mood=.8;yield .7;
    yield say(['Back already? Your seat’s still warm.','There you are. The duck was asking about you.','You smell like the sea. It suits you.','Took the portal, huh? Everyone does, eventually.'][door?3:visits%3],.8);
    for(;;){const list=['Another drink.','Take me to the boat.'];if(from)list.push('Back where I was.');yield ask(list);const p=picked;if(p===0){yield* drinks('What’s it going to be this time?');yield say('Better. What now?',.6);continue}if(p===1){yield say('Always.',.5);from=null;yield* down();return}yield say('Off you go, then. Mind the tide.',.6);hush();home();return}}
  // ---- coming and going
  function open(visit){st.on=true;st.out=false;st.eye=null;drive=null;chase=false;st.blend=0;visits+=visit?1:0;room();veil(true);$('skip').textContent=from?'Back to the ocean':'Skip to the ocean';document.body.classList.add('story');hush();run=visit?again():chat();hold=null}
  function leave(){st.on=false;st.met=true;st.dry=false;st.mode=null;st.tunnel=false;st.eye=null;run=null;drive=null;hush();veil(false);$('hint').classList.remove('show');document.body.classList.remove('story');world.hide(false);U.uSwell.value=1;snd.muffle(1);man.root.visible=rope.visible=false;boat.visible=sailor.root.visible=true;den.show(false,false,true,true);st.blend=chase?1:0;if(!chase)den.show(false,false,false,true);from=null;g.wash('#000',0);g.begin()}
  function home(){veil(true);const f=from,q=run=(function*(){yield .55;if(f)Object.assign(S,{x:f.x,z:f.z,h:f.h,v:4,sx:0,sz:0,w:0,steer:0});else Object.assign(S,{x:0,z:46,h:0,v:9,sx:0,sz:-9,w:0,steer:0});g.snap();leave()})();hold=null;return q}
  st.begin=()=>{from=null;open(false)};
  st.visit=(back=true,ring=false)=>{door=ring;from=back?{x:S.x,z:S.z,h:S.h}:null;veil(true);snd.portal();setTimeout(()=>open(true),650)};
  st.skip=()=>{if(st.on)chase=false,home()};$('skip').onclick=st.skip;
  st.key=e=>{if(e.code==='Escape')return st.skip();const n=/^Digit(\d)$/.exec(e.code);const b=picks.children;if(n&&b[n[1]-1])b[n[1]-1].click();else if((e.code==='Space'||e.code==='Enter')&&e.target.tagName!=='BUTTON')hurry()};
  st.info=()=>({pick:i=>picks.children[i]?.click(),n:picks.children.length,text:line.textContent,z:S.z,cam:cn});
  // ---- every frame
  st.tick=(t,dt)=>{type(dt);if(run&&dt){for(let n=0;n<4;n++){if(typeof hold==='number'){hold-=dt;if(hold>0)break}else if(typeof hold==='function'&&!hold(n?0:dt))break;if(!run)break;const r=run,s=r.next();if(r!==run){break}if(s.done){run=null;hold=null;break}hold=s.value}}
    if(!st.on)return;if(man.root.visible)body(t,dt);const D=den.drink;if(D.bottle.visible){const h=man.hand(1).getWorldPosition(V()),u=ss(.1,.6,actT)*ss(2.9,2.5,actT);D.bottle.position.copy(h).add(V(.03,mix(-.10,.02,u),.04));D.bottle.rotation.set(0,0,mix(0,1.95,u));const y=F+1.12+.17,top=h.y+.0;D.stream.position.set(6.02,(y-.12+top)/2,325.26);D.stream.scale.y=max(.01,top-y+.12)}
    den.cat.scale.y=1;if(ct<1)ct=min(1,ct+dt/cd);
    if(st.eye)st.eye(dt);else if(!chase&&!ride){const k=ct*ct*(3-2*ct);cn.p.lerpVectors(c0.p,c1.p,k);cn.l.lerpVectors(c0.l,c1.l,k);cn.f=mix(c0.f,c1.f,k)}};
  st.drive=dt=>{if(!drive){S.x=pathX(S.z);S.v=S.w=0;S.steer*=1-min(1,dt*2);return} // the current does the work; you only nudge
    const want=S.z>291?4.2:S.z>MOUTH+60?11:13.5;drive.v+=(want-drive.v)*(1-exp(-dt*.75));let turn=(key.KeyA||key.ArrowLeft?1:0)-(key.KeyD||key.ArrowRight?1:0);const j=g.stick();if(j)turn=-j.dx;drive.off+=(clamp(drive.off-turn*2.4,-1.7,1.7)-drive.off)*min(1,dt*1.3);if(!turn)drive.off*=1-min(1,dt*.35);
    const z0=S.z,x0=S.x;S.z-=drive.v*dt;S.x=pathX(S.z)+drive.off*ss(290,275,S.z);const h=pathH(S.z-2)+turn*.10;S.w=(h-S.h)*2;S.h+=(h-S.h)*(1-exp(-dt*3));S.steer+=(clamp((pathH(S.z-9)-pathH(S.z))*5+turn*.6,-1,1)-S.steer)*(1-exp(-dt*3));S.v=drive.v;S.sx=(S.x-x0)/max(dt,.001);S.sz=(S.z-z0)/max(dt,.001);
    U.uSwell.value=mix(1,.12,ss(70,130,S.z));const t=(CANAL-S.z)/(CANAL-MOUTH);if(st.mode==='den')snd.muffle(.13+.62*ss(.1,.8,t))};
  const p=V(),l=V(),qa=new THREE.Quaternion(),m4=new THREE.Matrix4();
  function chaseCam(dt){backoff=min(1,backoff+dt/2.6);const b=min(8.8,308.2-S.z),z=S.z+b,k=ss(0,1,backoff);p.set(z>MOUTH?pathX(z)+drive0()*.55:S.x+sin(S.h)*b,2.9+.35*sin(S.z*.03),z>MOUTH?z:S.z+cos(S.h)*b);l.set(mix(S.x,pathX(S.z-13),.6),1.75+1.3*ss(230,170,S.z),S.z-11);if(k<1){p.lerpVectors(c0.p,p,k);l.lerpVectors(c0.l,l,k)}cn.p.copy(p);cn.l.copy(l);const w=mix(58,66,ss(100,70,S.z));cn.f+=(w-cn.f)*min(1,dt*2)}
  const drive0=()=>drive?drive.off:0;
  st.camera=(t,dt)=>{if(chase)chaseCam(dt);const c=cam,port=g.aspect()<1;c.position.copy(cn.p);if(!g.calm&&!chase&&!st.eye)c.position.x+=sin(t*.5)*.02,c.position.y+=sin(t*.8)*.012;c.lookAt(cn.l);const f=cn.f+(port?st.dry?10:14:0);if(abs(c.fov-f)>.01){c.fov=f;c.updateProjectionMatrix()}c.updateMatrixWorld()};
  st.after=dt=>{ // hand the camera back gently once outside
    if(st.blend<=0)return;chaseCam(dt);st.blend=max(0,st.blend-dt/4.5);const k=ss(0,1,st.blend);m4.lookAt(cn.p,cn.l,cam.up);qa.setFromRotationMatrix(m4);cam.position.lerp(cn.p,k);cam.quaternion.slerp(qa,k);cam.updateMatrixWorld();if(st.blend<=0||cam.position.z<MOUTH-6){if(den.tun.visible)den.show(false,false,false,true)}};
  const LC=new THREE.Color();
  st.lights=(lamps,sun,t,now)=>{const [a,b,c]=lamps;
    if(st.dry){sun.position.set(5.2,F+3.3,328.2);sun.target.position.set(6.1,F+.6,324.4);U.uSun.value.set(-.1,.7,.6).normalize();a.color.set(0xffa860);a.position.set(5.95,F+2.65,326.2);a.intensity=11;b.color.set(0xff4fb0);b.position.set(6.2,F+2.75,323.5);b.intensity=7*(.97+.03*sin(t*9));c.color.set(0x38e8e0);c.position.set(10.6,F+2.4,325.6);c.intensity=6;return}
    a.color.set(0xff9a45);if(S.z>288&&!chase){a.position.set(3.0,2.7,303.5);a.intensity=20;b.color.set(0xffa050);b.position.set(cam.position.x,cam.position.y+.9,cam.position.z-2.5);b.intensity=9;c.color.set(0xffa050);c.position.set(8.8,3.0,299);c.intensity=18;return}
    boat.localToWorld(a.position.set(0,1.75,-5.5));a.intensity=now.lan*13;const k=(CANAL-S.z)/(CANAL-MOUTH),h=(LC.setHSL(((.42+k*.75+.06*sin(t*.3))%1),.9,.55),LC),pw=ss(.12,.4,k)*ss(1.02,.93,k);b.color.copy(h);b.position.set(pathX(S.z-15),4.6,S.z-15);b.intensity=60*pw;c.color.setHSL((.62+k*.75)%1,.9,.6);c.position.set(pathX(S.z+1),5.0,S.z-2);c.intensity=34*pw};
  st.lampsBack=lamps=>lamps.forEach(l=>l.color.set(0xff9a45));
  return st}
