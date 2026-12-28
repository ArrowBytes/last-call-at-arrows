// Everything you hear is synthesised here: music, ocean, chimes. No audio files.
let mast,fadeK=1,windG2,flowG,ac,out,music,sea,fx,verb,smp={},wakeG,rainG,cricketG,noiseBuf,timer,muff,muffT=20000;
const vol={music:.7,sea:.6,fx:.7};
export const mood={dark:0};
const hz=m=>440*2**((m-69)/12);

function render(f0,parts,dur,attack=.004,air=0){ // additive "sample" rendered once, then repitched
  const sr=ac.sampleRate,n=dur*sr|0,b=ac.createBuffer(1,n,sr),d=b.getChannelData(0);
  for(const [r,a,dec] of parts){const w=2*Math.PI*f0*r/sr,ph=Math.random()*6;for(let i=0;i<n;i++)d[i]+=a*Math.sin(w*i+ph)*Math.exp(-i/sr/dec)}
  for(let i=0;i<n;i++){const t=i/sr;d[i]=(d[i]+air*(Math.random()*2-1)*Math.exp(-t*70))*Math.min(1,t/attack)*Math.min(1,(dur-t)*3)*.4}
  return b;
}
function noise(sec,brown){const n=sec*ac.sampleRate|0,b=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.4}else d[i]=w*.5}
    const f=ac.sampleRate*.5|0;for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k)}} // soft loop seam
  b.loopEnd=sec-.5;return b}
function loop(buf,type,freq,q,gain,dest){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  s.buffer=buf;s.loop=true;s.loopEnd=buf.duration-.5;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=gain;s.connect(f).connect(g).connect(dest);s.start(0,Math.random()*3);return{f,g}}
function lfo(rate,depth,param){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=rate;g.gain.value=depth;o.connect(g).connect(param);o.start()}

