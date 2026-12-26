import * as THREE from 'three';

// Furniture dimensions in metres. Local Y points up, X runs along a lounger.
// Keep the small pieces grouped by material so bevels and welting do not
// introduce one draw call per board, hinge or stitch.
export function addFurniture(scene, kit) {
  const { PI, cos, sin, abs, min, max } = Math;
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const up = v(0, 1, 0);
  const cross = (a,b) => v(0,0,0).crossVectors(a,b);
  const frame = new THREE.Matrix4();
  const bins = new Map();
  const mat = (name,color,roughness,props={}) => kit.mat(name,{ color, roughness, vertexColors:true, ...props });
  const oak = [0xb9744b, 0xc17e52, 0xb26a42, 0xbf7950].map(c=>mat('teak',c,.49));
  const heart = mat('teak',0x8e4e30,.53);
  const trim = mat('teak',0x713a24,.55);
  const linen = [0xefd9b9,0xf4debf,0xeed8bb].map(c=>mat('canvas',c,.93));
  const welt = mat('canvas',0xd6b895,.89);
  const fly = mat('canvas',0xffe6ca,.94,{side:THREE.DoubleSide});
  const hem = mat('canvas',0xf2d3ac,.94,{side:THREE.DoubleSide});
  const iron = new THREE.MeshStandardMaterial({vertexColors:true,color:0x433d39,metalness:.42,roughness:.45});
  const brass = new THREE.MeshStandardMaterial({vertexColors:true,color:0xd4aa69,metalness:.51,roughness:.38});
  let seed=765;
  function rand() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const board = () => oak[Math.floor(rand()*oak.length)];
  function place(x,y,z,yaw,rotate=0) {
    frame.makeRotationY(yaw);
    if(rotate) frame.multiply(new THREE.Matrix4().makeRotationZ(rotate));
    frame.setPosition(x,y,z);
  }
  function batch(material) {
    if(!bins.has(material)) bins.set(material,{p:[],uv:[],c:[],i:[]});
    return bins.get(material);
  }
  function vertex(buf,p,u,w,occlusion=1) {
    const q=p.clone().applyMatrix4(frame);
    buf.p.push(q.x,q.y,q.z);
    buf.uv.push(u,w);
    // Low-level contact darkening for the floor and under-seat joints.
    let shade=occlusion*(.65+.35*min(1,max(0,q.y)*4.6));
    if(q.y<.37 && q.z< -4.46) shade*=.83;
    buf.c.push(shade,shade,shade);
    return buf.p.length/3-1;
  }
  function quad(buf,a,b,c,d) { buf.i.push(a,b,c,a,c,d); }
  function connect(buf,a,b) {
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      quad(buf,a[j],a[k],b[k],b[j]);
    }
  }
  function axes(a,b) {
    const x=b.clone().sub(a).normalize();
    const z=cross(x,abs(x.y)<.999?up:v(-1,0,0)).normalize();
    return [x,cross(z,x),z];
  }

  // Cut the twelve edges of a board and fill the eight exposed corners.
  // Map the timber grain along each individual board even on sloping braces.
  function bar(mat,a,b,height,width,bevel=.003) {
    const buf=batch(mat), basis=axes(a,b), half=[a.distanceTo(b)/2,height/2,width/2];
    const r=min(bevel,.48*min(...half)), origin=a.clone().lerp(b,.5);
    const U=rand(),V=rand();
    function point(axis,s) {
      return s.map((t,j)=>t*(half[j]-(axis===j?0:r)));
    }
    function face(points,normal,cap=false) {
      const [a,b,c]=points.map(p=>v(...p));
      if(cross(b.sub(a),c.sub(a)).dot(normal)<0)points.reverse();
      const ids=points.map(([x,y,z])=>{
        const p=origin.clone().addScaledVector(basis[0],x).addScaledVector(basis[1],y).addScaledVector(basis[2],z);
        const gap=height===.033 && normal.y<1;
        return vertex(buf,p,U+(cap?y:x),V+(cap?z:y+z),gap ? .31 : (cap ? .86 : 1));
      });
      for(let i=2;i<ids.length;i++)buf.i.push(ids[0],ids[i-1],ids[i]);
    }
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3;
      for(const side of [-1,1]) {
        const s=[0,0,0];s[i]=side;
        const normal=v(...s);
        face([[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,t])=>{
          s[j]=u;s[k]=t;return point(i,s);
        }),normal,i===0);
        for(const t of [-1,1]){
          s[j]=t;s[k]=0;
          const tilt=v(...s);
          s[k]=1;
          const p=point(i,s),q=point(j,s);
          s[k]=-1;
          face([p,q,point(j,s),point(i,s)],tilt);
        }
      }
    }
    for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]) {
      const s=[x,y,z];face([point(0,s),point(1,s),point(2,s)],v(...s));
    }
  }

  // A cylinder or frustum with independent cap normals.
  function pin(mat,a,b,r,end=r,n=10,caps=true) {
    const buf=batch(mat), [,y,z]=axes(a,b), h=a.distanceTo(b), A=[],B=[];
    for(let i=0;i<=n;i++){
      const angle=i*2*PI/n,dir=y.clone().multiplyScalar(cos(angle)).addScaledVector(z,sin(angle));
      A.push(vertex(buf,a.clone().addScaledVector(dir,r),0,r*angle));
      B.push(vertex(buf,b.clone().addScaledVector(dir,end),h,end*angle));
      if(i)quad(buf,A[i-1],A[i],B[i],B[i-1]);
    }
    if(!caps)return;
    for(const [p,w,flip] of [[a,r,true],[b,end,false]]) {
      const circle=[];
      for(let j=0;j<n;j++){
        const f=(flip?-1:1)*2*PI*j/n;
        const pos=p.clone().addScaledVector(y,w*cos(f)).addScaledVector(z,w*sin(f));
        circle.push(vertex(buf,pos,w*cos(f),w*sin(f)));
        if(j>=2)buf.i.push(circle[0],circle[j-1],circle[j]);
      }
    }
  }
  function xbar(material,x0,x1,y,z,h,w,r) {bar(material,v(x0,y,z),v(x1,y,z),h,w,r);}
  function zbar(material,z0,z1,y,x,h,w,r) {bar(material,v(x,y,z0),v(x,y,z1),h,w,r);}
  function post(material,x,z,y0,y1,w,d,r) {bar(material,v(x,y0,z),v(x,y1,z),w,d,r);}
  function disc(material,x,z,y0,y1,r0,r1=r0,n=16) {pin(material,v(x,y0,z),v(x,y1,z),r0,r1,n);}

  function table(tx,tz,yaw) {
    place(tx,0,tz,yaw);
    const y=.744;
    // Alternating grain in the four removable slatted panels.
    for(const s of [-1,1]){
      xbar(board(),-.47,.47,y,s*.437,.039,.066);
      zbar(board(),-.404,.404,y,s*.437,.039,.066);
      zbar(board(),-.402,.402,.701,s*.298,.049,.037);
    }
    xbar(oak[0],-.404,.404,y,0,.038,.043);
    for(const s of [-1,1]) zbar(oak[1],s*.022,s*.404,y,0,.038,.043);
    for(const h of [-1,1])for(const s of [-1,1]){
      const span=.38/6;
      for(let i=0;i<6;i++){
        const u=(.023+(i+.5)*span)*s;
        const y0=y-.0015+rand()*.0007;
        if(h>0)xbar(board(),h*s*.023,h*s*.402,y0,u,.033,span-.0038,.0013);
        else zbar(board(),h*s*.023,h*s*.402,y0,u,.033,span-.0038,.0013);
      }
    }
    for(const s of [-1,1]){
      for(const sign of [-1,1]){
        const pad=sign*.319;
        const edge=s*(.272+sign*.021);
        bar(heart,v(pad,.016,edge),v(-sign*.281,.696,edge),.055,.038,.004);
        xbar(iron,pad-.025,pad+.025,.007,edge,.014,.039,.002);
        const ax=tx+pad*cos(yaw)+edge*sin(yaw),az=tz-pad*sin(yaw)+edge*cos(yaw);
        kit.shadow(ax,az,.19,.15,.6,yaw);
      }
      pin(iron,v(0,.377,s*.225),v(0,.377,s*.317),.014);
      pin(brass,v(0,.377,s*.317),v(0,.377,s*.321),.009);
      zbar(heart,-.27,.27,.146,s*.204,.04,.033);
      zbar(trim,-.271,.271,.689,s*.28,.061,.038);
    }
    kit.shadow(tx,tz,1.85,1.66,.35,yaw);
  }

  // A shell of nested rounded rectangles gives the upholstery a slightly
  // crowned top, a compression line under its piping and a soft bottom.
  function pad(mat,center,L,W,H,R,phase=0) {
    const buf=batch(mat), seam=batch(welt);
    const hx=L*.5,hz=W*.5, half=H*.5;
    const path=[];
    for(let j=0;j<4;j++){
      const mid=j*PI*.5+PI*.25;
      const x=Math.sign(cos(mid))*(hx-R),z=Math.sign(sin(mid))*(hz-R);
      for(let i=0;i<=4;i++){
        const t=(j+i/4)*PI*.5;
        path.push([x+R*cos(t),z+R*sin(t),cos(t),sin(t)]);
      }
      for(let f=1;f<4;f++){
        const t=(j+1)*PI*.5;
        path.push([x*(j%2?1:1-f*.5)+R*cos(t),z*(j%2?1-f*.5:1)+R*sin(t),cos(t),sin(t)]);
      }
    }
    const P=(i,rad,height,inflate=1)=>{
      const [x,z,nx,nz]=path[i];
      const w=.0016*sin(14*x+phase)*cos(11*z+phase);
      return center.clone().add(v((x+rad*nx)*inflate,height+w,(z+rad*nz)*inflate));
    };
    const capTop=vertex(buf,center.clone().add(v(0,half+.009,0)),0,0);
    const capBottom=vertex(buf,center.clone().add(v(0,-half,0)),0,0);
    let first,last;
    for(const [r,y,shrink] of [
      [0,half+.007,.57],[-.032,half,1],[-.012,half-.005,1],[-.004,half-.013,1],
      [0,half-.022,1],[-.002,half-.029,1],[.002,0,1],
      [0,-half+.019,1],[-.005,-half+.006,1],[-.017,-half,1]
    ]){
      const loop=path.map((_,i)=>{
        const p=P(i,r,y,shrink);
        const edge=1-.29*(.5-.5*y/half);
        const join=H>.12 && (W>.868 ? p.x>-.1 : p.x<-1.004);
        return vertex(buf,p,p.x-center.x,p.z-center.z+y*.3,edge*(join ? .69 : 1));
      });
      if(last)connect(buf,last,loop);
      else first=loop;
      last=loop;
    }
    for(let i=0;i<path.length;i++){
      const j=(i+1)%path.length;
      buf.i.push(capTop,first[j],first[i],capBottom,last[i],last[j]);
    }
    // Narrow rope seams have circular sections even around the rolled corners.
    for(const h of [half-.019,-half+.016]){
      const rings=path.map((_,i)=>Array.from({length:5},(_,j)=>{
        const a=j*2*PI/5;
        const p=P(i,-.0007+.0038*cos(a),h+.0038*sin(a));
        return vertex(seam,p,i*.04,j*.005);
      }));
      for(let i=0;i<rings.length;i++){
        const j=(i+1)%rings.length;
        connect(seam,rings[i],rings[j]);
      }
    }
  }

  function chaise(z,index) {
    place(0,0,z,0);
    const angle=[.789,.866,.61,.793,.93,.78][index];
    const a=-1.078,base=.384;
    const fabric=linen[index%linen.length];
    for(const s of [-1,1]){
      xbar(board(),-1.92,.25,.315,s*.427,.101,.063,.005);
      for(const t of [-1,1]){
        const x=t>0?.209:-1.882;
        post(board(),x,s*.421,.009,.31,.075,.075,.0045);
        bar(heart,v(x,.158,s*.42),v(x-t*.167,.302,s*.42),.061,.059);
        post(iron,x,s*.421,.001,.011,.068,.073,.0015);
        kit.shadow(x,z+s*.421,.21,.195,.66);
      }
      const foot=s*.428;
      pin(iron,v(a,.357,foot),v(a,.357,s*.468),.023);
      pin(brass,v(a,.357,s*.468),v(a,.357,s*.474),.013);
      const end=v(a-.58*cos(angle),base-.045+.58*sin(angle),s*.353);
      bar(heart,v(-1.77,.343,s*.353),end,.039,.034);
      pin(brass,v(end.x,end.y,s*.34),v(end.x,end.y,s*.386),.011);
    }
    zbar(oak[1],-.396,.396,.311,.219,.094,.062);
    zbar(heart,-.396,.396,.311,-1.884,.094,.065);
    for(let i=0;i<19;i++) zbar(heart,-.4,.4,.35,-1.78+.106*i,.03,.086,.002);
    pad(fabric,v(-.408,.443,0),1.313,.866,.153,.058,index);
    place(a,base,z,0,-angle);
    for(const t of [-1,1])xbar(board(),-.864,.006,-.008,t*.391,.045,.047,.005);
    for(let i=0;i<8;i++) zbar(heart,-.386,.386,-.015,-.823+i*.102,.031,.077,.002);
    pad(fabric,v(-.435,.087,0),.85,.87,.155,.057,index+2);
    if(index%3===1){
      pad(linen[1],v(-.67,.214,0),.275,.635,.10,.059,index);
    }
    kit.shadow(-.813,z,3.21,1.75,.46);
    kit.shadow(-.84,z,2.85,1.15,.35);
  }

  function parasol(z,index) {
    const x=-1.73;
    place(x,0,z,.055*index+.19);
    const radius=1.62,peak=2.94+.016*index;
    const rise=.756;
    const yAt=t=>peak-rise*t-.207*t*(1-t);
    // Ballasted base, keeper, mast and runner.
    xbar(iron,-.26,.26,.052,0,.103,.463,.008);
    xbar(heart,-.235,.235,.114,0,.026,.434);
    disc(iron,0,0,.126,.185,.161,.10);
    disc(iron,0,0,.185,.35,.086,.072);
    disc(brass,0,0,.344,.36,.074);
    disc(heart,0,0,.358,peak+.035,.044,.035,20);
    disc(trim,0,0,1.87,1.923,.056,.056);
    disc(brass,0,0,1.923,1.944,.055);
    disc(heart,0,0,1.944,2.05,.055,.087);
    disc(trim,0,0,2.05,2.086,.087);
    disc(trim,0,0,peak-.126,peak-.034,.084,.072);
    disc(heart,0,0,peak-.022,peak+.042,.082,.053);
    disc(trim,0,0,peak+.042,peak+.069,.053,.037);
    disc(heart,0,0,peak+.069,peak+.102,.037,.047);
    disc(heart,0,0,peak+.102,peak+.132,.047,.005);
    kit.shadow(x,z,1.03,.906,.71);
    kit.shadow(x+.09,z,4.6,4.6,.15);
    const outer=batch(fly), edge=batch(hem);
    const gores=8, divisions=10, steps=9;
    const spoke=(k,t)=>v(cos(k*2*PI/gores)*radius*t,yAt(t),sin(k*2*PI/gores)*radius*t);
    for(let k=0;k<gores;k++){
      // Each panel is cut on the bias between two ribs. Shallow bowed hems,
      // radial puckers and narrow welted outer lips break up the silhouette.
      const R=(t,u)=>{
        const p=spoke(k,t).lerp(spoke(k+1,t),u);
        const belly=sin(PI*u);
        p.y-=(.068+.008*sin(k*5))*belly*t;
        p.y+=.009*t*t*belly*sin(u*PI*8+2*t+k);
        p.x*=1-.018*t*t*belly;
        p.z*=1-.018*t*t*belly;
        return p;
      };
      let prev;
      for(let i=0;i<=steps;i++){
        const t=.037+.963*i/steps, ring=[];
        for(let j=0;j<=divisions;j++){
          const u=j/divisions,p=R(t,u);
          ring.push(vertex(outer,p,1.81*t,(u-.5)*1.24*t,(.82+.18*min(1,4*t))*(.94+.06*sin(PI*u))));
          if(i&&j)quad(outer,prev[j-1],prev[j],ring[j],ring[j-1]);
        }
        prev=ring;
      }
      const flap=[],piping=[];
      for(let j=0;j<=divisions;j++){
        const u=j/divisions,P=R(1,u),Q=P.clone();
        Q.y-=.032+.031*sin(PI*u);
        Q.x*=.997;Q.z*=.997;
        flap.push(vertex(edge,P,1,u*1.24));
        piping.push(vertex(edge,Q,1.05,u*1.24));
        if(j)quad(edge,flap[j-1],flap[j],piping[j],piping[j-1]);
      }
      // Timber ribs, the stitched cover over each seam and steel pivot.
      const under=t=>spoke(k,t).add(v(0,-.025,0));
      for(let j=0;j<5;j++){
        const a=.04+.96*j/5,b=.04+.96*(j+1)/5;
        pin(heart,under(a),under(b),.015,.014,6,false);
        pin(hem,spoke(k,a),spoke(k,b),.005,.005,5,false);
      }
      const hub=under(.493);
      bar(heart,spoke(k,.038).setY(2.04),hub,.023,.025,.0025);
      pin(brass,hub.clone().add(v(0,-.022,0)),hub,.016,.018,8);
      pin(trim,under(.991),under(1.012),.018,.014,8);
    }
  }

  table(.03,0,-.287);
  table(-.15,-3.20,-.236);
  [-5.15,-6.58,-8.67,-10.10,-12.19,-13.62].forEach(chaise);
  [-5.865,-9.385,-12.905].forEach(parasol);
  for(const [material,buf] of bins) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(buf.p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(buf.uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(buf.c,3));
    geo.setIndex(buf.i);
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);
    mesh.name='Poolside furniture';
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
}
