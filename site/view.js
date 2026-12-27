"use strict";
/* The rings are drawn by ring.js; the other animations are videos. At most one of them runs at a time; videos away from the screen are unloaded. */
(()=>{
const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],calm=matchMedia("(prefers-reduced-motion: reduce)").matches,mod=(a,n)=>((a%n)+n)%n;
/* two sizes: the small one for small screens, for few processor cores, and after dropped pictures */
let small=innerWidth*devicePixelRatio<1500||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4;
const SAY={ring_two:"The path closes after two turns: one pressure wave spans exactly two breaths.",ring_three:"The path closes after three turns: one pressure wave spans three breaths.",ring_open:"The path never closes. Turn after turn, it covers a surface.",ring_chaos:"Very slow breathing: the path neither closes nor settles.",
  live_push:"The push changes the timing, but the rhythm returns.",live_short:"Without a long delay, the wave dies out.",swarm_two:"Two breaths per wave: all copies end up in two groups.",swarm_three:"Three breaths per wave: three groups.",swarm_open:"Between the locked patterns, the copies never gather."};
const urls={};
function url(n){if(!window.PACK)return"media/"+n+(small?"_s":"")+".mp4";if(!urls[n]){const e=document.getElementById("v-"+n);if(!e||document.readyState==="loading"&&!e.nextElementSibling)return"";const t=atob(e.textContent),b=new Uint8Array(t.length);for(let i=0;i<b.length;i++)b[i]=t.charCodeAt(i);e.remove();urls[n]=URL.createObjectURL(new Blob([b],{type:"video/mp4"}))}return urls[n]}
class View{
  /* t runs from 0 to 1. In a "slide" view the video goes there and back, and t is the position of the slider. */
  constructor(el){this.el=el;this.box=el.closest("section");this.v=el.querySelector("video");this.name=el.dataset.clip;this.slide=el.dataset.mode==="slide";this.run=!calm;this.bar=this.box.querySelector(".time");this.pb=this.box.querySelector(".play");this.goal=null;this.t0=this.slide?.5:null;const v=this.v;v.muted=true;let g=null;
    v.onpointerdown=e=>{g=[e.clientX,this.t];v.setPointerCapture(e.pointerId);this.held=true;if(this.slide)this.run=false;this.sync()};v.onpointermove=e=>{if(g)this.seek(g[1]+(e.clientX-g[0])/v.clientWidth*(this.slide?1:.9))};v.onpointerup=v.onpointercancel=()=>{g=null;this.held=false;this.lab();this.sync()};
    v.onkeydown=e=>{const d={ArrowLeft:-.02,ArrowRight:.02}[e.key];if(d){e.preventDefault();this.run=false;this.lab();this.sync();this.seek(this.t+d)}};
    v.onseeked=()=>{if(this.next!=null){const t=this.next;this.next=null;v.currentTime=t}else this.goal=null};v.onloadeddata=()=>{el.classList.remove("wait");if(this.t0!=null){this.seek(this.t0);this.t0=null}this.sync()};v.onerror=()=>{if(this.on)setTimeout(()=>{if(this.on){this.on=false;this.load()}},3000)};
    if(this.bar)this.bar.oninput=()=>{this.run=false;this.lab();this.sync();this.seek(+this.bar.value)};if(this.pb)this.pb.onclick=()=>{this.run=!this.run;this.lab();this.sync()};
    $$("[data-c]",this.box).forEach(b=>b.onclick=()=>this.go(b.dataset.c));this.mark();this.lab()}
  get t(){const v=this.v;if(!v.duration)return this.t0??0;const u=(this.goal??v.currentTime)/v.duration;return this.slide?1-Math.abs(1-2*u):u}
  seek(t){const v=this.v;if(!v.duration)return;t=this.slide?Math.min(1,Math.max(0,t))/2:Math.min(.999,mod(t,1));this.goal=t*v.duration;if(v.seeking)this.next=this.goal;else v.currentTime=this.goal;this.show()}
  lab(){if(this.pb)this.pb.textContent=this.run?"Pause":"Play"}
  mark(){$$("[data-c]",this.box).forEach(b=>b.setAttribute("aria-pressed",b.dataset.c===this.name));const s=this.box.querySelector(".say");if(s)s.textContent=SAY[this.name]||""}
  go(n){if(n===this.name&&this.on&&this.v.readyState>1){this.run=!calm;this.lab();this.sync();this.seek(this.slide?.5:0);return}this.name=n;this.t0=null;this.run=!calm;this.lab();this.mark();this.on=false;this.load()}
  load(){if(this.on)return;this.on=true;this.goal=this.next=null;this.el.classList.add("wait");this.lost=0;const n=this.name,f=()=>{if(!this.on||n!==this.name)return;const u=url(n);u?this.v.src=u:setTimeout(f,200)};f()}
  unload(){if(!this.on)return;this.t0=this.v.duration?this.t:null;this.on=false;this.v.removeAttribute("src");this.v.load()}
  sync(){const v=this.v;if(this.on&&this.run&&!this.held&&this===front&&!document.hidden){if(v.paused)v.play().catch(()=>0)}else if(!v.paused)v.pause()}
  show(){const t=this.t;if(this.bar&&(document.activeElement!==this.bar||this.run))this.bar.value=t;this.v.setAttribute("aria-valuenow",Math.round(100*t))}
  /* changes to the small size when the computer drops pictures */
  watch(){if(small||window.PACK||this.v.paused||!this.v.getVideoPlaybackQuality)return;const q=this.v.getVideoPlaybackQuality();if(q.totalVideoFrames>45&&(q.droppedVideoFrames-this.lost)/q.totalVideoFrames>.15){small=true;for(const k in V){const w=V[k];if(w.on){w.unload();w.load()}}}}}
/* the rings, with the same controls as a video; without a graphics processor, the recorded videos take their place */
class Rings{
  constructor(el){this.el=el;this.box=el.closest("section");this.name=el.dataset.clip;this.run=!calm;this.v={paused:true,readyState:2};const c=el.querySelector("canvas");this.r=new Ring(c,()=>this.video());
    if(!this.r.ok)return;this.r.show(this.name,true);this.r.moved=()=>{if(this.v.paused)this.r.draw()};c.onkeydown=e=>{const d={ArrowLeft:-.12,ArrowRight:.12}[e.key];if(d){e.preventDefault();this.r.spin+=d;this.r.draw()}};addEventListener("resize",()=>{if(this.on&&this.v.paused&&!this.off)this.r.draw()});
    $$("[data-c]",this.box).forEach(b=>b.onclick=()=>this.go(b.dataset.c));this.mark()}
  video(){this.off=true;this.v.paused=true;this.el.innerHTML='<video muted loop playsinline disablepictureinpicture preload="auto" tabindex="0" role="slider" aria-label="Path of the pressure wave. One turn around the axis is one breath." aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></video>';this.el.dataset.clip=this.name;const w=V.ring=new View(this.el);if(front===this)front=w;if(this.on)w.load()}
  lab(){}show(){}watch(){}
  go(n){if(n===this.name)return;this.name=n;this.mark();this.r.show(n,calm);if(calm)this.r.draw();this.run=!calm;this.sync()}
  load(){this.on=true;if(!this.off)this.r.draw();this.sync()}
  unload(){this.on=false;this.sync();this.r.free()}
  sync(){const go=this.on&&!this.off&&!calm&&this===front&&!document.hidden;if(go&&this.v.paused){this.v.paused=false;const id=this.loop=(this.loop||0)+1;let l=0;const f=t=>{if(this.v.paused||id!==this.loop)return;requestAnimationFrame(f);if(l){this.r.pace(t-l);if(this.off)return;this.r.tick(Math.min(60,t-l))}l=t};requestAnimationFrame(f)}else if(!go)this.v.paused=true}}
Rings.prototype.mark=View.prototype.mark;
const V={};let front=null;$$(".view").forEach(e=>{const q=e.querySelector("canvas"),v=q?new Rings(e):new View(e);V[v.box.id]=v;if(q&&!v.r.ok)v.video()});
/* load near the screen, unload away from it, and play only the one nearest to the middle */
const near=new IntersectionObserver(L=>L.forEach(e=>{const v=V[e.target.closest("section").id];e.isIntersecting?v.load():v.unload()}),{rootMargin:"60% 0px"}),part={},mid=new IntersectionObserver(L=>{for(const e of L)part[e.target.closest("section").id]=e.intersectionRatio;let m=null;for(const k in part)if(part[k]>.05&&(!m||part[k]>part[m]+.05))m=k;front=m&&V[m];for(const k in V)V[k].sync()},{threshold:[0,.1,.25,.4,.55,.7,.85,1]});
$$(".view").forEach(e=>{near.observe(e);mid.observe(e)});document.addEventListener("visibilitychange",()=>{for(const k in V)V[k].sync()});
/* captioned demo */
const T=[["ring","ring_two",7,["血压中有一种约 10 秒一次的慢波，呼吸可以与它同步","Blood pressure carries a slow wave of about ten seconds, and breathing can lock it"]],["ring","ring_two",6,["转一圈是一次呼吸。路径两圈后闭合：两次呼吸对应一次慢波","One turn is one breath. The path closes after two turns: two breaths per wave"]],["ring","ring_three",7.5,["换一个呼吸频率，三圈后闭合：三次呼吸对应一次慢波","At another breathing rate, it closes after three turns: three breaths per wave"]],["ring","ring_open",7.5,["有些频率下，路径始终不闭合，逐渐铺满一个曲面","At some rates, the path never closes and covers a whole surface"]],["ring","ring_chaos",7.5,["呼吸非常慢时，还可能出现混沌","Very slow breathing can even bring chaos"]],
  ["loop","live_push",9,["节律从哪里来？反馈总是对几秒前的血压作出反应","Where does the rhythm come from? The feedback answers the pressure of a few seconds ago"]],["loop","live_short",9,["把延迟缩短，振荡就会消失","With a short delay, the oscillation dies out"]],["edges","bell",11,["移动工作点：靠近中心时振荡最大，越过两端后振荡消失","Move the operating point: the wave is largest near the center and vanishes beyond the two edges"]],
  ["gather","swarm_two",10,["几百个不同的起点一起呼吸，最后聚成两组","Hundreds of different starts breathe together and end up in two groups"]],["gather","swarm_three",10,["换一个频率，聚成三组","At another rate, they form three groups"]],["gather","swarm_open",8,["在锁相区之间，它们始终分散在一条闭合曲线上","Between the locked patterns, they stay spread along a closed curve"]]],U={zh:["上一段","暂停","下一段","English","退出","继续"],en:["Back","Pause","Next","中文","Close","Play"]};
let on=false,run=false,i=0,el=0,lang="en";const say=()=>{const u=U[lang];$("#bp").textContent=u[0];$("#bh").textContent=run?u[1]:u[5];$("#bn").textContent=u[2];$("#bl").textContent=u[3];$("#bx").textContent=u[4];$("#bc").textContent=T[i][3][lang==="zh"?0:1];$("#bar").lang=lang==="zh"?"zh-CN":"en"};
function scene(k){i=k;el=0;const[s,c]=T[i],v=V[s];if(v.name!==c||!v.on||!v.slide&&k!==1)v.go(c);v.run=true;v.lab();v.sync();const r=v.el.getBoundingClientRect(),b=$("#bar").offsetHeight;scrollTo({top:s==="ring"?0:scrollY+r.top+r.height/2-(innerHeight-b)/2-10,behavior:calm?"auto":"smooth"});say()}
function open(l){lang=l;on=run=true;$("#bar").hidden=false;scene(0)}function close(){on=run=false;$("#bar").hidden=true}
$$("[data-demo]").forEach(b=>b.onclick=()=>open(b.dataset.demo));$("#bx").onclick=close;$("#bh").onclick=()=>{run=!run;say()};$("#bn").onclick=()=>i<T.length-1?scene(i+1):close();$("#bp").onclick=()=>scene(Math.max(0,i-1));$("#bl").onclick=()=>{lang=lang==="zh"?"en":"zh";say()};
for(const e of["wheel","touchmove","pointerdown"])addEventListener(e,x=>{if(on&&run&&!x.target.closest("#bar,[data-demo]")){run=false;say()}},{passive:true});addEventListener("scroll",()=>document.documentElement.classList.toggle("past",scrollY>40),{passive:true});
let n=0;setInterval(()=>{if(document.hidden)return;if(front){if(!front.v.paused)front.show();if(++n%10===0)front.watch()}
  if(on&&run&&V[T[i][0]].v.readyState>1){el+=.1;if(el>=T[i][2]){i<T.length-1?scene(i+1):close()}}if(on)$("#bar i").style.setProperty("--p",(i+Math.min(1,el/T[i][2]))/T.length)},100);
const q=new URLSearchParams(location.search).get("demo")||document.documentElement.dataset.autoplay;if(q==="en"||q==="zh")open(q);window.__v={V,scene,open,get i(){return i}};
})();
