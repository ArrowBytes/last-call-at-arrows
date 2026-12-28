// The night sky: real bright stars at their real positions, 42 constellations with lines and names, shooting stars.
import * as THREE from 'three';
import {US,U} from './shaders.js';
const {sin,cos,PI,floor,min,max,random}=Math,D=PI/180;
// name | stars: right ascension (hours), declination (degrees), magnitude, warmth (-1 blue .. 1 orange) | lines
const SKY=`Orion|5.92,7.41,.5,1;5.42,6.35,1.6,-1;5.53,-.3,2.2,-1;5.6,-1.2,1.7,-1;5.68,-1.94,1.8,-1;5.8,-9.67,2.1,-1;5.24,-8.2,.1,-1;5.59,9.93,3.4;5.59,-5.4,2.8,-1;4.83,6.96,3.2;4.85,2.44,3.7;4.84,8.9,4.3|7-0,7-1,0-1,0-4,1-2,2-3,3-4,4-5,2-6,5-6,1-9,9-10,9-11
Ursa Major|11.06,61.75,1.8,.6;11.03,56.38,2.4;11.9,53.69,2.4;12.26,57.03,3.3;12.9,55.96,1.8;13.4,54.93,2.2;13.79,49.31,1.9,-1;9.53,51.68,3.2;8.99,48.04,3.1;8.5,60.72,3.4;11.16,44.5,3.0,.6;10.37,41.5,3.1,.8;11.77,47.78,3.7|0-1,1-2,2-3,3-0,3-4,4-5,5-6,0-9,1-7,7-8,2-12,12-10,10-11
Ursa Minor|2.53,89.26,2;17.54,86.59,4.3;16.77,82.04,4.2;15.73,77.79,4.3;14.85,74.16,2.1,.8;15.35,71.83,3;16.29,75.76,4.9|0-1,1-2,2-3,3-4,4-5,5-6,6-3
Cassiopeia|.15,59.15,2.3;.68,56.54,2.2,.6;.95,60.72,2.5,-1;1.43,60.24,2.7;1.91,63.67,3.4|0-1,1-2,2-3,3-4
Cygnus|20.69,45.28,1.25;20.37,40.26,2.2;20.77,33.97,2.5,.5;19.75,45.13,2.9;19.51,27.96,3.1,.8;19.94,35.08,3.9;21.22,30.23,3.2;19.28,53.37,3.8|0-1,1-5,5-4,1-2,1-3,2-6,3-7
Lyra|18.62,38.78,0,-.6;18.83,33.36,3.5;18.98,32.69,3.2;18.91,36.9,4.3,1;18.75,37.61,4.3|0-4,4-1,1-2,2-3,3-4
Aquila|19.85,8.87,.8;19.77,10.61,2.7,.8;19.92,6.41,3.7;19.42,3.11,3.4;19.09,13.86,3;19.1,-4.88,3.4;20.19,-.82,3.2|1-0,0-2,1-4,0-3,3-5,3-6,4-3
Scorpius|16.49,-26.43,1,1;16.09,-19.81,2.6,-1;16.01,-22.62,2.3,-1;15.98,-26.11,2.9,-1;16.6,-28.22,2.8,-1;16.84,-34.29,2.3,.6;16.86,-38.05,3,-1;16.91,-42.36,3.6;17.2,-43.24,3.3;17.62,-43,1.9;17.79,-40.13,3;17.71,-39.03,2.4,-1;17.56,-37.1,1.6,-1|1-2,2-3,2-0,0-4,4-5,5-6,6-7,7-8,8-9,9-10,10-11,11-12
Sagittarius|18.4,-34.38,1.8;18.35,-29.83,2.7,.6;18.47,-25.42,2.8,.5;18.92,-26.3,2,-1;18.76,-26.99,3.2;19.12,-27.67,3.3;19.04,-29.88,2.6;18.1,-30.42,3;18.29,-36.76,3.1,1|0-1,1-2,2-4,4-3,3-5,5-6,6-4,6-0,1-4,1-7,7-0,0-8
Taurus|4.6,16.51,.9,1;5.44,28.61,1.7,-1;5.63,21.14,3,-1;4.33,15.63,3.6;4.38,17.54,3.8;4.48,19.18,3.5;4.01,12.49,3.5;3.79,24.11,2.9,-1;3.76,24.11,3.7,-1;3.82,24.05,3.6,-1;3.75,24.37,4.3,-1;3.77,24.37,3.9,-1;3.77,23.95,4.2,-1|0-3,3-4,4-5,5-1,0-2,3-6
Gemini|7.76,28.03,1.1,.7;7.58,31.89,1.6;6.63,16.4,1.9;7.34,21.98,3.5;6.73,25.13,3;6.38,22.51,2.9,.8;7.07,20.57,4;7.19,30.25,4.4;6.25,22.51,3.3,.8;6.75,12.9,3.4;7.74,24.4,3.6|1-7,7-4,4-5,5-8,1-0,0-10,10-3,3-6,6-2,3-9
Leo|10.14,11.97,1.4,-1;10.12,16.76,3.5;10.33,19.84,2.1,.7;10.28,23.42,3.4;9.88,26.01,3.9,.6;9.76,23.77,3;11.24,20.52,2.6;11.82,14.57,2.1;11.24,15.43,3.3|0-1,1-2,2-3,3-4,4-5,2-6,6-7,7-8,8-0,8-6
Canis Major|6.75,-16.72,-1.46,-.5;6.38,-17.96,2,-1;7.14,-26.39,1.8;6.98,-28.97,1.5,-1;7.4,-29.3,2.4,-1;7.05,-23.83,3,-1;7.06,-15.63,4.1;6.34,-30.06,3|0-1,0-5,5-2,2-4,2-3,0-6,3-7
Canis Minor|7.66,5.22,.4;7.45,8.29,2.9|0-1
Auriga|5.28,46,.1,.3;5.99,44.95,1.9;5.99,37.21,2.6;5.44,28.61,1.7,-1;4.95,33.17,2.7,.8;5.03,43.82,3|0-1,1-2,2-3,3-4,4-5,5-0
Perseus|3.41,49.86,1.8;3.14,40.96,2.1,-1;3.08,53.51,2.9;3.72,47.79,3;3.96,40.01,2.9;3.9,31.88,2.9;3.08,38.84,3.4,1;2.84,55.9,3.8,.8;3.98,35.79,4|7-2,2-0,0-3,3-4,4-8,8-5,0-1,1-6
Andromeda|.14,29.09,2.1,-1;.66,30.86,3.3,.7;1.16,35.62,2.1,1;2.07,42.33,2.1,.7;.95,38.5,3.9;.83,41.08,4.5|0-1,1-2,2-3,2-4,4-5
Pegasus|23.08,15.21,2.5,-1;23.06,28.08,2.4,1;.22,15.18,2.8,-1;.14,29.09,2.1,-1;21.74,9.88,2.4,.8;22.69,10.83,3.4;22.17,6.2,3.5;22.72,30.22,2.9|0-1,1-3,3-2,2-0,0-5,5-6,6-4,1-7
Boötes|14.26,19.18,-.05,.8;14.75,27.07,2.4,.6;15.26,33.31,3.5;15.03,40.39,3.5;14.53,38.31,3;14.53,30.37,3.6,.7;13.91,18.4,2.7|0-1,1-2,2-3,3-4,4-5,5-0,0-6
Corona Borealis|15.55,31.36,4.1;15.46,29.11,3.7;15.58,26.71,2.2;15.71,26.3,3.8;15.83,26.07,4.6;15.96,26.88,4.1;16.02,29.85,5|0-1,1-2,2-3,3-4,4-5,5-6
Hercules|16.69,31.6,2.8;16.71,38.92,3.5;17.25,36.81,3.2,.8;17,30.93,3.9;16.5,21.49,2.8;17.25,24.84,3.1;16.37,19.15,3.8;17.94,37.25,3.9,.7;16.57,42.44,4.2;17.24,14.39,3.4,1|0-1,1-2,2-3,3-0,0-4,3-5,4-6,2-7,1-8,5-9
Virgo|13.42,-11.16,1,-1;12.69,-1.45,2.7;12.93,3.4,3.4,1;13.04,10.96,2.8,.6;11.84,1.76,3.6;13.58,-.6,3.4;12.33,-.67,3.9;13.17,-5.54,4.4|0-7,7-1,1-2,2-3,1-6,6-4,2-5,5-0
Crux|12.44,-63.1,.8,-1;12.8,-59.69,1.25,-1;12.52,-57.11,1.6,1;12.25,-58.75,2.8,-1|0-2,1-3
Centaurus|14.66,-60.83,-.3,.2;14.06,-60.37,.6,-1;13.66,-53.47,2.3,-1;13.93,-47.29,2.5;14.11,-36.37,2.1,.6;12.69,-48.96,2.2;13.34,-36.71,2.7;14.59,-42.16,2.3,-1|0-2,1-2,2-3,3-7,7-4,3-6,2-5
Carina|6.4,-52.7,-.7;9.22,-69.72,1.7;8.38,-59.51,1.9,.7;9.28,-59.28,2.2;10.72,-64.39,2.8,-1;9.95,-54.57,3.5|0-2,2-3,3-4,4-1
Vela|8.16,-47.34,1.8,-1;8.75,-54.71,2;9.13,-43.43,2.2,.9;9.37,-55.01,2.5,-1;10.78,-49.42,2.7|0-1,1-3,3-4,4-2,2-0
Draco|17.94,51.49,2.2,.8;17.51,52.3,2.8;17.89,56.87,3.7;17.54,55.18,4.9;19.21,67.66,3.1;17.15,65.71,3.2;16.4,61.51,2.7;15.42,58.97,3.3;14.07,64.38,3.7;12.56,69.79,3.9;11.52,69.33,3.8,.9;18.35,72.73,3.6|0-1,1-3,3-2,2-0,2-4,4-11,11-5,5-6,6-7,7-8,8-9,9-10
Cepheus|21.31,62.59,2.5;21.48,70.56,3.2,-1;23.66,77.63,3.2,.6;22.83,66.2,3.5;22.18,58.2,3.4,.9|0-1,1-2,2-3,3-4,4-0,1-3
Aries|2.12,23.46,2,.7;1.91,20.81,2.6;1.89,19.29,3.9;2.83,27.26,3.6|3-0,0-1,1-2
Cetus|.73,-17.99,2,.6;3.04,4.09,2.5,1;2.72,3.24,3.5;2.32,-2.98,3.5,1;1.86,-10.34,3.7;1.14,-10.18,3.4,.6;1.73,-15.94,3.5;.32,-8.82,3.6|1-2,2-3,3-4,4-5,5-7,7-0,0-6,6-4
Capricornus|20.3,-12.5,3.6;20.35,-14.78,3.1;20.77,-25.27,4.1;21.44,-22.41,3.7;21.78,-16.13,2.8;21.67,-16.66,3.7;21.1,-17.23,4.1|0-1,1-2,2-3,3-4,4-5,5-6,6-1
Aquarius|21.53,-5.57,2.9;22.1,-.32,2.9;22.36,-1.39,3.8;22.48,-.02,3.7;22.59,-.12,4;22.88,-7.58,3.7,1;22.91,-15.82,3.3;20.79,-9.5,3.8;22.28,-7.78,4.2|7-0,0-1,1-2,2-3,3-4,4-5,5-6,1-8
Piscis Austrinus|22.96,-29.62,1.2;22.68,-27.04,4.2;21.75,-33.03,4.3;22.53,-32.35,4.3;22.88,-32.88,4.2|0-1,1-2,2-3,3-4,4-0
Libra|14.85,-16.04,2.75;15.28,-9.38,2.6;15.59,-14.79,3.9;15.07,-25.28,3.3,1|0-1,1-2,2-0,0-3
Cancer|8.28,9.19,3.5,.8;8.74,18.15,3.9;8.72,21.47,4.7;8.78,28.76,4;8.97,11.86,4.3|0-1,4-1,1-2,2-3
Pisces|2.03,2.76,3.8;1.52,15.35,3.6;1.76,9.16,4.3;1.05,7.89,4.3;.81,7.59,4.4;23.99,6.86,4;23.67,5.63,4.1;23.29,3.28,3.7;23.45,1.26,4.9;1.19,30.09,4.5|9-1,1-2,2-0,0-3,3-4,4-5,5-6,6-7,7-8
Delphinus|20.55,11.3,4;20.63,14.6,3.6;20.66,15.91,3.8;20.78,16.12,4.3;20.72,15.07,4.4|0-1,1-2,2-3,3-4,4-1
Corvus|12.26,-17.54,2.6;12.5,-16.52,2.9;12.57,-23.4,2.7;12.17,-22.62,3|0-1,1-2,2-3,3-0
Lepus|5.55,-17.82,2.6;5.47,-20.76,2.8;5.09,-22.37,3.2,.7;5.22,-16.21,3.3;5.74,-22.45,3.6;5.94,-14.17,3.7|3-0,0-1,1-2,2-3,1-4,0-5
Grus|22.14,-46.96,1.7,-1;22.71,-46.88,2.1,1;21.9,-37.36,3,-1;22.81,-51.32,3.5;22.49,-43.5,4|2-4,4-0,4-1,1-3
Ophiuchus|17.58,12.56,2.1;16.96,9.38,3.2,.7;16.24,-3.69,2.7,1;16.62,-10.57,2.6;17.17,-15.72,2.4;17.72,4.57,2.8,.7;17.98,-9.77,3.3|0-1,1-2,2-3,3-4,4-6,6-5,5-0
Eridanus|1.63,-57.24,.5,-1;2.28,-51.51,3.6;2.97,-40.3,2.9;4.3,-33.8,3.6;3.55,-9.46,3.7;3.97,-13.51,2.9,1;5.13,-5.09,2.8;4.6,-3.35,3.9;3.72,-9.76,3.5|0-1,1-2,2-3,3-5,5-8,8-4,8-7,7-6`;
const dir=(ra,dec)=>[cos(dec*D)*cos(ra*15*D),cos(dec*D)*sin(ra*15*D),sin(dec*D)];
export const CONSTELLATIONS=SKY.split('\n').map(l=>{const [name,s,k]=l.split('|');return{name,stars:s.split(';').map(v=>v.split(',').map(Number)),lines:k.split(',').map(v=>v.split('-').map(Number))}});