let mb,ms; // the tune's own channel and echo, swapped when the style changes
function play(name,midi,t,g,dest=mb,wet=.5,pan=0){
  const s=ac.createBufferSource(),a=ac.createGain(),w=ac.createGain(),p=ac.createStereoPanner(),[b,root]=smp[name];
  s.buffer=b;s.playbackRate.value=2**((midi-root)/12);a.gain.value=g;w.gain.value=wet;p.pan.value=pan;
  s.connect(a).connect(p);p.connect(dest);p.connect(w).connect(dest===fx?verb.fx:ms);s.start(Math.max(t,ac.currentTime));
}
function pad(notes,t,len,g,cut=1){
  const f=ac.createBiquadFilter(),a=ac.createGain();f.type='lowpass';f.Q.value=.4;
  f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime((mood.dark?620:900)*cut,t+len*.55);f.frequency.linearRampToValueAtTime(260,t+len+3);
  const up=Math.min(3.2,len*.4);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+up);a.gain.setValueAtTime(g,t+len-1);a.gain.linearRampToValueAtTime(0,t+len+3.4);
  f.connect(a);a.connect(mb);a.connect(ms);
  notes.forEach((m,i)=>[-6,5].forEach(c=>{const o=ac.createOscillator(),p=ac.createStereoPanner();o.type=i%2?'triangle':'sawtooth';o.frequency.value=hz(m);o.detune.value=c+Math.random()*3;p.pan.value=c/9*(i%2?-1:1);o.connect(p).connect(f);o.start(t);o.stop(t+len+3.5)}));
}
function bass(m,t,len,g=.16){const o=ac.createOscillator(),a=ac.createGain(),k=Math.min(.8,len*.15);o.type='sine';o.frequency.value=hz(m);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+k);a.gain.linearRampToValueAtTime(0,t+len+Math.min(.6,len*.3));o.connect(a).connect(mb);o.start(t);o.stop(t+len+.7)}
function flute(line,t){ // [midi, start, length] with glides and slow vibrato
  const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain(),v=ac.createOscillator(),vg=ac.createGain(),w=ac.createGain();
  o2.type='triangle';g2.gain.value=.28;v.frequency.value=4.8;vg.gain.value=9;v.connect(vg);vg.connect(o.detune);vg.connect(o2.detune);
  g.gain.setValueAtTime(0,t);let e=t;
  for(const [m,s,l] of line){const a=t+s;for(const x of[o,o2]){x.frequency.setValueAtTime(hz(m)*.985,a);x.frequency.exponentialRampToValueAtTime(hz(m),a+.12)}
    g.gain.setTargetAtTime(.055,a,.14);g.gain.setTargetAtTime(.012,a+l*.8,.2);e=a+l}
  g.gain.setTargetAtTime(0,e,.35);w.gain.value=1.4;o.connect(g);o2.connect(g2).connect(g);g.connect(mb);g.connect(w).connect(ms);
  for(const x of[o,o2,v]){x.start(t);x.stop(e+2.5)}
}
function pluck(m,t,g,cut,pan){const o=ac.createOscillator(),f=ac.createBiquadFilter(),a=ac.createGain(),p=ac.createStereoPanner(),w=ac.createGain();o.type='sawtooth';o.frequency.value=hz(m);f.type='lowpass';f.Q.value=3;f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(180,t+.32);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0004,t+.42);p.pan.value=pan;w.gain.value=.5;o.connect(f).connect(a).connect(p).connect(mb);p.connect(w).connect(ms);o.start(t);o.stop(t+.45)}
function kick(t,g){const o=ac.createOscillator(),a=ac.createGain();o.frequency.setValueAtTime(118,t);o.frequency.exponentialRampToValueAtTime(44,t+.09);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0005,t+.30);o.connect(a).connect(mb);o.start(t);o.stop(t+.32)}
function tick(t,g,f0,dur,type='highpass'){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noiseBuf;f.type=type;f.frequency.value=f0;f.Q.value=.7;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0004,t+dur);s.connect(f).connect(a).connect(mb);s.start(t,Math.random()*4);s.stop(t+dur+.02)}
// D major throughout, so every chime (D pentatonic) is always in tune with the music
const LIGHT=[[38,[57,62,66,73]],[43,[59,62,66,69]],[47,[57,62,66,69]],[45,[57,62,64,69]],[43,[59,62,66,74]],[38,[57,61,66,69]],[40,[59,62,67,71]],[45,[57,62,64,73]]];
const DARK=[[35,[54,62,66,73]],[43,[54,59,62,69]],[40,[55,59,66,71]],[42,[57,61,64,69]],[35,[57,62,66,69]],[38,[57,61,66,69]],[43,[59,62,66,69]],[45,[57,62,64,71]]];
const TUNES=[[[78,0,1.5],[76,1.5,.5],[74,2,2],[69,4.5,2.5]],[[74,.5,1],[76,1.5,1],[78,2.5,1.5],[81,4,3]],[[81,0,2],[78,2,1],[76,3,1],[74,4,3]],[[69,1,1],[71,2,1],[74,3,1],[76,4,3]],[[83,.5,1.5],[81,2,2],[78,4,1],[76,5,2]]];
// ---- styles. Everything stays in D, so chimes, hoops and taps fit all of them
export const STYLES=[['match','Match the look'],['classic','Classic'],['lofi','Lo-fi'],['synth','Synth'],['ambient','Ambient'],['box','Music box']];
const MATCH={none:'classic',neon:'synth',glow:'forest',chill:'lofi',cosmic:'space',sunset:'warm',candy:'box',deep:'deep',aurora:'choir'};
// bar: seconds per chord. lead: who plays the running notes, how often. pad: loudness, brightness
const REC={classic:{bar:8.4,lead:'piano',arp:.68,pad:[.030,1],tune:1,bell:.5,lp:20000},lofi:{bar:6.4,lead:'ep',arp:.34,pad:[.018,.7],tune:.5,bell:.12,lp:3600,drums:'lofi',swing:.30,dust:1},warm:{bar:6.9,lead:'ep',arp:.46,pad:[.028,1.1],tune:1,flute:1,bell:.25,lp:6500,drums:'lofi',swing:.24},synth:{bar:5.0,lead:'pluck',arp:.95,pad:[.026,1.9],tune:.35,bell:.2,lp:20000,drums:'synth',pulse:1},
  ambient:{bar:13.5,lead:'bowl',arp:.12,pad:[.040,.8],tune:.3,flute:1,bell:.7,lp:9000},space:{bar:12,lead:'bell',arp:.26,pad:[.036,1.5],tune:.3,flute:1,bell:1,lp:20000,sweep:1},deep:{bar:13,lead:'kalimba',arp:.22,pad:[.044,.55],tune:.2,flute:1,bell:.4,lp:2600,low:12,sweep:1},forest:{bar:7.6,lead:'kalimba',arp:.62,pad:[.026,.9],tune:.7,flute:1,bell:.5,lp:20000,drums:'forest'},choir:{bar:10.4,lead:'piano',arp:.42,pad:[.040,1.7],tune:.6,flute:1,bell:.8,lp:20000,sweep:1},box:{bar:6.6,lead:'kalimba',arp:.86,pad:[.016,1.2],tune:1,bell:.9,lp:20000,high:12}};
