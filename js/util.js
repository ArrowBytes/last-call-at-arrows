// Small shared helpers: repeatable random numbers, noise, colours
import * as THREE from 'three';
export const rng=s=>{s=(s|0)||1;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-X),b=f(y-Y),c=f(z-Z),l=(p,q,t)=>p+(q-p)*t;
  const e=k=>l(l(h3(X,Y,Z+k),h3(X+1,Y,Z+k),a),l(h3(X,Y+1,Z+k),h3(X+1,Y+1,Z+k),a),b);return l(e(0),e(1),c)*2-1}
const mix=(a,b,t)=>a+(b-a)*t;
export const col=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},lerpC=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
