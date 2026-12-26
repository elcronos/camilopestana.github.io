// Deterministic conversion of the generated resort geometry to degree-0 3DGS.
// World units are metres, Y up, looking along -Z from the start of the deck.
// This is a surface sampling of the completed scene, not a fitted video model.
import * as T from 'three';

const {floor,round,min,max,abs,sqrt,log,sin,cos}=Math;
const box=[[0,-15,1],[0,20,-1],[2,-26,1],[2,12,-1]];
const C0=.28209479177387814;
const fields='x y z nx ny nz f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3';
const clip01=x=>min(1,max(0,x));
const wait=()=>new Promise(resolve=>setTimeout(resolve,0));
const srgb=x=>x<=.0031308 ? x*12.92 : 1.055*Math.pow(x,1/2.4)-.055;
const toLinear=Array.from({length:256},(_,i)=>T.ColorManagement.toWorkingColorSpace(
  new T.Color().setRGB(i/255,0,0),T.SRGBColorSpace).r);

// Emit bounded chunks instead of keeping a JS object for every Gaussian.
function writer() {
  const chunks=[];
  const capacity=16384;
  let total=0,buffer=new Float32Array(17*capacity),cursor=0;
  function flush(){
    if(!cursor)return;
    chunks.push(new Blob([buffer.subarray(0,cursor)]));
    cursor=0;
  }
  return {
    append(x,y,z,n,r,g,b,opacity,sx,sy,q) {
      let k=cursor;
      buffer[k++]=x;buffer[k++]=y;buffer[k++]=z;
      buffer[k++]=n.x;buffer[k++]=n.y;buffer[k++]=n.z;
      buffer[k++]=(srgb(clip01(r))-.5)/C0;
      buffer[k++]=(srgb(clip01(g))-.5)/C0;
      buffer[k++]=(srgb(clip01(b))-.5)/C0;
      buffer[k++]=opacity; // opacity logit
      buffer[k++]=log(sx);buffer[k++]=log(sy);
      buffer[k++]=log(max(.00045,min(sx,sy)*.17));
      buffer[k++]=q.w;buffer[k++]=q.x;buffer[k++]=q.y;buffer[k++]=q.z;
      cursor=k;total++;
      if(cursor===buffer.length)flush();
    },
    finish(){
      if(!total)throw Error('No visible surfaces to export');
      flush();
      const header=['ply','format binary_little_endian 1.0',
        'comment Poolside generated reconstruction. Metres, Y up, view along -Z.',
        'comment Surface samples with baked colour. Water and light are static.',
        'element vertex '+total,...fields.split(' ').map(f=>'property float '+f),
        'end_header',''].join('\n');
      // A few readers construct a typed array directly over the PLY bytes.
      // Pad an ASCII comment so that the first float falls on a 4-byte boundary.
      const aligned=header.replace('static.', 'static.'+' '.repeat((4-header.length%4)%4));
      return new Blob([aligned,...chunks],{type:'application/octet-stream'});
    }
  };
}

// UV sampling matches TextureLoader's origin and wrap conventions. Source
// images are same-origin assets. Cache one bounded raster per unique map.
function textureReader(map) {
  // Average the narrow gaps between planks to the sampling footprint.
  // Point sampling high-frequency deck textures produces distracting moiré.
  const img=map.image,limit=map.name==='deck'?60:768,scale=min(1,limit/max(img.width,img.height));
  const w=max(1,round(img.width*scale)),h=max(1,round(img.height*scale));
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,0,0,w,h);
  const pix=ctx.getImageData(0,0,w,h).data;
  canvas.width=canvas.height=1;
  if(map.matrixAutoUpdate)map.updateMatrix();
  const e=map.matrix.elements;
  function wrap(u,mode){
    if(mode===T.RepeatWrapping)return u-floor(u);
    if(mode===T.MirroredRepeatWrapping)return abs(u-2*round(u/2));
    return clip01(u);
  }
  return (u,v,out)=>{
    const x=wrap(e[0]*u+e[3]*v+e[6],map.wrapS);
    const y=wrap(e[1]*u+e[4]*v+e[7],map.wrapT);
    const j=(min(w-1,floor(w*x))+min(h-1,floor(h*(map.flipY?1-y:y)))*w)*4;
    out[0]=toLinear[pix[j]];out[1]=toLinear[pix[j+1]];out[2]=toLinear[pix[j+2]];
    return pix[j+3]/255;
  };
}

