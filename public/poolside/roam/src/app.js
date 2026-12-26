import * as T from 'three';
import {buildScene} from './scene.js';
import {exportPLY} from './ply.js';
import {makeSoftware} from './software.js';
import {spots,home,follow,move,clamp,rad,duration} from './walk.js';

const $=id=>document.getElementById(id), args=new URLSearchParams(location.search);
const p={},camera=new T.PerspectiveCamera(56,1,.038,730);
let canvas=$('viewport'),render,software,world,dirty=true,playing=false,time=0,last=0,painted=0;
let width,height,zoom=1,running=true,slow=false,fence=null;
const keys=new Set(),buttons=new Map(),fingers=new Map();
function setPose([x,z,yaw,pitch]){Object.assign(p,{x,z,yaw,pitch});dirty=true}
function place(){
 camera.position.set(p.x,1.54-Math.max(0,p.x-15.49)*.163,p.z);
 camera.rotation.set(p.pitch*rad,-p.yaw*rad,0,'YXZ');camera.updateMatrixWorld();
 $('marker').setAttribute('transform','translate('+p.x+' '+p.z+') rotate('+p.yaw+')');
 for(const k of ['x','z','yaw'])document.body.dataset[k]=p[k].toFixed(3);
}
function resize(){
 width=canvas.clientWidth||innerWidth;height=canvas.clientHeight||innerHeight;
 const a=width/height,dpr=Math.min(devicePixelRatio||1,2,Math.sqrt((slow?360000:885000)/(width*height)));
 camera.aspect=a;camera.fov=clamp(56+(1.45-a)*18,49,76)/zoom;
 camera.updateProjectionMatrix();
 if(render)render.setSize(Math.round(width*dpr),Math.round(height*dpr),false);
 dirty=true;
}
function cpu(){
 const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;
 render?.dispose();render=null;fence=null;
 software=makeSoftware(canvas,world.scene,world.kit);
 document.body.dataset.renderer='cpu';resize();
}
function paint(now){
 place();
 if(render){
  try{
   if(render.shadowMap.needsUpdate)render.render(world.scene,camera);
   world.update(render,camera,now*.001);
   render.render(world.scene,camera);
   const gl=render.getContext();
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  }catch(e){console.warn(e);cpu()}
 }
 if(software)software(camera,now*.001);
 dirty=false;painted=now;
}
function walkLabel(){
 $('label').textContent=playing?'Pause walk':time>0?'Resume':'Auto walk';
 $('play').setAttribute('d',playing?'M2 1H6V15H2ZM10 1H14V15H10Z':'M3 1L15 8 3 15Z');
}
function interact(){
 if(playing||time){playing=false;time=0;walkLabel()}
 $('hint').style.opacity='0';
}
function clear(){
 fingers.clear();keys.clear();
 for(const b of buttons.values())b.el.classList.remove('pressed');
 buttons.clear();
}
function toggle(){
 clear();playing=!playing;last=performance.now();
 if(playing){setPose(follow(time));$('hint').style.opacity='0'}
 walkLabel();
}
function reset(){clear();interact();setPose(home);zoom=1;resize()}
function tick(now){
 const dt=clamp((now-last)/1000,0,.55);last=now;
 if(playing){
  time+=dt;
  if(time>=duration){time=0;playing=false;walkLabel()}
  setPose(follow(time));return;
 }
 if(!keys.size&&!buttons.size)return;
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let front=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),side=held('KeyD')-held('KeyA');
 for(const b of buttons.values()){
  front+=b.f;side+=b.s;b.elapsed+=dt;
 }
 p.yaw+=(held('ArrowRight')-held('ArrowLeft'))*88*dt;
 const scale=dt*(keys.has('ShiftLeft')?4.2:2.45)/Math.max(1,Math.hypot(front,side));
 move(p,front*scale,side*scale);dirty=true;
}
function frame(){
 if(!running)return;
 const now=performance.now();
 if(!document.hidden&&!document.querySelector('dialog[open]')){
  tick(now);
  // Bound the number of in-flight frames on slow GPUs. Keep sampling
  // input while a prior frame finishes, then draw the latest pose.
  if(fence&&render){
   const gl=render.getContext();
   const state=gl.clientWaitSync(fence,0,0);
   if(state!==gl.TIMEOUT_EXPIRED||now-painted>2000){gl.deleteSync(fence);fence=null}
  }
  if(!fence&&(dirty||(render&&!slow&&now-painted>=56)))paint(now);
 }else last=now;
 requestAnimationFrame(frame);
}
function bind(){
 let handledTouch=-Infinity;
 // A dialog opened on pointerup can receive the same gesture's click on
 // its backdrop. Consume only that follow-up, even if its target changed.
 window.addEventListener('click',e=>{
  if(performance.now()-handledTouch<750&&(e.detail>0||e.pointerType==='touch')){
   e.preventDefault();e.stopImmediatePropagation();handledTouch=-Infinity;
  }
 },true);
 const press=(e)=>{
  handledTouch=-Infinity;
  if(e.button!==0||document.querySelector('dialog[open]'))return;
  const el=e.target.closest('[data-dir]');
  if(!el&&e.target!==canvas)return;
  e.preventDefault();interact();tick(performance.now());
  try{e.target.setPointerCapture(e.pointerId)}catch{}
  if(el){
   const [f,s]=el.dataset.dir.split(',').map(Number);
   buttons.set(e.pointerId,{el,f,s,elapsed:0});el.classList.add('pressed');
  }else fingers.set(e.pointerId,[e.clientX,e.clientY]);
 };
 const drag=e=>{
  const pt=fingers.get(e.pointerId);if(!pt)return;
  const x=e.clientX,y=e.clientY,dx=x-pt[0],dy=y-pt[1];
  const look=e.pointerType==='mouse'||buttons.size||fingers.size>1;
  const scale=fingers.size>1?.5:1;
  p.yaw-=dx*scale*139/width;
  if(look)p.pitch=clamp(p.pitch+dy*scale*103/height,-78,75);
  else move(p,-dy*10/height,0);
  pt[0]=x;pt[1]=y;dirty=true;
 };
 const end=e=>{
  if(e.type==='pointerup'&&fingers.has(e.pointerId))drag(e);
  fingers.delete(e.pointerId);
  const b=buttons.get(e.pointerId);if(!b)return;
  tick(performance.now());buttons.delete(e.pointerId);b.el.classList.remove('pressed');
  if(e.type==='pointerup'){
   const step=Math.max(0,(b.f?1.12:.62)-b.elapsed*2.45);move(p,b.f*step,b.s*step);dirty=true;
  }
 };
 window.addEventListener('pointerdown',press,{passive:false});
 window.addEventListener('pointermove',drag);
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(ev,end);
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{clear();last=performance.now();dirty=true});
 window.addEventListener('resize',resize);
 window.addEventListener('contextmenu',e=>{if(e.target===canvas||e.target.closest('#pad'))e.preventDefault()});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
  if(e.code==='KeyR'){reset();return}
  if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','ShiftLeft'].includes(e.code))return;
  e.preventDefault();interact();tick(performance.now());keys.add(e.code);
 });
 window.addEventListener('keyup',e=>{if(keys.has(e.code)){tick(performance.now());keys.delete(e.code)}});
 window.addEventListener('wheel',e=>{
  if(e.target!==canvas)return;e.preventDefault();interact();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.86,1.75);resize();
 },{passive:false});
 for(const b of document.querySelectorAll('[data-dir]'))b.onclick=e=>{
  if(e.detail===0&&!e.pointerType){interact();const [f,s]=b.dataset.dir.split(',').map(Number);move(p,f*1.12,s*.62);dirty=true}
 };
 // Some touch engines omit a synthesized click after a drag or a rotation.
 // Activate on a matching touch release and de-duplicate its follow-up click.
 function activate(id,action){
  const b=$(id);
  let touch=null;
  b.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch')return;
   touch=e.pointerId;
   try{b.setPointerCapture(touch)}catch{}
  });
  b.addEventListener('pointercancel',()=>touch=null);
  b.addEventListener('pointerup',e=>{
   if(e.pointerId!==touch)return;
   touch=null;handledTouch=performance.now();
   const box=b.getBoundingClientRect();
   if(e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom)action();
  });
  b.onclick=action;
 }
 activate('tour',toggle);activate('home',reset);
 activate('reverse',()=>{clear();interact();p.yaw+=180;dirty=true});
 const open=d=>{clear();playing=false;walkLabel();$(d).showModal()};
 activate('map',()=>open('places'));activate('info',()=>open('help'));
 for(const d of document.querySelectorAll('dialog')){
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d&&(e.clientX<d.offsetLeft||e.clientX>d.offsetLeft+d.offsetWidth||e.clientY<d.offsetTop||e.clientY>d.offsetTop+d.offsetHeight))d.close()};
  d.onclose=()=>{last=performance.now();dirty=true};
 }
 for(const [name,pose] of Object.entries(spots)){
  const b=document.createElement('button');b.textContent=name;$('points').append(b);
  b.onclick=()=>{reset();setPose(pose);$('places').close()};
 }
 $('ply').onclick=async()=>{
  const b=$('ply');b.disabled=true;
  try{
   const blob=await exportPLY(world.scene,world.kit,u=>b.textContent='Sampling surfaces · '+Math.round(100*u)+'%');
   $('save').href=URL.createObjectURL(blob);$('save').hidden=false;b.hidden=true;
   $('status').textContent='Ready to save · '+(blob.size/1e6).toFixed(1)+' MB · Binary PLY · Y up';
  }catch(e){
   console.error(e);b.disabled=false;b.textContent='Try again';
   $('status').textContent='Could not build the PLY. Close other tabs or use a desktop browser.';
  }
 };
 if(location.protocol==='file:')$('offline').hidden=true;
 else $('offline').href=new URL('index.html',location.href);
}
async function init(){
 world=await buildScene(n=>$('progress').value=n);
 delete window.embedded;
 $('message').textContent='Opening the deck…';
 await new Promise(r=>requestAnimationFrame(r));
 setPose(home);
 try{
  const gl=args.get('cpu')!=='1'&&canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true});
  if(!gl)cpu();
  else{
   const info=gl.getExtension('WEBGL_debug_renderer_info');
   slow=!!(info&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
   render=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false,preserveDrawingBuffer:true});
   Object.assign(render.shadowMap,{enabled:true,type:T.PCFSoftShadowMap,autoUpdate:false,needsUpdate:true});
   document.body.dataset.renderer='webgl2';
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(render){clear();cpu()}},{once:true});
  }
 }catch(e){console.warn(e);cpu()}
 resize();paint(performance.now());bind();$('loading').hidden=true;
 document.body.dataset.ready='1';last=performance.now();
 if(args.get('tour')==='1')toggle();
 if(args.get('view')&&Object.hasOwn(spots,args.get('view')))setPose(spots[args.get('view')]);
 if(args.get('model')==='1')$('info').click();
 if(!navigator.maxTouchPoints&&matchMedia('(pointer:fine)').matches)$('hint').textContent='W A S D to walk · Drag to look around';
 setTimeout(()=>$('hint').style.opacity='0',6900);
 requestAnimationFrame(frame);
}
init().catch(e=>{
 running=false;console.error(e);
 $('message').innerHTML='Could not load the scene. <a href="?cpu=1">Open the lighter version</a>';
});
