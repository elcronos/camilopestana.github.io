'use strict';
const $=id=>document.getElementById(id);
const previews=[...document.querySelectorAll('.strip button')];
const renders=[...document.querySelectorAll('#scene img')];
let selected=0;
function select(i){
  selected=(i+previews.length)%previews.length;
  previews.forEach((button,index)=>{
    button.setAttribute('aria-pressed',String(selected===index));
    renders[index].classList.toggle('visible',selected===index);
  });
  $('viewName').textContent=previews[selected].getAttribute('aria-label');
  $('number').textContent=String(selected+1).padStart(2,'0');
}
previews.forEach((button,i)=>button.onclick=()=>select(i));
$('prev').onclick=()=>select(selected-1);
$('next').onclick=()=>select(selected+1);
document.addEventListener('keydown',event=>{
  if(document.querySelector('dialog[open]') || event.metaKey || event.altKey || event.ctrlKey)return;
  if(['ArrowLeft','ArrowRight'].includes(event.key)){
    event.preventDefault();
    select(selected+(event.key==='ArrowLeft'?-1:1));
    if(previews.includes(document.activeElement))previews[selected].focus();
  }
});
let start;
document.querySelector('main').addEventListener('touchstart',e=>{
  start=e.touches.length===1 && !e.target.closest('button')?e.touches[0]:null;
},{passive:true});
document.querySelector('main').addEventListener('touchend',e=>{
  if(!start)return;
  const dx=e.changedTouches[0].clientX-start.clientX;
  const dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*2)select(selected+(dx>0?-1:1));
  start=null;
},{passive:true});
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
document.querySelectorAll('.panel').forEach(dialog=>{
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)dialog.close();
  });
});
$('details').onclick=()=>$('notes').showModal();
$('download').onclick=()=>$('downloads').showModal();
const media=$('media'),stage=$('stage');
let frame=null,deadline;
function clearScreen(){
  window.clearTimeout(deadline);
  frame=null;
  stage.querySelector('video')?.pause();
  stage.replaceChildren();
  $('wait').hidden=true;
  $('fallback').hidden=true;
}
media.addEventListener('close',clearScreen);
function fallback(){
  clearScreen();
  $('fallback').hidden=false;
  $('retryVideo').focus();
}
function startTour(){
  clearScreen();
  const video=document.createElement('video');
  video.controls=true;
  video.playsInline=true;
  video.autoplay=true;
  video.muted=true;
  video.poster='deck.jpg';
  video.setAttribute('aria-label','Poolside rendered camera tour');
  video.src='Poolside-Tour.mp4';
  if(!media.open)media.showModal();
  stage.append(video);
  video.play().catch(()=>{video.controls=true});
}
$('retryVideo').onclick=$('tour').onclick=startTour;
const params=new URLSearchParams(location.search);
function explore(){
  clearScreen();
  $('wait').hidden=false;
  media.showModal();
  frame=document.createElement('iframe');
  frame.title='Poolside · Walk the deck';
  frame.allowFullscreen=true;
  const scene=new URLSearchParams({walk:'2',view:previews[selected].dataset.key});
  if(params.get('cpu')==='1')scene.set('cpu','1');
  frame.src='Explore.html?'+scene;
  frame.onerror=fallback;
  stage.append(frame);
  deadline=window.setTimeout(fallback,75000);
}
$('notesExplore').onclick=()=>{$('notes').close();explore()};
$('explore').onclick=explore;
window.addEventListener('message',event=>{
  if(!frame || frame.contentWindow!==event.source || event.origin!==location.origin)return;
  switch(event.data){
    case 'poolside:ready':
      window.clearTimeout(deadline);
      $('wait').hidden=true;
      frame.focus();
      break;
    case 'poolside:close':media.close();break;
    case 'poolside:error':fallback();break;
  }
});
const fullFiles=[...document.querySelectorAll('[data-file]')];
let model,saveUrl,working=false,release;
const update=(fraction,message)=>{
  $('progress').value=fraction;
  $('progressLabel').textContent=message;
};
function expireCache(){
  if(working)return;
  model=null;
  if(saveUrl)URL.revokeObjectURL(saveUrl);
  saveUrl=null;
  $('save').hidden=true;
  $('save').removeAttribute('href');
  $('progressLabel').textContent='Full files are rebuilt from a 78 MB archive. A desktop browser works best.';
}
function scheduleRelease(){
  clearTimeout(release);
  if(!$('downloads').open&&!working)release=setTimeout(expireCache,60000);
}
$('downloads').addEventListener('close',scheduleRelease);
$('download').addEventListener('click',()=>clearTimeout(release));
async function restore(ext){
  if(working)return;
  working=true;
  fullFiles.forEach(b=>b.disabled=true);
  $('progress').hidden=false;
  $('save').hidden=true;
  const isPage=ext==='html', first=isPage ? .79 : 1;
  update(0,'Preparing the archive…');
  try{
    if(!model)model=await window.restorePoolside('archive/',(fraction,message)=>update(fraction*first,message));
    let blob=model;
    if(isPage){
      update(first,'Building full viewer…');
      blob=await window.buildPoolsideHTML(model,(fraction,message)=>update(first+(1-first)*fraction,message));
    }
    if(saveUrl)URL.revokeObjectURL(saveUrl);
    saveUrl=URL.createObjectURL(blob);
    const name='Poolside.'+ext;
    $('save').href=saveUrl;
    $('save').download=name;
    $('save').textContent='Save '+name;
    $('save').hidden=false;
    update(1,'File verified. Save your copy below.');
    if($('downloads').open)$('save').focus();
  }catch(error){
    update(0,error.message || 'Unable to assemble the file. Please retry on a desktop browser.');
  }finally{
    working=false;
    $('progress').hidden=true;
    fullFiles.forEach(b=>b.disabled=false);
    scheduleRelease();
  }
}
fullFiles.forEach(button=>button.onclick=()=>restore(button.dataset.file));
if(params.has('walk') || location.hash==='#walk')explore();