// Clip crossing triangles with UV and vertex-colour interpolation. In
// particular the ocean extends for kilometres outside the download area.
function clipped(a,b,c) {
  let polygon=[a,b,c];
  for(const [axis,limit,sign] of box){
    const out=[];
    let prev=polygon[polygon.length-1],pd=(prev[axis]-limit)*sign;
    for(const p of polygon){
      const d=(p[axis]-limit)*sign;
      if((pd<0)!==(d<0)){
        const t=pd/(pd-d);
        out.push(p.map((component,i)=>prev[i]+t*(component-prev[i])));
      }
      if(d>=0)out.push(p);
      prev=p;pd=d;
    }
    if(out.length<3)return [];
    polygon=out;
  }
  return polygon;
}
function readVertex(dst,id,src) {
  const {positions:p,uv,color,e}=src;
  const x=p.getX(id),y=p.getY(id),z=p.getZ(id);
  dst[0]=x*e[0]+y*e[4]+z*e[8]+e[12];
  dst[1]=x*e[1]+y*e[5]+z*e[9]+e[13];
  dst[2]=x*e[2]+y*e[6]+z*e[10]+e[14];
  dst[3]=uv?uv.getX(id):0;dst[4]=uv?uv.getY(id):0;
  dst[5]=color?color.getX(id):1;dst[6]=color?color.getY(id):1;dst[7]=color?color.getZ(id):1;
}
function triangle(src,i,visit,a,b,c) {
  const index=src.index;
  readVertex(a,index?index[i]:i,src);
  readVertex(b,index?index[i+1]:i+1,src);
  readVertex(c,index?index[i+2]:i+2,src);
  const xmin=min(a[0],b[0],c[0]),xmax=max(a[0],b[0],c[0]);
  const zmin=min(a[2],b[2],c[2]),zmax=max(a[2],b[2],c[2]);
  if(xmin>20||xmax< -15||zmin>12||zmax< -26)return;
  if(xmin>=-15&&xmax<=20&&zmin>=-26&&zmax<=12){
    visit(a,b,c);return;
  }
  const polygon=clipped(a,b,c);
  for(let j=2;j<polygon.length;j++)visit(polygon[0],polygon[j-1],polygon[j]);
}

// Orthographic sun map. Project onto the deck along the direction of the
// light and keep the highest surface on each ray. No GPU readback required.
function shadowMap(sun){
  const N=704,k=N/44,depth=new Float32Array(N*N).fill(-Infinity);
  const rx=sun.x/sun.y,rz=sun.z/sun.y;
  const X=p=>(p[0]-p[1]*rx+19)*k;
  const Z=p=>(p[2]-p[1]*rz+30)*k;
  const temp=[0,0,0];
  function raster(a,b,c,src) {
    const x=X(a),z=Z(a),xb=X(b),zb=Z(b),xc=X(c),zc=Z(c);
    const u=xb-x,v=zb-z,s=xc-x,t=zc-z,det=u*t-v*s;
    if(abs(det)<.002)return;
    const x0=max(0,Math.ceil(min(x,xb,xc))),x1=min(N-1,floor(max(x,xb,xc)));
    const z0=max(0,Math.ceil(min(z,zb,zc))),z1=min(N-1,floor(max(z,zb,zc)));
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++) {
      const B=((i-x)*t-(j-z)*s)/det,C=((j-z)*u-(i-x)*v)/det,A=1-B-C;
      if(A<0||B<0||C<0)continue;
      if(src.cutout && src.map(a[3]*A+b[3]*B+c[3]*C,a[4]*A+b[4]*B+c[4]*C,temp)<src.cutout)continue;
      const key=j*N+i;
      depth[key]=max(depth[key],a[1]*A+b[1]*B+c[1]*C);
    }
  }
  function light(x,y,z){
    const u=(x-y*rx+19)*k,v=(z-y*rz+30)*k;
    if(u<0||v<0||u>=N-1||v>=N-1)return 1;
    const i=floor(u),j=floor(v),a=u-i,b=v-j,idx=j*N+i,h=y+.064;
    return 1-.86*((1-b)*((1-a)*(depth[idx]>h)+a*(depth[idx+1]>h))+
      b*((1-a)*(depth[idx+N]>h)+a*(depth[idx+N+1]>h)));
  }
  return {raster,light};
}
function distance2(a,b){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];return x*x+y*y+z*z;
}