let style='classic',R=REC.classic,nextT=0,bar=0;
function channel(){const old=mb,os=ms,t=ac.currentTime,f=ac.createBiquadFilter();mb=ac.createGain();ms=ac.createGain();f.type='lowpass';f.Q.value=.3;f.frequency.value=R.lp;mb.connect(f).connect(music);ms.connect(verb.music);for(const n of[mb,ms]){n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(1,t+(old?1.2:.05))}
  if(old){for(const n of[old,os]){n.gain.cancelScheduledValues(t);n.gain.setValueAtTime(n.gain.value,t);n.gain.linearRampToValueAtTime(0,t+1.4)}setTimeout(()=>{old.disconnect();os.disconnect()},2200)}}
export function setStyle(want,theme){const k=want==='match'||!REC[want]?MATCH[theme]||'classic':want;if(k===style)return;style=k;R=REC[k];if(ac){channel();nextT=ac.currentTime+.25;compose()}}
export const styleNow=()=>style;
function compose(){
  while(nextT<ac.currentTime+3){
    const t=nextT,BAR=R.bar,set=mood.dark?DARK:LIGHT,[b,ch]=set[bar%8],sec=(bar>>2)%4,beat=BAR/16,L0=R.low||0,H0=R.high||0,sw=i=>i%2?beat*(R.swing||0):0;
    pad(ch.map(n=>n-L0),t,BAR,...R.pad);if(R.pulse)for(let i=0;i<16;i++)bass(b+(i%4===3?12:0),t+i*beat,beat*.55,.11);else bass(b-(L0&&b>38?12:0),t,BAR);
    const up=[...ch,...ch.map(n=>n+12)],pat=[0,2,4,1,5,3,6,4,0,2,5,3,7,5,4,2],N=R.lead==='pluck'?32:16,q=BAR/N;
    for(let i=0;i<N;i++)if(i===0||Math.random()<R.arp*(sec===3?.6:1)){const m=up[pat[(i+bar*3)%16]]+H0-(R.lead==='bowl'?12:0),at=t+i*q+(N===16?sw(i):0)+Math.random()*.02,g=(i%4?.10:.15)*(.75+Math.random()*.4),pan=Math.sin(i*1.7)*.35;
      if(R.lead==='pluck')pluck(m,at,g*.42,700+2600*(.5-.5*Math.cos((bar*N+i)/N*1.05)),pan);else play(R.lead,m,at,g*({ep:1.5,kalimba:1.6,bell:.5,bowl:1.3}[R.lead]||1),mb,R.lead==='bell'?1.3:.55,pan)}
    if(R.lead==='ep')for(const [i,k] of[[0,1],[6,.6],[10,.5]])if(i===0||Math.random()<.7)ch.slice(0,3).forEach((m,j)=>play('ep',m,t+i*beat+j*.018,.13*k,mb,.4,j*.2-.2));
    if(R.drums)for(let i=0;i<16;i++){const at=t+i*beat+sw(i),h=Math.random();if(R.drums==='lofi'){if(i===0||i===8||i===5&&h<.6||i===11&&h<.7)kick(at,.34);if(i%4===2)tick(at,.055,1700,.17,'bandpass');tick(at,(i%2?.010:.017)*(.6+h*.7),7200,.05)}
      else if(R.drums==='synth'){if(i%2===0)kick(at,.30);else tick(at,.022,8000,.06);if(i%8===4)tick(at,.050,1500,.24,'bandpass')}else{if(i%8===0)kick(at,.22);if(i%4===2||h<.16)tick(at,.030,2600,.05,'bandpass');if(i%2)tick(at,.008+h*.008,6200,.07)}}
    if(R.dust)for(let i=0;i<26;i++)tick(t+Math.random()*BAR,.006+Math.random()*.012,3500+Math.random()*3000,.008+Math.random()*.01,'bandpass');
    if(R.sweep&&bar%2===0){const o=ac.createOscillator(),a=ac.createGain(),w=ac.createGain(),m=[62,66,69,74][Math.random()*4|0]-L0;o.frequency.setValueAtTime(hz(m),t+1);o.frequency.exponentialRampToValueAtTime(hz(m+(Math.random()<.5?7:-5)),t+BAR*.8);a.gain.setValueAtTime(0,t+1);a.gain.linearRampToValueAtTime(.030,t+BAR*.45);a.gain.linearRampToValueAtTime(0,t+BAR);w.gain.value=1.5;o.connect(a).connect(mb);a.connect(w).connect(ms);o.start(t+1);o.stop(t+BAR+.1)}
    if(bar>1&&sec!==3&&bar%2===0&&Math.random()<R.tune){const k=BAR/8.4,L=TUNES[Math.random()*TUNES.length|0].map(([m,s,l])=>[m-(L0?12:0),s*k,l*k]);
      if(R.flute&&Math.random()<.7||R===REC.classic&&(sec===1||mood.dark&&sec===2))flute(L,t+.1);else for(const [m,s] of L)play(R.lead==='pluck'||R.lead==='bowl'?'bell':R.lead,m+(H0?0:0),t+s+Math.random()*.02,R.lead==='bell'||R.lead==='pluck'?.07:.2,mb,.8,.1)}
    if(Math.random()<R.bell)play('bell',[86,88,90,93][Math.random()*4|0],t+Math.random()*BAR*.7,.035,mb,1.4,Math.random()*1.4-.7);
    nextT+=BAR;bar++;
  }
}
function critters(){ // plops against the hull, and faint birds by day
  if(!ac||ac.state!=='running')return;
  const t=ac.currentTime;
  const o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner(),f=260+Math.random()*380;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(1.5+Math.random()),t+.08);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.03+Math.random()*.035,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+.14);p.pan.value=Math.random()*1.4-.7;
  o.connect(g).connect(p).connect(sea);p.connect(verb.fx);o.start(t);o.stop(t+.2);
  if(!mood.dark&&Math.random()<.07){const n=2+Math.random()*4|0,b=2100+Math.random()*1300,pan=Math.random()*1.6-.8;
    for(let i=0;i<n;i++){const s=t+i*.17,q=ac.createOscillator(),h=ac.createGain(),l=ac.createStereoPanner();l.pan.value=pan;q.frequency.setValueAtTime(b*(1+Math.random()*.2),s);q.frequency.exponentialRampToValueAtTime(b*(.8+Math.random()*.5),s+.11);
      h.gain.setValueAtTime(0,s);h.gain.linearRampToValueAtTime(.007,s+.02);h.gain.linearRampToValueAtTime(0,s+.12);q.connect(h).connect(l);l.connect(sea);l.connect(verb.fx);q.start(s);q.stop(s+.14)}}
}
export function startAudio(){
  if(ac){ac.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ac=new AC();ac.resume();
  out=ac.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=3;mast=ac.createGain();mast.gain.value=fadeK;out.connect(mast).connect(ac.destination);
  const master=ac.createGain();master.gain.value=0;master.gain.linearRampToValueAtTime(1,ac.currentTime+4);master.connect(out);
  music=ac.createGain();sea=ac.createGain();fx=ac.createGain();muff=ac.createBiquadFilter();muff.type='lowpass';muff.frequency.value=muffT;muff.Q.value=.3;music.connect(muff).connect(master);for(const b of[sea,fx])b.connect(master);
  const ir=ac.createBuffer(2,ac.sampleRate*4.5|0,ac.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const k=i/d.length;l+=((Math.random()*2-1)-l)*(.75-.62*k);d[i]=l*(1-k)**2.6}}
  verb={};for(const k of['music','fx']){const c=ac.createConvolver(),g=ac.createGain();c.buffer=ir;g.gain.value=k==='music'?.5:.6;c.connect(g).connect(k==='music'?music:fx);verb[k]=c}
  smp.piano=[render(261.63,[1,2,3,4,5,6,7].flatMap(n=>[[n*1.0006,.5/n**1.9,2.6/n**.8],[n*.9994,.4/n**1.9,2.1/n**.8]]),5,.006,.05),60];
  smp.kalimba=[render(587.33,[[1,.8,.95],[2.01,.12,.5],[5.42,.14,.09],[8.9,.05,.04]],3,.002,.08),74];
  smp.ep=[render(293.66,[[1,.62,1.5],[1.004,.3,1.2],[2,.14,.5],[3.01,.05,.3],[14.02,.05,.06]],3.5,.004,.02),62];
  smp.bell=[render(1174.7,[[1,.5,2.2],[2.003,.3,1.4],[2.99,.14,.8],[4.21,.1,.5],[5.43,.06,.3]],5,.003),86];
  smp.bowl=[render(146.83,[[1,.5,4],[1.004,.45,4],[2.71,.3,2.8],[2.72,.25,2.6],[5.15,.1,1.4]],10,.05),50];
  const br=noise(9,true),wh=noise(7,false);noiseBuf=wh;
  const swell=loop(br,'lowpass',430,.3,.42,sea);lfo(.085,.2,swell.g.gain);lfo(.06,150,swell.f.frequency);
  const hiss=loop(wh,'bandpass',1500,.4,.022,sea);lfo(.11,.018,hiss.g.gain);
  const wind=loop(wh,'bandpass',360,2.2,.03,sea);lfo(.045,.022,wind.g.gain);lfo(.03,140,wind.f.frequency);
  wakeG=loop(wh,'bandpass',760,.6,0,sea).g.gain;rainG=loop(wh,'highpass',2100,.2,0,sea).g.gain;
  windG2=loop(wh,'bandpass',520,.8,0,fx).g.gain;flowG=loop(br,'bandpass',900,.4,0,fx).g.gain;
  cricketG=ac.createGain();cricketG.gain.value=0;cricketG.connect(sea);
  for(const [f,r,p] of[[4300,.55,-.6],[3850,.4,.7]]){const o=ac.createOscillator(),a=ac.createGain(),b=ac.createGain(),q=ac.createStereoPanner();o.frequency.value=f;a.gain.value=0;b.gain.value=0;q.pan.value=p;lfo(19,.5,a.gain);lfo(r,.5,b.gain);o.connect(a).connect(b).connect(q).connect(cricketG);o.start()}
  for(const k in vol)setVol(k,vol[k]);
  channel();nextT=ac.currentTime+.6;compose();timer=setInterval(compose,900);
  (function plop(){critters();setTimeout(plop,350+Math.random()*1500)})();
}
export function setVol(k,v){vol[k]=v;if(ac)({music,sea,fx})[k].gain.setTargetAtTime(v*v*1.5,ac.currentTime,.08)}
export function ambience(speed,dark,rain){if(!ac)return;const t=ac.currentTime;mood.dark=dark>.5?1:0;wakeG.setTargetAtTime(Math.min(.13,speed*.0060),t,.4);rainG.setTargetAtTime(rain*.13,t,1.2);cricketG.gain.setTargetAtTime(dark*.012,t,2)}
const PENTA=[62,64,66,69,71,74,76,78,81,83,86];let step=3,last=0;
export function chime(pan=0){ // successive lanterns climb the scale
  if(!ac)return;const t=ac.currentTime;step=t-last>9?3+Math.random()*2|0:(step+1+(Math.random()<.25?1:0));if(step>10)step=4;last=t;
  const m=PENTA[step];play('kalimba',m,t,.62,fx,.7,pan);play('bell',m+12,t+.07,.16,fx,1.1,pan*.6);play('kalimba',m-12,t+.16,.2,fx,.9,-pan);
}
export function bloomChord(){if(!ac)return;const t=ac.currentTime;play('bowl',50,t,.6,fx,.8);[62,66,69,74,78,81,86].forEach((m,i)=>play('bell',m+(m<74?12:0),t+.15+i*.13,.17,fx,1.2,i/4-.8))}
export function whoosh(){if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(260,t);f.frequency.exponentialRampToValueAtTime(1100,t+1.1);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.2);g.gain.linearRampToValueAtTime(0,t+1.4);s.connect(f).connect(g).connect(fx);s.start(t);s.stop(t+1.5);[69,74,78].forEach((m,i)=>play('kalimba',m,t+.1+i*.15,.24,fx,1))}
export function thud(v){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(58,t+.16);g.gain.setValueAtTime(Math.min(.35,v*.06),t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(fx);o.start(t);o.stop(t+.32)}
export const audioInfo=()=>ac&&{state:ac.state,t:ac.currentTime,bar};
export function tap(){const a=ac.createAnalyser();out.connect(a);return a}

// ---- the bar: music through a wall, a bartender's murmur, pouring, portals
export function muffle(open){muffT=300*(20000/300)**open;if(ac)muff.frequency.setTargetAtTime(muffT,ac.currentTime,.5)} // 0 behind a wall, 1 wide open
export function murmur(n){if(!ac)return;const t=ac.currentTime+.01,o=ac.createOscillator(),f=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain(),b=[98,110,123.5,92.5][n%4]*(.96+Math.random()*.1);
  o.type='sawtooth';o.frequency.setValueAtTime(b*1.08,t);o.frequency.linearRampToValueAtTime(b*.94,t+.1);f.type='bandpass';f.frequency.value=[520,680,420,600,760][Math.random()*5|0];f.Q.value=3;f2.type='lowpass';f2.frequency.value=1500;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(f).connect(f2).connect(g).connect(fx);o.start(t);o.stop(t+.15)}
export function pour(sec=2.2){if(!ac)return;const t=ac.currentTime;for(let i=0;i<sec*22;i++){const s=t+i/22+Math.random()*.03,o=ac.createOscillator(),g=ac.createGain(),f=300+i*17+Math.random()*260;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(f*1.7,s+.05);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.028,s+.008);g.gain.exponentialRampToValueAtTime(.0005,s+.07);o.connect(g).connect(fx);o.start(s);o.stop(s+.08)}[74,78,81,86].forEach((m,i)=>play('bell',m,t+sec+i*.12,.12,fx,1))}
export function clink(){if(!ac)return;const t=ac.currentTime;play('bell',93,t,.10,fx,.6);play('bell',98,t+.03,.06,fx,.6)}
export function footstep(){if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type='lowpass';f.frequency.value=330+Math.random()*160;g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);s.connect(f).connect(g).connect(fx);s.start(t,Math.random()*3);s.stop(t+.15)}
export function portal(){if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;f.type='bandpass';f.Q.value=2;f.frequency.setValueAtTime(200,t);f.frequency.exponentialRampToValueAtTime(2600,t+1.2);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.7);g.gain.linearRampToValueAtTime(0,t+1.6);s.connect(f).connect(g).connect(fx);s.start(t);s.stop(t+1.7);[62,69,74,78,81,86,90].forEach((m,i)=>play('kalimba',m,t+i*.09,.3,fx,1.2,Math.sin(i)*.6))}

