"use strict";
/* Draws the rings of the first chapter in the browser. The shapes come from rings.js; this file only makes the picture. */
window.Ring=(()=>{
const VS=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float s;
uniform mat4 VP,LP;uniform float spin;uniform vec4 obj;out vec3 wp,wn;out float vs;out vec4 lp;
void main(){float c=cos(spin),d=sin(spin);mat3 R=mat3(c,0,-d,0,1,0,d,0,c);wp=R*(p*obj.w+obj.xyz);wn=R*n;vs=s;lp=LP*vec4(wp,1);gl_Position=VP*vec4(wp,1);}`;
/* mode 0: threads, the color follows the height; mode 1: beads and frame; mode 2: clear pane */
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 wp,wn;in float vs;in vec4 lp;out vec4 o;uniform sampler2DShadow sh;uniform vec3 eye,L,c0,c1,c2;uniform float mode,taps;
float ign(vec2 v){return fract(52.9829189*fract(dot(v,vec2(.06711056,.00583715))));}
float shadow(){vec3 q=lp.xyz/lp.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float r0=ign(gl_FragCoord.xy)*6.2832,s=0.;
for(float i=0.;i<taps;i++){float r=sqrt((i+.5)/taps)*.003,a=i*2.39996+r0;s+=texture(sh,vec3(q.xy+r*vec2(cos(a),sin(a)),q.z-.002));}return s/taps;}
void main(){if(mode>1.5){o=vec4(c0*.06,.06);return;}vec3 V=normalize(eye-wp),N=normalize(wn);
if(mode>.5){o=vec4(mix(c0*.8,c0,max(dot(N,V),0.)),1.);return;}
vec3 c=vs<.5?mix(c0,c1,smoothstep(0.,.5,vs)):mix(c1,c2,smoothstep(.5,1.,vs));float w=.5+.5*dot(N,L),d=shadow(),k=mix(.26,1.,w*w)*mix(.5,1.,d);
c*=(k*.8+.2)*1.12;c+=c2*pow(1.-abs(dot(N,V)),3.)*.16*d;o=vec4(c,1.);}`;
const QUAD=`#version 300 es
out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,1.,1.);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 d;
void main(){vec3 s=vec3(0);float n=0.;for(float i=-10.;i<=10.;i++){float w=exp(-i*i/36.);s+=w*texture(t,u+d*i*1.3).rgb;n+=w;}o=vec4(s/n,1.);}`;
/* page color, a little lighter in the middle, with the soft light of the threads */
const BACK=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;
void main(){vec3 a=vec3(16,23,22)/255.,b=vec3(29,40,38)/255.;float r=min(1.,2.*length(u-.5));a=mix(b,a,r);vec3 g=texture(t,u).rgb;float m=dot(g,vec3(.2126,.7152,.0722));g=clamp(m+(g-m)*1.5,0.,1.)*.6;
a=1.-(1.-a)*(1.-g);o=vec4(a+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;
const DEPTH=`#version 300 es
precision mediump float;void main(){}`;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
function look(e,t){const z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),TURN=140;
/* K fine threads with round cross-section along a path; K=1 gives a single tube */
function strand(pts,closed,K,R,rad,sides,shade){
  const N=pts.length,M=N-1,fr=[],tan=i=>closed?norm(sub(pts[(i+1)%M],pts[(i-1+M)%M])):norm(sub(pts[Math.min(M,i+1)],pts[Math.max(0,i-1)]));
  let t=tan(0),U=norm(cross(t,Math.abs(t[1])<.9?[0,1,0]:[1,0,0]));for(let i=0;i<N;i++){t=tan(i);const d=dot(U,t);U=norm([U[0]-d*t[0],U[1]-d*t[1],U[2]-d*t[2]]);fr.push([U,cross(t,U)])}
  const mis=closed?Math.atan2(dot(fr[0][0],fr[M][1]),dot(fr[0][0],fr[M][0])):0,v=new Float32Array(N*K*sides*7),ix=new Uint32Array(M*K*sides*6);let a=0,b=0;
  for(let i=0;i<N;i++){const f=i/M,[X,Y]=fr[i],br=1+.38*Math.sin(6*Math.PI*f+.6),s=shade(i);
    for(let k=0;k<K;k++){const w=k*2.39996+mis*f+6*Math.PI*f*(1+k%2),q=K<2?0:R*Math.sqrt((k+.5)/K)*br*(1+.3*Math.sin(2*Math.PI*f*(2+k%3)+k*1.7)),c=q*Math.cos(w),d=q*Math.sin(w);
      for(let j=0;j<sides;j++){const g=j/sides*2*Math.PI,cc=Math.cos(g),ss=Math.sin(g);for(let x=0;x<3;x++)v[a+x]=pts[i][x]+c*X[x]+d*Y[x]+rad*(v[a+3+x]=cc*X[x]+ss*Y[x]);v[a+6]=s;a+=7;
        if(i<M){const e=(i*K+k)*sides,p=e+j,z=e+(j+1)%sides,m=K*sides;ix[b++]=p;ix[b++]=z;ix[b++]=p+m;ix[b++]=z;ix[b++]=z+m;ix[b++]=p+m}}}}
  return{v,ix,ring:K*sides*6}}
function balls(C,r,la,lo){const v=[],ix=[];C.forEach(c=>{const o=v.length/7;for(let i=0;i<=la;i++)for(let j=0;j<=lo;j++){const t=i/la*Math.PI,p=j/lo*2*Math.PI,n=[Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)];v.push(c[0]+r*n[0],c[1]+r*n[1],c[2]+r*n[2],...n,0)}
  for(let i=0;i<la;i++)for(let j=0;j<lo;j++){const a=o+i*(lo+1)+j,b=a+lo+1;ix.push(a,a+1,b,a+1,b+1,b)}});return{v:new Float32Array(v),ix:new Uint32Array(ix),ring:la*lo*6}}

return class{
  /* fail() is called when the graphics processor cannot do this, or is too slow */
  constructor(cv,fail){this.cv=cv;this.fail=fail;this.scale=1;this.spin=.5;this.vel=0;this.el=.5;this.m={};this.d=[];
    const g=this.g=cv.getContext("webgl2",{alpha:false,antialias:true,failIfMajorPerformanceCaveat:!window.RING_ANY,powerPreference:"default"});if(!g)return;const inf=g.getExtension("WEBGL_debug_renderer_info");if(!window.RING_ANY&&/swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(g.getParameter(inf?inf.UNMASKED_RENDERER_WEBGL:g.RENDERER)))){const x=g.getExtension("WEBGL_lose_context");x&&x.loseContext();return}
    const prog=(a,b)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,a],[g.FRAGMENT_SHADER,b]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return{p,u}};
    try{this.main=prog(VS,FS);this.dep=prog(VS,DEPTH);this.blur=prog(QUAD,BLUR);this.back=prog(QUAD,BACK)}catch(e){console.warn(e);return}
    const tex=(w,h,depth)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);depth?g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,w,h,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null):g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],...(depth?[[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL]]:[])])g.texParameteri(g.TEXTURE_2D,k,v);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,depth?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);if(depth){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}return{t,f,w,h}};
    this.S=tex(1024,1024,true);this.A=tex(320,160);const rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,320,160);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rb);this.B=tex(320,160);
    this.L=norm([-.55,1.5,.62]);const R=3.1;this.LP=mul(new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-2/12,0,0,0,-14/12,1]),look(this.L.map(x=>x*7),[0,-.2,0]));this.put("bead",balls([[0,0,0]],1,18,26));this.ok=true;
    cv.addEventListener("webglcontextlost",()=>{if(this.ok){this.ok=false;this.fail()}});
    let z=null;cv.onpointerdown=e=>{z=[e.clientX,e.clientY,performance.now()];cv.setPointerCapture(e.pointerId);this.hold=true;this.vel=0};cv.onpointerup=cv.onpointercancel=()=>{z=null;this.hold=false};
    cv.onpointermove=e=>{if(!z)return;const n=performance.now(),dx=(e.clientX-z[0])*.008;this.spin+=dx;this.vel=.6*this.vel+.4*Math.max(-6,Math.min(6,dx/Math.max(.004,(n-z[2])/1000)));this.el=Math.min(1.35,Math.max(.02,this.el+(e.clientY-z[1])*.005));z=[e.clientX,e.clientY,n];this.moved&&this.moved()}}
  put(k,o){const g=this.g,m=this.m[k]||(this.m[k]={a:g.createVertexArray(),b:g.createBuffer(),e:g.createBuffer()});g.bindVertexArray(m.a);g.bindBuffer(g.ARRAY_BUFFER,m.b);g.bufferData(g.ARRAY_BUFFER,o.v,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,o.ix,g.STATIC_DRAW);[[0,3,0],[1,3,12],[2,1,24]].forEach(([l,n,f])=>{g.enableVertexAttribArray(l);g.vertexAttribPointer(l,n,g.FLOAT,false,28,f)});g.bindVertexArray(null);m.n=o.ix.length/o.ring;m.r=o.ring}
  set(name){const[closed,t]=window.RINGS[name],b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const q=new Int16Array(u.buffer),N=q.length/2-1,P=[];
    for(let i=0;i<=N;i++){const a=2*Math.PI*i/TURN,r=1.36+.64*q[2*i]/2e4;P.push([r*Math.cos(a),.66*q[2*i+1]/2e4,r*Math.sin(a)])}
    this.P=P;this.N=N;this.turns=N/TURN;this.closed=closed;const sh=i=>.5+q[2*i]/4e4;this.put("tube",closed?strand(P,true,15,.032,.0052,5,sh):strand(P,false,1,0,.0085,6,sh));
    const D=[];for(let k=0;k<N/TURN;k++)D.push(P[k*TURN]);this.put("dots",balls(D,closed?.05:.02,closed?14:7,closed?20:10));
    const e=(x,y)=>[1.36+.64*x,.66*y,0],z=1.22,c=[e(-z,-z),e(z,-z),e(z,z),e(-z,z)];if(!this.m.pane){this.put("pane",{v:new Float32Array(c.flatMap(p=>[...p,0,0,1,0])),ix:new Uint32Array([0,1,2,0,2,3]),ring:6});const f=[];for(let i=0;i<4;i++)for(let j=0;j<24;j++)f.push(c[i].map((x,k)=>x+(c[(i+1)%4][k]-x)*j/24));f.push(c[0]);this.put("frame",strand(f,false,1,0,.009,6,()=>0))}
    this.name=name;this.t=0}
  /* full: the whole path at once; otherwise the old path is taken back and the new one is laid */
  show(name,full){if(!this.P||full){this.set(name);this.phase="run";this.h=0;this.a=0;this.b=1}else{this.next=name;this.phase="out";this.t=0}}
  tick(dt){this.t+=dt;if(!this.hold){this.vel*=Math.exp(-dt/420);this.spin+=(this.vel+.55)*dt/1000}
    if(this.phase==="out"){const u=Math.min(1,this.t/420);this.a=u*u;this.b=1;this.h=null;if(u>=1){this.set(this.next||this.name);this.next=null;this.phase="in";this.a=this.b=0;this.h=0}}
    else if(this.phase==="in"){const u=Math.min(1,this.t/(this.closed?900+650*this.turns:8000)),e=this.closed?u*u*(3-2*u):.12*u+.88*u*u*u;this.a=0;this.b=e;this.h=e*this.turns;if(u>=1){this.phase="run";this.h=this.closed?0:this.turns-1e-3;this.t=0}}
    else{this.h+=dt/1000*.32;if(!this.closed&&this.h>=this.turns)this.h=0;this.a=0;this.b=1}
    const s=performance.now();this.draw();if(this.probe)this.test(s)}
  size(){const w=this.cv.clientWidth,h=this.cv.clientHeight,d=Math.min(Math.max(1,Math.min(2,devicePixelRatio||1)),Math.sqrt(2.4e6/(w*h||1)))*this.scale,W=Math.max(2,Math.round(w*d)),H=Math.max(2,Math.round(h*d));if(this.cv.width!==W||this.cv.height!==H){this.cv.width=W;this.cv.height=H}return[W,H]}
  free(){this.cv.width=this.cv.height=2}
  /* when pictures come late, the time of the drawing itself is measured: a slow screen changes nothing; slow drawing gives fewer pixels, and very slow drawing gives up */
  pace(ms){if(document.readyState!=="complete"||this.probe)return;this.d.push(ms);if(this.d.length<50)return;const m=this.d.sort((a,b)=>a-b)[30];this.d=[];if(m<24||document.hidden){this.slow=0;return}this.slow=(this.slow||0)+1;if(this.slow>1){this.slow=0;this.probe=[]}}
  test(t){const g=this.g,p=this.probe;g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));p.push(performance.now()-t);if(p.length<15)return;const c=p.sort((a,b)=>a-b)[7];this.probe=null;this.cost=c;if(c<14)return;if(this.scale>.6)this.scale*=.75;else if(c>45){this.ok=false;this.fail()}}
  at(t){const x=(t%this.turns+this.turns)%this.turns*TURN,i=Math.min(this.N-1,Math.floor(x)),u=x-i,p=this.P[i],q=this.P[i+1];return p.map((v,k)=>v+(q[k]-v)*u)}
  draw(){const g=this.g;if(!this.ok||!this.P)return;const[w,h]=this.size(),el=this.el,f=1/Math.tan(.29),dist=Math.max(2.2*f*h/w,(2.05*Math.sin(el)+.72*Math.cos(el))*f/.865)+.75,e=[0,dist*Math.sin(el),dist*Math.cos(el)],PJ=new Float32Array([f*h/w,0,0,0,0,f,0,0,0,-.082,-81/79,-1,0,0,-160/79,0]),VP=mul(PJ,look(e,[0,-.08,0]));
    const use=P=>{g.useProgram(P.p);const u=P.u;g.uniform1f(u.spin,this.spin);g.uniform4f(u.obj,0,0,0,1);return u},part=(k,a,b)=>{const m=this.m[k],i=Math.max(0,Math.floor(a*m.n)),j=Math.min(m.n,Math.ceil(b*m.n));if(j<=i)return;g.bindVertexArray(m.a);g.drawElements(g.TRIANGLES,(j-i)*m.r,g.UNSIGNED_INT,i*m.r*4)};
    const beads=u=>{const n=this.m.dots.n;if(this.b>this.a)part("dots",Math.min(1,Math.ceil(this.a*this.turns)/n),Math.min(1,(Math.floor(this.b*this.turns-1e-6)+1)/n));if(this.h!==null){g.uniform4f(u.obj,...this.at(this.h),this.closed?.066:.05);part("bead",0,1);g.uniform4f(u.obj,0,0,0,1)}};
    const quad=(P,t,to,d)=>{g.useProgram(P.p);g.bindFramebuffer(g.FRAMEBUFFER,to?to.f:null);g.viewport(0,0,to?to.w:w,to?to.h:h);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t.t);g.uniform1i(P.u.t,0);if(d)g.uniform2f(P.u.d,...d);g.bindVertexArray(null);g.disable(g.DEPTH_TEST);g.drawArrays(g.TRIANGLES,0,3);g.enable(g.DEPTH_TEST)};
    g.enable(g.DEPTH_TEST);g.disable(g.BLEND);g.depthMask(true);
    g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,this.S.f);g.viewport(0,0,1024,1024);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.5,2);let u=use(this.dep);g.uniformMatrix4fv(u.VP,false,this.LP);part("tube",this.a,this.b);beads(u);g.disable(g.POLYGON_OFFSET_FILL);g.bindTexture(g.TEXTURE_2D,this.S.t);
    const threads=n=>{u=use(this.main);g.uniform1i(u.sh,1);g.uniformMatrix4fv(u.VP,false,VP);g.uniformMatrix4fv(u.LP,false,this.LP);g.uniform3fv(u.eye,e);g.uniform3fv(u.L,this.L);g.uniform1f(u.taps,n);g.uniform1f(u.mode,0);["#E2571B","#F58A3A","#FFE0AE"].forEach((c,i)=>g.uniform3fv(u["c"+i],hex(c)));part("tube",this.a,this.b)};
    g.bindFramebuffer(g.FRAMEBUFFER,this.A.f);g.viewport(0,0,320,160);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);threads(2);quad(this.blur,this.A,this.B,[1/320,0]);quad(this.blur,this.B,this.A,[0,1/160]);
    g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);quad(this.back,this.A,null);threads(this.scale<1?5:10);
    g.uniform1f(u.mode,1);g.uniform3fv(u.c0,hex("#F1F4F3"));beads(u);g.uniform3fv(u.c0,hex("#51615E"));part("frame",0,1);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.uniform1f(u.mode,2);g.uniform3fv(u.c0,hex("#BFD8D3"));part("pane",0,1);g.depthMask(true);g.disable(g.BLEND);g.bindVertexArray(null)}}
})();
