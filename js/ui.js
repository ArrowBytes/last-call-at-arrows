// The menus: Look, Boat, Sound. One open at a time, big buttons, hardly any words. Also vibe links and the Spotify player.
import {SHAPES,SAILS,BOAT} from './boat.js';
import {PETS} from './pets.js';
import {STYLES,HORNS} from './audio.js';
const $=id=>document.getElementById(id);
export const LOOKS=[['none','Plain','linear-gradient(#7fc4e8,#1c6a8a)'],['neon','Neon','linear-gradient(#ff2fae,#5a18e0,#10c8ff)'],['glow','Glow','linear-gradient(#c8ff5a,#18b06a,#05402a)'],['chill','Chill','linear-gradient(#cfe4ff,#4a9cff,#1a3a9a)'],['cosmic','Cosmic','linear-gradient(#d08aff,#5a28d8,#120a3a)'],['sunset','Sunset','linear-gradient(#ffc04a,#ff5a3a,#8a2a9a)'],['candy','Candy','linear-gradient(#ffb0e0,#ff7ac8,#38e0d0)'],['deep','Deep Ocean','linear-gradient(#20f0d0,#078a96,#02303a)'],['aurora','Aurora','linear-gradient(#20e090,#1a7ab0,#7a4aff)']];
export const WAKES=[['none','Natural',null],['cyan','Glow',[.10,.95,1]],['pink','Pink',[1,.18,.62]],['gold','Gold',[1,.62,.12]],['violet','Violet',[.55,.25,1]],['rainbow','Rainbow',[1,1,1]]];
export const EXTRA={lamp:'#ffa63c',wake:'none',horn:'ferry',pet:'none'};
const hex=v=>/^#[0-9a-f]{6}$/i.test(v),has=(L,v)=>L.some(o=>o[0]===v);
// anything that arrives from a link or from storage is checked against what the game knows
export function cleanBoat(b){const d={...BOAT,...EXTRA},o={...d};if(b&&typeof b==='object'){for(const k of['paint','neon','canopy','sailC','lamp'])if(hex(b[k]))o[k]=b[k];for(const [k,L] of[['shape',SHAPES],['sail',SAILS],['wake',WAKES],['horn',HORNS],['pet',PETS]])if(has(L,b[k]))o[k]=b[k]}return o}
const b64=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un64=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
export const pack=(tag,o)=>location.href.split('#')[0]+'#'+tag+'='+b64(JSON.stringify(o));
export function unpack(tag){try{const m=location.hash.match(new RegExp('[#&]'+tag+'=([\\w-]{1,3000})'));return m?JSON.parse(un64(m[1])):null}catch{return null}}
export const forgetLink=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch{}};
export async function copy(text){try{await navigator.clipboard.writeText(text);return true}catch{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok}}
export function spotify(s){const m=String(s).trim().match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?|spotify:)(playlist|album|track|artist|show|episode)[/:]([A-Za-z0-9]{16,40})/);return m&&`https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`}

export function chips(id,list,get,set){const box=$(id),draw=()=>{for(const b of box.children)b.setAttribute('aria-pressed',b.dataset.v===String(get()))};box.replaceChildren(...list.map(([v,t,c])=>{const b=document.createElement('button');b.type='button';b.dataset.v=v;b.textContent=t;if(typeof c==='string'){b.className='sw';b.style.setProperty('--c',c)}b.onclick=()=>{set(v);draw()};return b}));draw();return draw}
export function makeUI(g){ // g: cfg, theme(), setTheme(k), trip(), setTrip(v), style(), setStyle(k), boat(change), duck(on), horn(), snd, announce, link()
  const draws=[],B=g.cfg;
  draws.push(chips('cTheme',LOOKS,g.theme,g.setTheme),chips('cStyle',STYLES,g.style,g.setStyle));
  for(const [id,k,L] of[['cShape','shape',SHAPES],['cSail','sail',SAILS],['cWake','wake',WAKES.map(w=>w.slice(0,2))],['cPet','pet',PETS],['cHorn','horn',HORNS]])draws.push(chips(id,L,()=>B[k],v=>{B[k]=v;g.boat(k);if(k==='horn')g.horn()}));
  const pick={boPaint:'paint',boNeon:'neon',boCanopy:'canopy',boSail:'sailC',boLamp:'lamp'};let tw;for(const id in pick)$(id).oninput=()=>{clearTimeout(tw);tw=setTimeout(()=>{for(const i in pick)B[pick[i]]=$(i).value;g.boat('paint')},90)};
  const trip=$('vTrip');trip.oninput=()=>g.setTrip(+trip.value);
  const api={sync(){for(const d of draws)d();for(const id in pick)$(id).value=B[pick[id]];trip.value=g.trip();$('sailC').hidden=B.sail==='none'}};
  $('boMix').onclick=()=>{const one=a=>a[Math.random()*a.length|0],h=()=>'#'+[0,8,4].map(n=>{const H=h.a,k=(n+H/30)%12;return Math.round(255*(h.l-h.s*Math.min(h.l,1-h.l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join(''),c=(a,s,l)=>{h.a=((a%360)+360)%360;h.s=s;h.l=l;return h()},a=Math.random()*360;
    Object.assign(B,{shape:one(SHAPES)[0],sail:one(SAILS)[0],pet:one(PETS.slice(1))[0],wake:one(WAKES)[0],horn:one(HORNS)[0],paint:c(a,.55,.38),neon:c(a+150+Math.random()*60,1,.62),canopy:c(a+30,.7,.6),sailC:c(a+200,.9,.7),lamp:c(20+Math.random()*30,1,.62)});g.boat('all');api.sync();g.snd.touch('tree',.5)};
  $('vibe').onclick=async()=>{const ok=await copy(g.link());g.announce(ok?'Link copied. It opens the game looking just like this.':'Could not copy the link here',1)};
  // Spotify's own small player, only ever loaded when you ask for it
  const box=$('spot'),inp=$('spotUrl');function close(){box.replaceChildren();box.hidden=$('spotOff').hidden=true;$('spotAsk').hidden=false;g.duck(false)}
  const open=()=>{const u=spotify(inp.value);if(!u){$('spotNote').textContent='That does not look like a Spotify link. In Spotify: Share, then Copy link.';return}const f=document.createElement('iframe');f.src=u;f.title='Spotify player';f.width='100%';f.height='152';f.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';f.referrerPolicy='no-referrer';box.replaceChildren(f);box.hidden=$('spotOff').hidden=false;$('spotAsk').hidden=true;$('spotNote').textContent='Press play in the player. The game’s music stays quiet; waves and chimes carry on.';g.duck(true)};
  $('spotGo').onclick=open;inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')open()};$('spotOff').onclick=()=>{close();$('spotNote').textContent='Paste a playlist, album or song link. Without a Spotify login you hear short previews.'};
  api.sync();return api}