// ---- flying. Everything pitched is in D, so it always lands inside the music
const at=()=>ac.currentTime;
function puff(t,f0,f1,dur,g,{q=.9,type='bandpass',pan=0,peak=.25,wet=0}={}){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain(),p=ac.createStereoPanner();s.buffer=noiseBuf;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+dur*peak);a.gain.exponentialRampToValueAtTime(.0004,t+dur);p.pan.value=pan;s.connect(f).connect(a).connect(p).connect(fx);if(wet){const w=ac.createGain();w.gain.value=wet;p.connect(w).connect(verb.fx)}s.start(t,Math.random()*3);s.stop(t+dur+.05)}
function tone(type,f0,f1,t,dur,g,wet=.3,lp=0){const o=ac.createOscillator(),a=ac.createGain(),w=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*.8);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+Math.min(.03,dur*.2));a.gain.exponentialRampToValueAtTime(.0004,t+dur);let n=o;if(lp){n=ac.createBiquadFilter();n.type='lowpass';n.frequency.setValueAtTime(lp*.3,t);n.frequency.exponentialRampToValueAtTime(lp,t+dur*.5);o.connect(n)}n.connect(a);a.connect(fx);w.gain.value=wet;a.connect(w).connect(verb.fx);o.start(t);o.stop(t+dur+.05)}
export function hoop(i,last){if(!ac)return;const t=at(),m=[62,66,69,74,78,81,86,90][Math.min(7,i)],p=i%2?.35:-.35;puff(t,500,2600,.42,.20,{pan:p,wet:.5});tone('sine',hz(m-12)*.5,hz(m-12),t,.5,.20,.2);play('kalimba',m,t+.02,.75,fx,.8,p);play('kalimba',m+7,t+.09,.42,fx,1,-p);play('bell',m+12,t+.13,.26,fx,1.4,p*.6);if(last)play('bowl',50,t+.05,.5,fx,1)}
export function boost(){if(!ac)return;const t=at();tone('sawtooth',hz(38),hz(62),t,.9,.13,.5,2600);tone('sine',hz(38),hz(50),t,.7,.3,.1);puff(t,300,3800,1.0,.26,{peak:.35,wet:.6});[74,78,81,86].forEach((m,i)=>play('bell',m,t+.08+i*.055,.17,fx,1.2,i/3-.5))}
export function ramp(){if(!ac)return;const t=at();puff(t,180,900,.9,.24,{peak:.6});tone('sine',hz(38),hz(57),t,.95,.16,.3)}
export function launch(k){if(!ac)return;const t=at();puff(t,260,1900,.7+k*.6,.20+k*.12,{peak:.2,wet:.7});tone('sine',hz(50),hz(74),t,.5+k*.4,.13,.8);[62,69,74].concat(k>.6?[78,81]:[]).forEach((m,i)=>play('kalimba',m,t+i*.07,.30,fx,1.2,i*.3-.4))}
export function splash(k){if(!ac)return;const t=at();tone('sine',120,34,t,.35+k*.5,.25+k*.38,.1);puff(t,1500,240,.5+k*.9,.22+k*.34,{type:'lowpass',q:.3,peak:.04,wet:.3});puff(t+.05,4200,1500,.35+k*.9,.05+k*.09,{q:.5,peak:.2,wet:.5});const n=5+k*20|0;for(let i=0;i<n;i++){const s=t+.18+Math.random()*(.5+k*1.2),f=[587,740,880,1175,1480][Math.random()*5|0]*(Math.random()<.3?2:1);const o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner();o.frequency.setValueAtTime(f*.7,s);o.frequency.exponentialRampToValueAtTime(f,s+.05);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.035,s+.006);g.gain.exponentialRampToValueAtTime(.0004,s+.1);p.pan.value=Math.random()*1.6-.8;o.connect(g).connect(p).connect(fx);p.connect(verb.fx);o.start(s);o.stop(s+.12)}}
export function flip(ax,dir){if(!ac)return;const t=at(),up=[69,71,74,76,78,81],l=dir<0?up:[...up].reverse();puff(t,400,1700,.55,.16,{pan:ax===2?-dir*.5:0,peak:.5,wet:.4});l.forEach((m,i)=>play('kalimba',m+(ax===1?5:0)-(ax===1&&(m+5)%12===1?0:0)-(ax===1?5:0),t+i*.05,.26,fx,.8,ax===2?dir*(i/5-.5):0))}
export function done(){if(!ac)return;const t=at();play('bell',86,t,.2,fx,1.3);play('bell',90,t+.06,.14,fx,1.3)}
export function wings(on){if(!ac)return;const t=at();for(let i=0;i<3;i++)puff(t+i*.11,on?240:700,on?700:240,.16,.22-i*.05,{type:'lowpass',q:.5});if(on)[50,57,62,66,69].forEach((m,i)=>play(i<2?'bowl':'bell',m+(i<2?0:12),t+i*.08,i<2?.35:.13,fx,1.4,i*.3-.6));else play('kalimba',62,t+.1,.3,fx,.8)}
export function swirl(){if(!ac)return;const t=at();puff(t,900,160,3.6,.30,{q:1.6,peak:.8});tone('sine',hz(62),hz(38),t,3.4,.10,.6);for(let i=0;i<22;i++){const u=i/22;play('kalimba',[86,83,81,78,76,74,71,69,66,64,62][i%11]-(i>10?12:0),t+3.6*(1-(1-u)**1.5),.18+u*.15,fx,.9,Math.sin(i*1.3)*.8)}}
export function spout(){if(!ac)return;const t=at();tone('sine',46,150,t,.9,.5,.2);puff(t,300,5200,1.7,.34,{peak:.15,wet:.7});[50,62,69,74,78,81,86].forEach((m,i)=>play('bell',m+(m<74?12:0),t+i*.06,.18,fx,1.4,i/3-1))}
let w0=0,fl0=0;export function wind(k){if(!ac||Math.abs(k-w0)<.01)return;w0=k;windG2.setTargetAtTime(k*.12,at(),.25)}
export function flow(k){if(!ac||Math.abs(k-fl0)<.01)return;fl0=k;flowG.setTargetAtTime(k*.30,at(),.3)}


