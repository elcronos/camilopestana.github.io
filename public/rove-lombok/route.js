/* Offline touring graph. Inputs and output coordinates are [longitude, latitude]. */
const Nav=(()=>{
  const xy=p=>Array.isArray(p)?p:[p.lng,p.lat], dist=(a,b)=>Math.hypot((a[0]-b[0])*110030,(a[1]-b[1])*111195);
  const db=new Map(),nodes=[];
  function node(p){
    const key=p.join();
    if(!db.has(key)){db.set(key,nodes.length);nodes.push({p,links:[]})}
    return db.get(key);
  }
  for(const [kind,one,points] of GEO.roads){
    let m=0;
    for(let i=1;i<points.length;i++)m+=dist(points[i-1],points[i]);
    const a=node(points[0]),b=node(points.at(-1)),cost=m*[1,1.1,1.23,1.4,1.85][kind];
    nodes[a].links.push({to:b,cost,points});
    if(!one)nodes[b].links.push({to:a,cost,points:[...points].reverse()});
  }
  function snap(p){
    let d=Infinity,id=-1;
    for(let i=0;i<nodes.length;i++){let dd=dist(p,nodes[i].p);if(dd<d){d=dd;id=i}}
    return {d,id}
  }
  function path(a,b){
    if(a===b)return [nodes[a].p];
    const costs=new Float64Array(nodes.length).fill(Infinity), prev=[],pq=[[0,a]];
    costs[a]=0;
    while(pq.length){
      const [c,id]=pq[0],last=pq.pop();
      if(id===b)break;
      if(pq.length){
        let i=0;
        while(i*2+1<pq.length){
          let j=i*2+1;
          if(j+1<pq.length && pq[j+1][0]<pq[j][0])j++;
          if(pq[j][0]>=last[0])break;
          pq[i]=pq[j];i=j;
        }
        pq[i]=last;
      }
      if(c>costs[id])continue;
      for(const edge of nodes[id].links){
        const n=edge.to,newCost=c+edge.cost;
        if(newCost>=costs[n])continue;
        costs[n]=newCost;prev[n]=[id,edge.points];
        let i=pq.length;
        while(i>0 && pq[(i-1)>>1][0]>newCost){pq[i]=pq[(i-1)>>1];i=(i-1)>>1}
        pq[i]=[newCost,n];
      }
    }
    if(!prev[b])return [];
    const parts=[];
    while(b!==a){const [p,points]=prev[b];parts.push(points.slice(1));b=p}
    return [nodes[a].p,...parts.reverse().flat()];
  }
  function closest(line,p){
    let best={d:Infinity,at:0},at=0;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
      const d=dist([a[0]+t*dx,a[1]+t*dy],p),len=dist(a,b);
      if(d<best.d)best={d,at:at+t*len};
      at+=len;
    }
    best.total=at;return best;
  }
  function island(p){
    const q=xy(p);return p.island || stories.some(x=>x.island && dist(xy(x),q)<x.radius*1.42)
  }
  function route(waypoints){
    const snapped=waypoints.map(p=>snap(xy(p)));
    if(waypoints.some(island))return {error:'The Gilis are separate islands. Use the live guide there, or plan a mainland drive to a harbour.'};
    if(snapped.some(n=>n.d>3500))return {error:'One point is too far from a mapped road. Pick a nearby town or try the live guide.'};
    let line=[xy(waypoints[0])];
    for(let i=1;i<snapped.length;i++){
      const part=path(snapped[i-1].id,snapped[i].id);
      if(!part.length)return {error:'No connected road was found. Try different endpoints.'};
      line.push(...part);
    }
    line.push(xy(waypoints.at(-1)));
    const total=closest(line,line[0]).total;
    if(total<60)return {error:'Choose a different destination to start your drive.'};
    const stops=stories.filter(x=>!x.island).map(s=>({s,...closest(line,xy(s))})).filter(v=>v.d<=v.s.radius).sort((a,b)=>a.at-b.at);
    return {line,total,stops,waypoints,remote:snapped.some(n=>n.d>650)};
  }
  return {xy,dist,route,closest,snap,island};
})();
if (typeof module!=='undefined') module.exports=Nav;
