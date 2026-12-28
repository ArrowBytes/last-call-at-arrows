// The finishing passes: light shafts from the sun or moon, then colour, contrast and crispness
import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// the 3D scene is the only thing drawn with multisampling; every pass after it works on the finished picture
export class ScenePass extends Pass{
  constructor(scene,cam){super();this.scene=scene;this.cam=cam;this.needsSwap=false;this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4})}
  samples(n){if(this.rt.samples!==n){this.rt.samples=n;this.rt.dispose()}}
  setSize(w,h){this.rt.setSize(w,h)}
  render(ren){ren.setRenderTarget(this.rt);ren.clear();ren.render(this.scene,this.cam)}}
export class ShaftPass extends Pass{
  constructor(from){super();this.from=from;const o={type:THREE.HalfFloatType,depthBuffer:false};this.a=new THREE.WebGLRenderTarget(4,4,o);this.b=new THREE.WebGLRenderTarget(4,4,o);
    this.pick=new THREE.ShaderMaterial({uniforms:{t:{value:null},s:{value:new THREE.Vector2()},asp:{value:1}},vertexShader:vs,depthTest:false,fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float asp;void main(){vec3 c=texture2D(t,v).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);float l=dot(c,vec3(.3,.6,.1)),d=length((v-s)*vec2(asp,1.));gl_FragColor=vec4(min(c,vec3(4.))*smoothstep(.45,1.3,l)*exp(-d*d*5.),1.);}`});
    this.blur=new THREE.ShaderMaterial({uniforms:{t:{value:null},s:{value:new THREE.Vector2()},k:{value:1}},vertexShader:vs,depthTest:false,fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float k;void main(){vec2 d=(s-v)*k/12.,p=v;vec3 c=vec3(0.);float w=1.,W=0.;for(int i=0;i<12;i++){c+=texture2D(t,p).rgb*w;W+=w;w*=.93;p+=d;}gl_FragColor=vec4(c/W,1.);}`});
    this.add=new THREE.ShaderMaterial({uniforms:{t:{value:null},g:{value:null},k:{value:1}},vertexShader:vs,depthTest:false,fragmentShader:`varying vec2 v;uniform sampler2D t,g;uniform float k;void main(){gl_FragColor=vec4(texture2D(t,v).rgb+texture2D(g,v).rgb*k,1.);}`});
    this.q=new FullScreenQuad();this.at=new THREE.Vector2(.5,.5);this.power=0}
  setSize(w,h){this.a.setSize(max2(w/4),max2(h/4));this.b.setSize(max2(w/4),max2(h/4));this.pick.uniforms.asp.value=w/h}
  aim(cam,dir,power){const p=V.copy(cam.position).addScaledVector(dir,500).project(cam),front=F.set(0,0,-1).applyQuaternion(cam.quaternion).dot(dir);this.at.set(p.x*.5+.5,p.y*.5+.5);const off=Math.max(Math.abs(p.x),Math.abs(p.y));this.power=front>.05?power*Math.max(0,Math.min(1,(1.9-off)/.8)):0}
  render(ren,out){const inp=this.from.rt,go=(m,t)=>{this.q.material=m;ren.setRenderTarget(t);this.q.render(ren)},{pick,blur,add}=this;
    if(this.power>.004){pick.uniforms.t.value=inp.texture;pick.uniforms.s.value.copy(this.at);go(pick,this.a);blur.uniforms.s.value.copy(this.at);blur.uniforms.t.value=this.a.texture;blur.uniforms.k.value=.9;go(blur,this.b);blur.uniforms.t.value=this.b.texture;blur.uniforms.k.value=.28;go(blur,this.a)}
    add.uniforms.t.value=inp.texture;add.uniforms.g.value=this.a.texture;add.uniforms.k.value=this.power>.004?this.power:0;go(add,this.renderToScreen?null:out)}}
const max2=v=>Math.max(2,v|0),V=new THREE.Vector3(),F=new THREE.Vector3();
export const GradeShader={uniforms:{tDiffuse:{value:null},px:{value:new THREE.Vector2(1,1)},sharp:{value:.5},vib:{value:.35},con:{value:.12},uTint:{value:new THREE.Color(0,0,0)},trip:{value:0},move:{value:1},t:{value:0},film:{value:new THREE.Vector4(0,0,0,0)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 px;uniform float sharp,vib,con,trip,move,t;uniform vec3 uTint;uniform vec4 film;
void main(){vec2 u=v,o=v-.5;float R=length(o*vec2(px.y/px.x,1.)),edge=smoothstep(.12,.75,R);
 if(trip>.003){float k=trip*move;u=.5+o*(1.-k*.018*(1.+sin(t*.42)));u+=k*vec2(sin(v.y*8.+t*.55)+.5*sin(v.y*19.-t*.4),cos(v.x*7.-t*.47)+.5*cos(v.x*17.+t*.36))*(.0016+.0075*edge*edge);u=clamp(u,.001,.999);}
 vec3 c=texture2D(tDiffuse,u).rgb,n=texture2D(tDiffuse,u+vec2(0.,px.y)).rgb,s=texture2D(tDiffuse,u-vec2(0.,px.y)).rgb,e=texture2D(tDiffuse,u+vec2(px.x,0.)).rgb,w=texture2D(tDiffuse,u-vec2(px.x,0.)).rgb;
 vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));vec3 amp=sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(.001)),0.,1.));vec3 k=-amp*mix(0.,.19,sharp);c=clamp((c+(n+s+e+w)*k)/(1.+4.*k),0.,1.);
 if(trip>.003){vec2 q=o*(.004+.012*edge)*trip;c.r=mix(c.r,texture2D(tDiffuse,clamp(u+q,.001,.999)).r,.85*edge+.15);c.b=mix(c.b,texture2D(tDiffuse,clamp(u-q,.001,.999)).b,.85*edge+.15);
  // colours drift slowly round the wheel, more toward the edges
  float a=trip*(.28+.95*edge)*sin(t*.11+R*3.),ca=cos(a),sa=sin(a);vec3 K=vec3(.57735);c=max(c*ca+cross(K,c)*sa+K*dot(K,c)*(1.-ca),0.);}
 float l=dot(c,vec3(.25,.65,.10)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));c=mix(vec3(l),c,1.+(vib+trip*.30)*(1.-(mx-mn)));   // lift dull colour, leave bright colour alone
 c=mix(c,c*c*(3.-2.*c),con);c+=uTint*(1.-l)*l;
 if(dot(abs(film),vec4(1.))>0.){c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+film.x);c*=vec3(1.+film.y*.16,1.+film.y*.02,1.-film.y*.20);c=mix(c,vec3(.10,.08,.14)+c*.88,film.z);c*=1.-film.w*smoothstep(.30,.95,R);}
 float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(clamp(c,0.,1.)+(d-.5)/255.,1.);}`};