// ---- touch anything: every kind of thing has its own voice, and height on screen picks the note
export function touch(kind,k=.5,pan=0){if(!ac)return;const t=at(),i=Math.max(0,Math.min(10,Math.round(k*10))),m=PENTA[i],n=j=>PENTA[Math.min(10,i+j)],J=()=>[0,1,2,3,4];
  ({stone(){play('bowl',m-24,t,.62,fx,.9,pan);play('kalimba',m-12,t+.02,.34,fx,.8,pan)},tree(){J().forEach(j=>play('kalimba',n(j)+(j>3?12:0),t+j*.075,.34-j*.03,fx,.9,pan+(j-2)*.12))},
    mushroom(){tone('sine',hz(m-24),hz(m-12),t,.34,.30,.4);tone('sine',hz(m-12),hz(m-24),t+.17,.3,.14,.4);play('kalimba',m,t+.03,.36,fx,.7,pan)},crystal(){J().forEach(j=>play('bell',n(j)+12,t+j*.05,.20,fx,1.5,pan+(j-2)*.2))},
    water(){tone('sine',hz(m-12)*.7,hz(m-12),t,.16,.20,.7);play('kalimba',m-12,t+.02,.55,fx,1,pan);play('kalimba',m,t+.20,.14,fx,1.2,-pan)},jelly(){tone('sine',hz(m-12),hz(m-5),t,1.3,.13,1.2);tone('triangle',hz(m),hz(m-12),t+.1,1.2,.05,1.4);play('bell',m+12,t+.1,.12,fx,1.4,pan)},
    manta(){whale(m-24,.6)},lantern(){chime(pan)},sky(){play('bell',m+12,t,.22,fx,1.6,pan);play('bell',n(2)+12,t+.13,.10,fx,1.6,-pan)},metal(){play('bowl',m-12,t,.6,fx,1.3,pan);play('bell',m,t,.3,fx,1.4,pan)},
    bird(){for(let j=0;j<4;j++)tone('sine',hz(n(j%3)+12),hz(n((j+1)%3)+14),t+j*.13,.12,.09,1)}})[kind]?.()}
