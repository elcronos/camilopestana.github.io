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
  $('scrub').hidden=true;
  stage.classList.remove('track');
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
// Rendered frame scrubbing preserves the camera path on devices without WebGL 2.
function renderedViews(){
  clearScreen();
  const seek=$('trackRange'), play=$('trackPlay'), shade=$('trackDepth');
  const source=previews[selected].dataset.key;
  let at={deck:205,fountain:103,coast:349,depth:205}[source];
  let depth=source==='depth',drag=null,video;
  $('scrub').hidden=false;
  stage.classList.add('track');
  function setFrame(pos){
    at=Math.max(0,Math.min(494,Math.round(pos)));
    seek.value=at;
    if(video.readyState>0)video.currentTime=at/30;
  }
  function pause(){
    video.pause();
    play.textContent='Tour';
  }
  function toggle(){
    if(video.paused){
      if(at>=493)setFrame(0);
      video.play().catch(pause);
    }else pause();
  }
  function change(){
    if(video)video.pause();
    const v=video=document.createElement('video');
    v.playsInline=true;
    v.muted=true;
    v.preload='auto';
    v.poster=depth?'depth.jpg':(source==='depth'?'deck.jpg':source+'.jpg');
    v.setAttribute('aria-label',depth?'Pre-rendered relative depth':'Pre-rendered colour view');
    v.onloadedmetadata=()=>{if(video===v)setFrame(at)};
    v.onplay=()=>play.textContent='Pause';
    v.onended=()=>{pause();seek.value=at=494};
    v.ontimeupdate=()=>{if(!v.paused&&v===video)seek.value=at=Math.min(494,Math.round(v.currentTime*30))};
    v.onerror=()=>{if(v.isConnected&&v===video)fallback()};
    v.src=depth?'depth.mp4':'Poolside-Tour.mp4';
    stage.replaceChildren(v);
    shade.textContent=depth?'Colour':'Depth';
    shade.setAttribute('aria-pressed',String(depth));
    play.textContent='Tour';
    v.onpointerdown=e=>{
      pause();
      drag=[e.clientX,at];
      v.setPointerCapture(e.pointerId);
    };
    v.onpointermove=e=>{if(drag)setFrame(drag[1]-(e.clientX-drag[0])*450/v.clientWidth)};
    v.onpointerup=v.onpointercancel=()=>drag=null;
  }
  play.onclick=toggle;
  seek.oninput=()=>{pause();setFrame(+seek.value)};
  shade.onclick=()=>{depth=!depth;change()};
  change();
  seek.focus();
}
document.addEventListener('keydown',e=>{
  if($('scrub').hidden||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key.toLowerCase()==='d')$('trackDepth').click();
  if(e.code==='Space' && e.target.tagName!=='BUTTON'){e.preventDefault();$('trackPlay').click()}
});
function explore(){
  clearScreen();
  $('wait').hidden=false;
  media.showModal();
  if(!window.WebGL2RenderingContext || !window.DecompressionStream){
    renderedViews();
    return;
  }
  frame=document.createElement('iframe');
  frame.title='Poolside · Interactive Gaussian scene';
  frame.allowFullscreen=true;
  frame.src='Explore.html';
  frame.onerror=renderedViews;
  stage.append(frame);
  deadline=window.setTimeout(renderedViews,75000);
}
$('notesExplore').onclick=()=>{$('notes').close();explore()};
$('explore').onclick=explore;
window.addEventListener('message',event=>{
  if(!frame || frame.contentWindow!==event.source || event.origin!==location.origin)return;
  switch(event.data){
    case 'poolside:ready':
      window.clearTimeout(deadline);
      $('wait').hidden=true;
      frame.contentWindow.postMessage('poolside:'+previews[selected].dataset.key,location.origin);
      frame.focus();
      break;
    case 'poolside:close':media.close();break;
    case 'poolside:error':renderedViews();break;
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