export async function exportPLY(scene,kit,progress=()=>{}) {
  if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Little-endian host required');
  const sun=kit.sunDirection.clone().normalize();
  const shadows=shadowMap(sun),out=writer(),sources=[],textures=new Map();
  let totalTriangles=0;
  progress(0);
  scene.updateMatrixWorld(true);
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh || mesh.userData.noExport || mesh.name==='Sky')return;
    const g=mesh.geometry,attr=g.attributes,index=g.index?.array;
    const groups=Array.isArray(mesh.material)?g.groups:[{start:0,count:index?.length??attr.position.count}];
    for(const group of groups){
      const mat=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
      if(!mat||!mat.visible||mat.transparent||mat.opacity===0||mat.userData.noExport||mat.side===T.BackSide)continue;
      const water=mat.userData.exportColor!=null;
      if(mat.isShaderMaterial&&!water)continue;
      if(mat.map && !textures.has(mat.map))textures.set(mat.map,textureReader(mat.map));
      const color=water?new T.Color(mat.userData.exportColor):mat.color;
      const start=max(group.start,g.drawRange.start);
      const end=min(group.start+group.count,g.drawRange.start+g.drawRange.count);
      if(end<=start)continue;
      const name=mesh.name+' '+mat.name;
      const factor=water?1.1 : /furniture/i.test(name)?4.3 : /deck/i.test(name)?3.9 :
        /fronds|crown|grass|sand/i.test(name) ? .54 : 1;
      const map=textures.get(mat.map);
      sources.push({positions:attr.position,uv:attr.uv,color:mat.vertexColors?attr.color:null,
        index,start,end,e:mesh.matrixWorld.elements.slice(),colorBase:color.clone(),factor,
        map,cutout:map && mat.alphaTest>0 ? mat.alphaTest : 0,water,
        twoSided:mat.side===T.DoubleSide,cast:mesh.castShadow&&!water});
      totalTriangles+=(end-start)/3;
    }
  });
  if(!totalTriangles)throw Error('No geometry in the scene');
  await wait();
  const a0=[],b0=[],c0=[],rgb=[1,1,1];
  const tangent=new T.Vector3(),bitangent=new T.Vector3(),normal=new T.Vector3();
  const rot=new T.Quaternion(),basis=new T.Matrix4();
  const sums=[0,0],rates=[0,0],residual=[.5,.5];
  let seed=931;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let src,pass,written=0;
  function visit(a,b,c) {
    const ab=distance2(a,b),bc=distance2(b,c),ca=distance2(c,a);
    if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a];
    else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b];
    tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    bitangent.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    normal.crossVectors(tangent,bitangent);
    const area=normal.length()*.5;
    if(!(area>1e-10))return;
    const X=(a[0]+b[0]+c[0])/3,Y=(a[1]+b[1]+c[1])/3,Z=(a[2]+b[2]+c[2])/3;
    // The bottom faces of the solid ground slabs are buried beneath
    // the path. Reinvest their sample budget in the visible surfaces.
    if(Y < -.01 && normal.y < -1.998*area && !src.twoSided && !src.water)return;
    const band=src.cutout?1:0;
    // Spend the most points near the walkable path and lower furniture.
    const falloff=1+.011*(X*X+max(0,abs(Z+7)-9)**2)+.053*Y*Y;
    const weight=area*src.factor/falloff;
    if(!pass){
      sums[band]+=weight;
      if(src.cast)shadows.raster(a,b,c,src);
      return;
    }
    const target=weight*rates[band],count=floor(target+residual[band]);
    residual[band]+=target-count;
    if(!count)return;
    const base=src.colorBase;
    const length=tangent.length(),altitude=area*2/length;
    tangent.multiplyScalar(1/length);normal.multiplyScalar(.5/area);
    bitangent.crossVectors(normal,tangent);
    rot.setFromRotationMatrix(basis.makeBasis(tangent,bitangent,normal)).normalize();
    const diffuse=normal.dot(sun);
    const key=src.twoSided?abs(diffuse):max(0,diffuse);
    const hemi=.44+.15*normal.y;
    // Equal-area strips on the long side of each triangle. For thin boards
    // and leaves the projected ellipse follows the strip rather than spilling
    // across it. Error diffusion keeps the global sample budget exact.
    const pitch=sqrt(area/target),rows=max(1,min(count,round(altitude/pitch)));
    let prev=0;
    for(let row=0;row<rows;row++){
      const lo=row/rows,hi=(row+1)/rows;
      const stop=round(count*hi*(2-hi)),cols=stop-prev;
      prev=stop;
      if(!cols)continue;
      const mid=(hi+lo)*.5,center=mid-(hi-lo)**2/(12*(1-mid));
      const sx=max(.002,min(pitch*1.85,max(pitch*.42,length*(1-center)*.685/cols)));
      const sy=max(.0018,min(pitch*.98,max(pitch*.39,altitude*.66/rows)));
      for(let i=0;i<cols;i++) {
        const C=center+(rand()-.5)*.18/rows;
        const B=(1-C)*(i+.5+(rand()-.5)*.22)/cols,A=1-B-C;
        const x=A*a[0]+B*b[0]+C*c[0],y=A*a[1]+B*b[1]+C*c[1],z=A*a[2]+B*b[2]+C*c[2];
        if(src.map){
          const alpha=src.map(A*a[3]+B*b[3]+C*c[3],A*a[4]+B*b[4]+C*c[4],rgb);
          if(alpha<src.cutout)continue;
        }else rgb[0]=rgb[1]=rgb[2]=1;
        const sunlight=shadows.light(x,y,z)*key;
        let r=base.r*(A*a[5]+B*b[5]+C*c[5])*rgb[0];
        let g=base.g*(A*a[6]+B*b[6]+C*c[6])*rgb[1];
        let b0=base.b*(A*a[7]+B*b[7]+C*c[7])*rgb[2];
        if(src.water){
          const w=sin(24*x+sin(z*6.3)*3.2)+cos(z*37+sin(x*10)*1.9)+sin(32*z+11*x);
          const glint=.017*max(0,w-1)**3;
          const intensity=(.65+.36*sunlight)*(1+.102*w+.065*cos(3*x-z));
          r=r*intensity+glint*.87;g=g*intensity+glint;b0=b0*intensity+glint*1.17;
        }else{
          r*=hemi*.97+sunlight*.7;
          g*=hemi+sunlight*.61;
          b0*=hemi*1.05+sunlight*.47;
        }
        out.append(x,y,z,normal,r,g,b0,src.cutout?2.7:3.35,sx,sy,rot);
        written++;
      }
    }
  }
  for(pass=0;pass<2;pass++){
    let done=0,last=performance.now();
    for(src of sources){
      for(let i=src.start;i+2<src.end;i+=3){
        triangle(src,i,visit,a0,b0,c0);
        done++;
        if(done%512===0 && performance.now()-last>26){
          const f=done/totalTriangles;
          progress(pass ? .28+.7*(.35*f+.65*written/835000) : .28*f);
          await wait();last=performance.now();
        }
      }
    }
    if(!pass){
      const masked=sums[1]?(sums[0]?125000:835000):0;
      rates[0]=(835000-masked)/(sums[0]||1);
      rates[1]=masked/(sums[1]||1);
      progress(.28);await wait();
    }
  }
  const blob=out.finish();progress(1);
  return blob;
}