export function whale(m=38,g=.7){if(!ac)return;const t=at();tone('sine',hz(m),hz(m+7),t,2.4,.26*g,1.4);tone('triangle',hz(m+12),hz(m+7),t+1.1,2.8,.10*g,1.8,1800);tone('sine',hz(m+19),hz(m+12),t+2.4,2.2,.06*g,2)}
export const HORNS=[['ferry','Ferry'],['conch','Shell'],['bells','Bells'],['duck','Quack'],['dragon','Dragon']];
export function horn(k){if(!ac)return;const t=at();({ferry(){for(const [m,g] of[[38,.20],[45,.15],[50,.09]])tone('sawtooth',hz(m)*.985,hz(m),t,1.5,g,.9,900)},conch(){tone('triangle',hz(55),hz(62),t,1.7,.26,1.3,1400);tone('sine',hz(67),hz(69),t+.2,1.4,.05,1.4)},bells(){[86,81,78,74].forEach((m,i)=>play('bell',m,t+i*.16,.4,fx,1.3,i*.3-.4));play('bowl',50,t,.5,fx,1)},
  duck(){for(let i=0;i<2;i++){tone('sawtooth',430,300,t+i*.19,.15,.16,.25,1900);tone('square',215,150,t+i*.19,.15,.05,.2,1500)}},dragon(){tone('sawtooth',hz(26),hz(38),t,1.6,.22,.8,700);puff(t,220,900,1.7,.30,{q:.6,peak:.4,wet:.6});[62,66,69].forEach((m,i)=>play('bell',m+12,t+1+i*.08,.12,fx,1.4))}})[k]?.()}

