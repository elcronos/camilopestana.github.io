function mapController(){
  const wrap=document.getElementById('map'),cv=document.getElementById('canvas'),layer=document.getElementById('pins'),ctx=cv.getContext('2d'),ratio=.9895;
  const mobile=()=>matchMedia('(max-width: 800px)').matches;
  let scope=null;let w=0,h=0,r=1,scale=0,base=0,cx=116.293,cy=-8.588,mode='all',selected='',current=null,active=null,route=null,raf=0,frame=0,following=false;
  const xy=Nav.xy,pt=p=>[w/2+(p[0]-cx)*scale*ratio,h/2+(cy-p[1])*scale];
  function rev(x,y){return [cx+(x-w/2)/(scale*ratio),cy-(y-h/2)/scale]}
  function redraw(){if(!raf)raf=requestAnimationFrame(draw)}
  const tiles=['elev','relief'].map(name=>{let img=new Image();img.onload=redraw;img.src=name+'.webp';return img});
  const roads=Array.from({length:5},()=>new Path2D());
  function path(points,shape=new Path2D(),closed=false){
    shape.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],points[i][1]);if(closed)shape.closePath();return shape
  }
  const coast=new Path2D(),lakes=new Path2D();
  for(const p of GEO.coast)path(p,coast,true);
  for(const p of GEO.lakes)path(p,lakes,true);
  for(const [k,,l] of GEO.roads)path(l,roads[k]);
  function pen(shape,width,col){ctx.strokeStyle=col;ctx.lineWidth=width/scale;ctx.stroke(shape)}
  function fill(shape,col){ctx.fillStyle=col;ctx.fill(shape)}
  function draw(){
    raf=0;if(!w||!h)return;
    const z=scale/base;
    ctx.setTransform(r,0,0,r,0,0);
    const ocean=ctx.createLinearGradient(0,0,w*.4,h);ocean.addColorStop(0,'#acdfee');ocean.addColorStop(.58,'#b5e9ed');ocean.addColorStop(1,'#99d8ec');
    ctx.fillStyle=ocean;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale*ratio,-scale);ctx.translate(-cx,-cy);
    ctx.lineCap='round';ctx.lineJoin='round';
    for(let i=4;i>=1;i--){pen(coast,i*13,'#e3fff51c');pen(coast,i*13+.9,'#e7fff922')}
    pen(coast,14,'#71ded565');pen(coast,7,'#91efeab0');pen(coast,3,'#fdffef');fill(coast,'#f3f3d8');
    ctx.save();ctx.clip(coast);
    for(let j=0;j<2;j++)if(tiles[j].naturalWidth){
      ctx.save();ctx.translate(115.8,-8.2);ctx.scale(1,-1);
      ctx.globalAlpha=j?.44:.92;if(j)ctx.globalCompositeOperation='multiply';
      ctx.drawImage(tiles[j],0,0,1,.8);ctx.restore()
    }
    ctx.restore();fill(lakes,'#83cedc');
    let strokeScale=Math.min(3.4,Math.max(.6,scale/1130)**.53);
    if(scale>1600)pen(roads[4],.6*strokeScale,'#ffffffb0');
    if(scale>610)pen(roads[3],.9*strokeScale,'#ffffffdc');
    for(let i=2;i>=0;i--){
      const line=[2.4,1.9,1.35][i]*strokeScale;
      pen(roads[i],line+.95,i>0?'#cbceb492':'#d7bf8eaa');
      pen(roads[i],line,i===0?'#fff1bf':'#fffffa');
    }
    if(route?.line){
      const p=path(route.line);
      pen(p,9,'#23343530');pen(p,7.6,'white');pen(p,4.6,'#fb5326');
    }
    ctx.restore();
    frame++;
    const small=mobile();
    const covered=[],written=new Set();
    function free(x,y,a,b,pad=4){
      return !covered.some(([X,Y,A,B])=>Math.abs(x-X)<a+A+pad && Math.abs(y-Y)<b+B+pad)
    }
    function label(txt,x,y,opts={}){
      if(written.has(txt))return false;
      const fs=opts.size||13;
      ctx.font=(opts.font||'650 '+fs+'px "DM", sans-serif');
      ctx.textAlign='center';ctx.textBaseline='middle';
      const a=ctx.measureText(txt).width/2;
      if(x-a<2||y<(small?54:8)||x+a>w-2||y>h-(small?44:25)||!free(x,y,a,fs*.56,4))return false;
      if(opts.stroke!==false){
        ctx.lineWidth=opts.halo||3;ctx.lineJoin='round';ctx.strokeStyle='#ffffffd9';ctx.strokeText(txt,x,y)
      }
      ctx.fillStyle=opts.col||'#304049';ctx.fillText(txt,x,y);
      written.add(txt);covered.push([x,y,a,fs*.55]);return true
    }
    if(small)covered.push([97,32,95,27],[w-60,32,55,27]);
    covered.push([w-92,h-(small?29:8),92,10]);
    covered.push([w-34,h/2,30,small?54:106]);
    const add=(id,point,html,cls,size,title)=>{
      let e=document.getElementById('pin-'+id);
      if(!e){e=document.createElement('button');e.id='pin-'+id;layer.append(e)}
      if(e.dataset.html!==html){e.innerHTML=html;e.dataset.html=html}
      e.className='pin '+cls;e.setAttribute('aria-label',title);e.title=title;e.style.width=e.style.height=size+'px';
      e.style.transform='translate3d('+Math.round(point[0]-size/2)+'px,'+Math.round(point[1]-size/2)+'px,0)';
      e.dataset.frame=frame;e.dataset.a='marker';e.dataset.val=id;
    }
    if(current){
      const [x,y]=pt(current);
      covered.push([x,y,12,12]);
      ctx.beginPath();ctx.arc(x,y,22,0,7);ctx.fillStyle='#2375ff36';ctx.fill();
      ctx.beginPath();ctx.arc(x,y,10,0,7);ctx.fillStyle='#166bff';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
    }
    const favs='senggigi kuta sembalun tetebatu gili-trawangan ampenan pink-beach senaru airport selong-belanak tanjung lembar labuhan-lombok bangko-bangko sekotong bangsal selong praya'.split(' ');
    const order=[selected,active?.id,...(route?.stops||[]).map(v=>v.s.id),...favs].filter(Boolean);
    const priority=s=>{let n=order.indexOf(s.id);return n<0?99:n};
    const marked=stories.filter(s=>!scope||scope.has(s.id)).sort((a,b)=>priority(a)-priority(b)),wanted=[];
    let nn=0;const focus=mode==='point'||mode==='route', tiny=w<530||h<470;
    if(route){
      route.waypoints.forEach((p,i)=>{if(p.id&&stories.some(s=>s.id===p.id))return;
        const [x,y]=pt(xy(p));ctx.fillStyle='#172f36';ctx.strokeStyle='white';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();ctx.stroke();covered.push([x,y,10,10])
      })
    }
    for(let s of marked){
      const [x,y]=pt(xy(s)); if(x<-26||y<-26||x>w+26||y>h+26)continue;
      const idx=route?.stops?.findIndex(z=>z.s===s)??-1;
      const sel=selected===s.id || active?.id===s.id;
      const targeted=idx>=0||sel;
      let size=targeted?(tiny?39:50):tiny?35:47;
      if(focus&&!targeted)size=12;
      else if(!sel&&(nn>(tiny?6:12)&&z<1.23||!free(x,y,size*.55,size*.55,small?6:12)))size=12;
      if(!sel && size<21&&!free(x,y,5,5,5))continue;
      if(!sel&&size>20&&!free(x,y,12,12))continue;
      if(!sel&&small&&y>h-47&&x>w-185)continue;
      if(size>21)nn++;
      let badge=idx>=0?'<b>'+(idx+1)+'</b>':'';
      add(s.id,[x,y],size<21?'':'<img src="./art/'+s.art+'.webp" alt="">'+badge,(size<21?'dot ':'')+(sel?'select ':idx>=0?'along ':''),size,s.name);
      covered.push([x,y,size/2,size/2]);
      if(size>20)wanted.push([s,x,y,size])
    }
    for(const el of [...layer.children])if(el.dataset.frame!=frame)el.remove();
    const shortnames={'ampenan':'Ampenan','senggigi':'Senggigi','airport':t('Lombok Airport'),'kuta':'Kuta','senaru':'Senaru','sembalun':'Sembalun','batu-bolong':'Batu Bolong','labuhan-lombok':'Labuhan','islamic-center':'Mataram','bangsal':'Bangsal'};
    for(const [s,x,y,size]of wanted){
      let txt=shortnames[s.id]||s.name,opts={size:tiny?12:14,halo:3.5,col:'#172f38'};
      if(!label(txt,x,y+size/2+15,opts))label(txt,x,y-size/2-15,opts)
    }
    for(const [lng,lat,title,cls] of [
      [116.457,-8.405,'Mt Rinjani',2],[116.10685,-8.58377,'Mataram',1],[116.27306,-8.70778,'Praya',1],[116.530434,-8.646535,'Selong',1],[116.053,-8.348,'Gili Islands',1],
      [116.28,-8.885,'Kuta',1],[116.045,-8.493,'Senggigi',1],[116.304,-8.548,'L O M B O K',3],[116.1584,-8.3554,'Tanjung',1],
      [116.17,-8.242,'B A L I   S E A',4],[115.928,-8.541,'Lombok Strait',4],[116.456,-8.978,'Indian Ocean',4],[116.0723,-8.5703,'Ampenan',0],[116.34591,-8.63131,'Kopang',0],[116.4515,-8.63179,'Sikur',0],[116.427,-8.2666,'Bayan',0],[116.1541,-8.63514,'Kediri',0],[116.48058,-8.78762,'Jerowaru',0],[116.16202,-8.87228,'Selong Belanak',0],[116.2044,-8.595,'Narmada',0],[116.24054,-8.74374,'Penujak',0],[116.2935,-8.80478,'Sengkol',0],[116.10255,-8.40401,'Pemenang',0]
    ]){
      if((cls===3&&z>1.55)||(!cls&&scale<1400))continue;
      const [x,y]=pt([lng,lat]);
      label(t(title),x,y,cls===4?{font:'italic 15px Georgia',col:'#397e96',stroke:false}:cls===3?{col:'#526e4b',size:tiny?13:18,halo:2}:cls===2?{col:'#264e40',size:13}:{size:cls===1?14:12,col:cls===1?'#314039':'#52605b'});
    }
    if(scale>2000){
      let budget=scale>8500?30:18;
      for(const [n,lo,la,ty] of PLACES){
        if(!budget)break;
        if(scale<8000&&!['Town','Village','City'].includes(ty))continue;
        const [x,y]=pt([lo,la]);if(x<0||y<0||x>w||y>h)continue;
        if(free(x,y,47,21,15)&&label(n,x,y,{col:'#46564e',size:12}))budget--;
      }
    }
    const km=[.05,.1,.2,.5,1,2,5,10,20].filter(k=>k*scale/111<74).at(-1)||.05;
    const scaleBar=document.getElementById('scale');scaleBar.style.width=km*scale/111+'px';scaleBar.textContent=km>=1?km+' km':km*1000+' m';
  }
  function limit(){
    scale=Math.max(base*.78,Math.min(scale,29000));
    cx=Math.max(115.79,Math.min(116.798,cx));cy=Math.min(-8.168,Math.max(-9.04,cy));
  }
  function fit(){
    if(!w||!h)return;
    if(mode==='all'){cx=116.286;cy=-8.59;scale=base}
    if(mode==='point'&&active){[cx,cy]=xy(active);scale=Math.max(base*1.6,Math.min(w,h)*6.5)}
    if(mode==='gps'&&current){[cx,cy]=current;scale=Math.max(base*1.9,Math.min(w,h)*7.6)}
    if(mode==='route'&&route?.line){
      const x=route.line.map(v=>v[0]),y=route.line.map(v=>v[1]),x1=Math.min(...x),x2=Math.max(...x),y1=Math.min(...y),y2=Math.max(...y);
      cx=(x1+x2)/2;cy=(y1+y2)/2;
      scale=Math.min(Math.max(100,w-120)/Math.max(.06,(x2-x1)*ratio), Math.max(100,h-(mobile()?156:150))/Math.max(.06,y2-y1));
    }
    if(mobile()&&mode!=='free')cy+=(mode==='all'?9:10)/scale;
    limit();redraw();
  }
  function set(m,options={}){
    mode=m;scope=options.scope||null;route=options.route||null;active=options.active||null;selected=options.selected||'';
    following=m==='gps';fit()
  }
  function zoom(f,x=w/2,y=h/2){
    const before=rev(x,y);scale*=f;limit();const after=rev(x,y);cx+=before[0]-after[0];cy+=before[1]-after[1];
    mode='free';following=false;limit();redraw()
  }
  const ptr=new Map();let moved=false;
  function diff(){const [a,b]=[...ptr.values()];return b?Math.hypot(...a.map((q,i)=>q-b[i])):0}
  wrap.addEventListener('pointerdown',e=>{
    if(e.target.closest('button:not(.pin),a'))return;
    if(!ptr.size)moved=false;
    ptr.set(e.pointerId,[e.clientX,e.clientY]);if(!e.target.closest('.pin'))wrap.setPointerCapture(e.pointerId)
  });
  wrap.addEventListener('pointermove',e=>{
    const p=ptr.get(e.pointerId);if(!p)return;
    const old=diff(),dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);
    if(Math.hypot(dx,dy)>1.4){moved=true;if(!wrap.hasPointerCapture(e.pointerId))wrap.setPointerCapture(e.pointerId)}
    if(old>0){const b=wrap.getBoundingClientRect();zoom(diff()/old,e.clientX-b.left,e.clientY-b.top)}
    else if(moved){cx-=dx/(scale*ratio);cy+=dy/scale;mode='free';following=false;limit();redraw()}
  });
  wrap.addEventListener('pointerup',e=>{
    if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);
    if(!moved&&!ptr.size&&window.mapTap&&!e.target.closest('.pin')){const b=wrap.getBoundingClientRect();window.mapTap(rev(e.clientX-b.left,e.clientY-b.top))}
  });
  for(let type of ['pointercancel','lostpointercapture'])wrap.addEventListener(type,e=>ptr.delete(e.pointerId));
  wrap.addEventListener('wheel',e=>{e.preventDefault();const b=wrap.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-b.left,e.clientY-b.top)},{passive:false});
  new ResizeObserver(()=>{
    w=wrap.clientWidth;h=wrap.clientHeight;r=Math.min(window.devicePixelRatio||1,2.5);
    cv.width=Math.round(w*r);cv.height=Math.round(h*r);base=Math.max(100,Math.min((w-(mobile()?29:78))/.94,(h-(mobile()?87:94))/.755));
    fit()
  }).observe(wrap);
  document.fonts.ready.then(redraw);
  return {set,zoom,showOnly:s=>{scope=s;redraw()},center:()=>[cx,cy],spot:id=>{selected=id;redraw()},redraw,gps:p=>{current=p;if(following&&p)fit();else redraw()},follow:()=>{following=true;mode='gps';fit()}};
}