const LAT=20*D;
// celestial -> world. Ahead of the boat at the start is east, so Orion is rising in front of you
export function skyMatrix(m,lst){const a=lst*15*D,s=sin(a),c=cos(a),p=sin(LAT),q=cos(LAT);return m.set(p*c,p*s,-q, q*c,q*s,p, s,-c,0)}

const COVER=`uniform sampler2D uNoise;uniform float uCloud,uTime;uniform vec3 uPlanet;uniform mat3 uR;uniform float uVis,uPr;
float fb(vec2 p){return texture2D(uNoise,p).r*.55+texture2D(uNoise,p*2.3+.3).a*.28+texture2D(uNoise,p*5.1).r*.12;}
float clear(vec3 d){float y=max(d.y,0.);vec2 cp=d.xz/(y+.13)*.055+uTime*vec2(.0006,.0003);float den=smoothstep(1.-uCloud,1.-uCloud+.26,fb(cp)+.17)*smoothstep(.015,.16,y);
return (1.-den*.92)*smoothstep(.015,.20,d.y)*step(uPr,length(d-uPlanet));}
vec4 onSky(vec3 d){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d*100.,1.);p.z=0.;return p;}`;
const ADD={transparent:false,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false};

export function makeNight(skyU){
  const g=new THREE.Group(),R={value:new THREE.Matrix3()},base={...US,uCloud:skyU.uCloud,uPlanet:skyU.uPlanet,uPr:skyU.uPr,uVis:skyU.uStars,uR:R};skyU.uSkyR=R;
  // ---- stars: the named ones, then thousands more, crowding toward the Milky Way
  const p=[],a=[],c=[],put=(d,mag,w)=>{p.push(...d);a.push(mag,random());const t=w>0?[1,1-.30*w,1-.62*w]:[1+.36*w,1+.17*w,1];c.push(...t)};
  const seen=new Set();for(const k of CONSTELLATIONS)for(const s of k.stars){const id=s[0]+','+s[1];if(!seen.has(id)){seen.add(id);put(dir(s[0],s[1]),s[2],s[3]||0)}}
  const n=new THREE.Vector3(-.8676,-.1981,.4560),v=new THREE.Vector3();for(let i=0;i<7000;){v.randomDirection();const b=v.dot(n);if(random()>.30+.70*Math.exp(-b*b*22))continue;put(v.toArray(),3.7+2.6*Math.pow(random(),.42),(random()-.5)*1.7);i++}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));sg.setAttribute('a',new THREE.Float32BufferAttribute(a,2));sg.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  const sm=new THREE.ShaderMaterial({...ADD,uniforms:{...base,uPx:{value:1}},vertexShader:`attribute vec2 a;attribute vec3 color;varying vec3 vC;varying float vB;uniform float uPx;${COVER}
void main(){vec3 d=normalize(uR*position);float m=a.x;float tw=1.+(.20+.35*smoothstep(.6,.05,d.y))*sin(uTime*(1.6+a.y*4.)+a.y*80.);float br=pow(2.0,-(m-2.9)*.78);vB=smoothstep(2.4,.2,m);
float k=uVis*clear(d);vC=color*min(br*2.3,5.)*tw*k;gl_PointSize=uPx*(m<2.4?15.+ (2.4-m)*8.:m<3.6?9.:5.2);gl_Position=k<.004?vec4(2.,2.,2.,1.):onSky(d);}`,
   fragmentShader:`varying vec3 vC;varying float vB;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);float c=exp(-r*r*mix(5.,26.,vB))+vB*(.16*exp(-r*r*4.)+.55*exp(-abs(q.x)*22.)*exp(-abs(q.y)*3.6)+.55*exp(-abs(q.y)*22.)*exp(-abs(q.x)*3.6));gl_FragColor=vec4(vC*c*smoothstep(1.,.75,r),1.);}`});
  const stars=new THREE.Points(sg,sm);
  // ---- constellation lines: thin ribbons with a gap at each star
  const lp=[],lq=[],le=[],li=[];for(const k of CONSTELLATIONS)for(const [i,j] of k.lines){const A=new THREE.Vector3(...dir(...k.stars[i])),B=new THREE.Vector3(...dir(...k.stars[j])),T=B.clone().sub(A),l=T.length(),gap=min(.018,l*.22);T.divideScalar(l);const S=A.clone().addScaledVector(T,gap),E=B.clone().addScaledVector(T,-gap),o=le.length/2;for(const [P,Q,u] of[[S,E,0],[E,S,1]])for(const s of[-1,1]){lp.push(...P.toArray());lq.push(...Q.toArray());le.push(u?-s:s,u)}li.push(o,o+1,o+3,o,o+3,o+2)}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));lg.setAttribute('q',new THREE.Float32BufferAttribute(lq,3));lg.setAttribute('e',new THREE.Float32BufferAttribute(le,2));lg.setIndex(li);
  const lm=new THREE.ShaderMaterial({...ADD,side:THREE.DoubleSide,uniforms:{...base,uLines:{value:1}},vertexShader:`attribute vec3 q;attribute vec2 e;varying float vA,vS;uniform float uLines;${COVER}
void main(){vec3 d=normalize(uR*position),f=normalize(uR*q);vec3 s=normalize(cross(d,f-d));vA=uVis*uLines*clear(d);vS=e.x;gl_Position=onSky(normalize(d+s*e.x*.0013));}`,fragmentShader:`varying float vA,vS;void main(){gl_FragColor=vec4(vec3(.42,.72,1.)*vA*.55*(1.-abs(vS)*.7),1.);}`});
  const lines=new THREE.Mesh(lg,lm);
  // ---- names, all drawn once into one picture
  const W=1024,RH=44,cv=document.createElement('canvas');cv.width=W;cv.height=1024;const x=cv.getContext('2d'),np=[],nu=[],no=[],ni=[];
  const drawNames=()=>{x.clearRect(0,0,W,1024);x.font='500 27px "Zen Maru Gothic",sans-serif';x.textBaseline='middle';x.textAlign='center';x.fillStyle='#fff';CONSTELLATIONS.forEach((k,i)=>x.fillText(k.name,(i%4+.5)*256,(floor(i/4)+.5)*RH));tex.needsUpdate=true};
  CONSTELLATIONS.forEach((k,i)=>{const m=new THREE.Vector3();k.stars.forEach(s=>m.add(v.set(...dir(...s))));m.normalize();const low=k.stars.reduce((b,s)=>{const d=dir(...s);return max(b,Math.acos(min(1,m.x*d[0]+m.y*d[1]+m.z*d[2])))},0),u0=(i%4)/4,v1=1-floor(i/4)*RH/1024,o=i*4;for(const [X,Y] of[[-1,-1],[1,-1],[1,1],[-1,1]]){np.push(m.x,m.y,m.z);no.push(X*.105,Y*.105*RH/256-min(low*.62,.17));nu.push(u0+(X+1)/8,v1-(1-Y)/2*RH/1024)}ni.push(o,o+1,o+2,o,o+2,o+3)});
  const tex=new THREE.CanvasTexture(cv),ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(np,3));ng.setAttribute('uv',new THREE.Float32BufferAttribute(nu,2));ng.setAttribute('o',new THREE.Float32BufferAttribute(no,2));ng.setIndex(ni);
  const nm=new THREE.ShaderMaterial({...ADD,side:THREE.DoubleSide,uniforms:{...base,uLines:lm.uniforms.uLines,map:{value:tex}},vertexShader:`attribute vec2 o;varying vec2 vU;varying float vA;uniform float uLines;${COVER}
void main(){vec3 d=normalize(uR*position);vec3 r=normalize(cross(vec3(0.,1.,0.),d)),u=cross(d,r);vU=uv;vec3 w=normalize(d-r*o.x+u*o.y);vA=uVis*uLines*clear(w)*smoothstep(.06,.2,d.y);gl_Position=onSky(w);}`,fragmentShader:`uniform sampler2D map;varying vec2 vU;varying float vA;void main(){gl_FragColor=vec4(vec3(.62,.85,1.)*texture2D(map,vU).a*vA*.62,1.);}`});
  const names=new THREE.Mesh(ng,nm);drawNames();document.fonts?.load('500 27px "Zen Maru Gothic"').then(drawNames,()=>{});
  // ---- shooting stars: each is one ribbon, placed and timed in the shader
  const N=48,mg=new THREE.InstancedBufferGeometry(),K=14,mp=[],mi=[];for(let i=0;i<=K;i++)for(const s of[-1,1])mp.push(i/K,s,0);for(let i=0;i<K;i++)mi.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);mg.setAttribute('position',new THREE.Float32BufferAttribute(mp,3));mg.setIndex(mi);mg.instanceCount=N;
  const A=k=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);b.setUsage(THREE.DynamicDrawUsage);return b},s0=A(3),s1=A(3),st=A(4);mg.setAttribute('s0',s0);mg.setAttribute('s1',s1);mg.setAttribute('st',st);st.array.fill(-99);
  const mm=new THREE.ShaderMaterial({...ADD,side:THREE.DoubleSide,uniforms:base,vertexShader:`attribute vec3 s0,s1;attribute vec4 st;varying float vA,vU,vS,vK;${COVER}
void main(){float t=(uTime-st.x)/st.y;float tail=st.z;float h=min(t*1.15,1.);float u=max(0.,h-position.x*tail*min(1.,t*4.));vec3 d=normalize(mix(s0,s1,u)),T=normalize(s1-s0),sd=normalize(cross(d,T));
vU=position.x;vS=position.y;vK=st.w;float fade=smoothstep(0.,.10,t)*smoothstep(1.,.62,t);vA=(t<0.||t>1.)?0.:fade*uVis*st.w*clear(d);gl_Position=vA<=0.?vec4(2.,2.,2.,1.):onSky(normalize(d+sd*position.y*(.0050+.0035*st.w)*(1.-position.x*.75)));}`,
   fragmentShader:`varying float vA,vU,vS,vK;void main(){float s=exp(-vS*vS*14.),w=exp(-vS*vS*3.);float head=exp(-vU*60.);vec3 c=mix(vec3(1.,.98,.92),mix(vec3(.25,.75,1.),vec3(.45,1.,.75),step(1.5,vK)),smoothstep(0.,.35,vU));gl_FragColor=vec4(c*vA*(pow(max(1.-vU,0.),2.2)*(s*2.2+w*.22)+head*(s*5.+w*.8)),1.);}`});
  const meteors=new THREE.Mesh(mg,mm);
  let ni2=0,next=0,shower=0,fire=9;const e=new THREE.Vector3();
  function shoot(t,cam,big,rad){ // mostly within sight, since that is the point of them
    const f=cam.getWorldDirection(e),az=Math.atan2(f.x,f.z)+(random()-.5)*(random()<.8?1.7:6),el=.16+random()*.85,d=[sin(az)*cos(el),sin(el),cos(az)*cos(el)];const len=(big?.55:.22)+random()*(big?.35:.3);
    const w=rad??((random()<.5?-1:1)*(.5+random()*.6)),tx=cos(az)*sin(w)*len,tz=-sin(az)*sin(w)*len,ty=-cos(w)*len*.62;s0.setXYZ(ni2,...d);s1.setXYZ(ni2,d[0]+tx,max(.03,d[1]+ty),d[2]+tz);st.setXYZW(ni2,t,big?1.9+random():.9+random()*.8,big?.75:.55,big?2.4:.55+random()*.8);ni2=(ni2+1)%N;s0.needsUpdate=s1.needsUpdate=st.needsUpdate=true}
  for(const [o,r] of[[stars,-9],[lines,-9],[names,-8],[meteors,-7]]){o.frustumCulled=false;o.renderOrder=r;g.add(o)}
  return{group:g,px:sm.uniforms.uPx,lines:lm.uniforms.uLines,shoot,
    update(t,dt,cam,vis,onBig){skyMatrix(R.value,1.9+t/75);g.visible=vis>.01;if(vis<.15)return;next-=dt;fire-=dt;shower-=dt;
      if(next<0){shoot(t,cam,false);next=(shower>0?.07:.27)*(.3+random()*1.4)/max(.3,vis)}if(fire<0){shoot(t,cam,true);fire=9+random()*14;onBig?.()}if(shower<-38-random()*3)shower=6}};
}