// ---- the locals: a small frog band, and a phone that rings at sea
export function frogs(i,v){if(!ac||v<.02)return;const t=at()+.02,g=v*v,B=[38,0,45,0,43,0,45,47],M=[74,0,78,81,0,78,76,0,74,71,0,74,76,0,78,0];if(i%2===0&&B[i/2])tone('triangle',hz(B[i/2])*1.02,hz(B[i/2]),t,.34,.30*g,.1,700);if(M[i])play('kalimba',M[i],t,.34*g,fx,.3,.2);if(i%4===2)[62,66,69].forEach((m,j)=>play('kalimba',m,t+j*.012,.20*g,fx,.2,-.3));
  puff(t,i%4===2?2400:6500,i%4===2?1500:5200,i%4===2?.13:.05,(i%4===2?.10:.035)*g,{q:.6,peak:.05});if(i===0||i===6||i===11)for(let j=0;j<4;j++)tone('sawtooth',hz(i===6?57:50),hz(i===6?59:52),t+j*.045,.05,.10*g,.1,900)}
export function ringtone(v){if(!ac||v<.02)return;const t=at();tone('sine',1175,1180,t,.10,.12*v*v,.5);tone('sine',1480,1485,t+.085,.08,.10*v*v,.5)}

// the sleep timer turns the whole room down, then lets the sound engine rest
export function fade(k){fadeK=k;if(ac)mast.gain.setTargetAtTime(k,ac.currentTime,.3)}
export function rest(on){if(ac)on?ac.suspend():ac.resume()}
