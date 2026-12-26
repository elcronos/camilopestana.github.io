// Static-scene fallback for browsers without WebGL2. Keep the same camera,
// collision geometry and controls. Only the drawing step changes.
import * as T from 'three';

const STRIDE=8; // xyz, shaded sRGB, uv
const CHUNK=128; // triangle budget per independently culled batch

function readTexture(image,limit,flip=false){
  // POT sizes let the scanline loop wrap negative and repeated UVs by masking.
  const c=document.createElement('canvas');
  const pow2=n=>Math.min(limit,2**Math.round(Math.log2(n)));
  c.width=pow2(image.width);c.height=pow2(image.height);
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  if(flip){ctx.translate(0,c.height);ctx.scale(1,-1)}
  ctx.drawImage(image,0,0,c.width,c.height);
  const {width,height}=c, pixels=ctx.getImageData(0,0,width,height).data;
  return {width,height,pixels};
}

// Bake the sunlight and material tints once. Compacting the indices per chunk
// keeps large merged meshes cullable and caps the projection scratch space.
function prepare(scene,kit){
  const chunks=[],maps=new Map();
  const sun=kit.sunDirection||new T.Vector3(.48,.89,.26).normalize();
  const pos=new T.Vector3(),n=new T.Vector3(),uv=new T.Vector2();
  const color=new T.Color();
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o=>{
    const m=o.material;
    if(!o.isMesh||m.transparent||m.visible===false||o.name==='Sky')return;
    const g=o.geometry,{position,normal,color:rgb,uv:texCoord}=g.attributes;
    const idx=g.index?.array, count=idx?idx.length:position.count;
    const matrix=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const tint=m.userData.exportColor;
    const base=tint!=null?new T.Color(tint):m.color||new T.Color();
    const lit=tint==null&&!m.isMeshBasicMaterial;
    const map=m.map;
    if(map?.image&&!maps.has(map)){
      if(map.matrixAutoUpdate)map.updateMatrix();
      const levels=[];
      for(let size=1024;size>=16;size/=2){
        const level=readTexture(map.image,size,map.flipY);
        if(level.width!==levels.at(-1)?.width)levels.push(level);
      }
      maps.set(map,levels);
    }
    const side=m.side===T.DoubleSide?0:(m.side===T.BackSide?-1:1)*(o.matrixWorld.determinant()<0?-1:1);
    const waves=m.uniforms?.waves?.value.image;
    const surface={levels:maps.get(map),alpha:m.alphaTest*255,side,waves,
      blue:m.defines?.SEA?1:0,calm:m.defines?.POND?1:0};
    const remap=new Int32Array(position.count).fill(-1);
    const packed=new Float32Array(CHUNK*3*STRIDE);
    for(let start=0;start<count;start+=CHUNK*3){
      const size=Math.min(count-start,CHUNK*3);
      const ids=new Uint16Array(size),bounds=new T.Box3();
      let end=0;
      for(let i=0;i<size;i++){
        const k=idx?idx[start+i]:start+i;
        if(remap[k]>=0){ids[i]=remap[k];continue}
        ids[i]=remap[k]=end;
        pos.fromBufferAttribute(position,k).applyMatrix4(o.matrixWorld);
        bounds.expandByPoint(pos);
        pos.toArray(packed,end);
        color.copy(base);
        if(m.vertexColors&&rgb){
          color.r*=rgb.getX(k);color.g*=rgb.getY(k);color.b*=rgb.getZ(k);
        }
        if(lit&&normal){
          n.fromBufferAttribute(normal,k).applyNormalMatrix(matrix);
          const nd=n.dot(sun);
          const beam=.72*Math.max(0,nd)+(!side ? .26*Math.max(0,-nd) : 0);
          const ambient=.45+.092*n.y;
          color.r*=ambient+beam;
          color.g*=ambient*1.036+beam*.89;
          color.b*=ambient*1.092+beam*.71;
        }
        color.convertLinearToSRGB().toArray(packed,end+3);
        if(waves){
          const scale=surface.blue ? .13 : .29;
          packed[end+6]=pos.x*scale*waves.width;
          packed[end+7]=pos.z*scale*waves.height;
        }else if(map&&texCoord){
          uv.fromBufferAttribute(texCoord,k).applyMatrix3(map.matrix);
          if(map.wrapS===T.ClampToEdgeWrapping)uv.x=Math.max(0,Math.min(.999999,uv.x));
          if(map.wrapT===T.ClampToEdgeWrapping)uv.y=Math.max(0,Math.min(.999999,uv.y));
          uv.toArray(packed,end+6);
        }
        end+=STRIDE;
      }
      for(let i=start;i<start+size;i++)remap[idx?idx[i]:i]=-1;
      chunks.push({surface,ids,bounds,center:bounds.getCenter(new T.Vector3()),data:packed.slice(0,end),distance:0});
    }
  });
  return chunks;
}

export function makeSoftware(canvas,scene,kit){
  const ctx=canvas.getContext('2d',{alpha:false});
  const chunks=prepare(scene,kit);
  const sky=kit.tex?.sky?.image?readTexture(kit.tex.sky.image,2048):null;
  const frustum=new T.Frustum(),vp=new T.Matrix4(),eye=new T.Vector3(),visible=[];
  const capacity=CHUNK*3*STRIDE;
  // C holds homogeneous vertices for near clipping. P holds raster positions
  // and reciprocal depth. Two extra slots hold the edge intersections.
  const C=new Float64Array(capacity),P=new Float64Array(capacity+STRIDE*2);
  const flags=new Uint8Array(capacity),poly=new Uint16Array(4);
  let width,height,image,pixels,depth,near,far,surface;

  function project(i,x,y,z){
    P[i]=width*.5*(1+x/z)-.5;
    P[i+1]=height*.5*(1-y/z)-.5;
    P[i+2]=1/z;
  }

  // Scan-convert between the long edge and the two short edges. Reciprocal
  // depth is affine on screen. Dividing by it recovers perspective-correct
  // texture coordinates and interpolated sunlight, even on a long deck.
  function raster(a,b,c){
    let k;
    if(P[a+1]>P[b+1]){k=a;a=b;b=k}
    if(P[b+1]>P[c+1]){k=b;b=c;c=k}
    if(P[a+1]>P[b+1]){k=a;a=b;b=k}
    const ay=P[a+1],by=P[b+1],cy=P[c+1];
    const y0=Math.max(0,Math.ceil(ay)),y1=Math.min(height,Math.ceil(cy));
    if(y1<=y0)return;
    const ax=P[a],bx=P[b],cx=P[c];
    const dxB=bx-ax,dyB=by-ay,dxC=cx-ax,dyC=cy-ay;
    const det=dxB*dyC-dxC*dyB;
    if(Math.abs(det)<.085)return;
    const long=dxC/dyC,top=dyB?dxB/dyB:0,bottom=cy>by?(cx-bx)/(cy-by):0;
    const db=dyC/det,dc=-dyB/det;
    const za=P[a+2],zb=P[b+2],zc=P[c+2];
    const ua=P[a+6],ub=P[b+6]-ua,uc=P[c+6]-ua;
    const va=P[a+7],vb=P[b+7]-va,vc=P[c+7]-va;
    const {levels,waves,calm,blue}=surface;
    const footprint=levels?Math.abs((ub*vc-uc*vb)/det)*levels[0].width*levels[0].height*za*zb*zc:0;
    for(let y=y0;y<y1;y++){
      const dy=y-ay,edge=ax+dy*long;
      const other=y<by?ax+dy*top:bx+(y-by)*bottom;
      const x0=Math.max(0,Math.ceil(Math.min(edge,other)));
      const x1=Math.min(width,Math.ceil(Math.max(edge,other)));
      if(x0>=x1)continue;
      let wb=(x0-ax)*db-dxC*dy/det,wc=(x0-ax)*dc+dxB*dy/det;
      // Perspective changes the texel footprint by 1/q^3. Sample the
      // derivative at mid-span so distant planks don't shimmer.
      let tex;
      if(levels){
        const half=(x1-x0-1)*.5;
        const q=za+(wb+half*db)*(zb-za)+(wc+half*dc)*(zc-za);
        const ratio=footprint/(q*q*q);
        const lod=ratio>1?Math.floor(.5*Math.log2(ratio)):0;
        tex=levels[Math.min(lod,levels.length-1)];
      }
      for(let i=y*width+x0,end=y*width+x1;i<end;i++,wb+=db,wc+=dc){
        const q=(1-wb-wc)*za+wb*zb+wc*zc;
        if(q<=depth[i])continue;
        const B=wb*zb/q,D=wc*zc/q,A=1-B-D;
        let r=255,g=255,bv=255;
        if(tex){
          const u=Math.floor((ua+ub*B+uc*D)*tex.width)&(tex.width-1);
          const v=Math.floor((va+vb*B+vc*D)*tex.height)&(tex.height-1);
          const t=4*(v*tex.width+u),data=tex.pixels;
          if(data[t+3]<surface.alpha)continue;
          r=data[t];g=data[t+1];bv=data[t+2];
        }
        depth[i]=q;
        const p=i*4;
        pixels[p]=r*(A*P[a+3]+B*P[b+3]+D*P[c+3]);
        pixels[p+1]=g*(A*P[a+4]+B*P[b+4]+D*P[c+4]);
        pixels[p+2]=bv*(A*P[a+5]+B*P[b+5]+D*P[c+5]);
        // Keep the water's export colour and reuse its static wave field.
        // No second pass or animated reflection is needed on this path.
        if(waves){
          const u=Math.floor(ua+ub*B+uc*D)&(waves.width-1);
          const v=Math.floor(va+vb*B+vc*D)&(waves.height-1);
          const t=(v*waves.width+u)*4;
          const fade=Math.min(1,q*24);
          const light=fade*((waves.data[t+2]-53)*(blue||calm ? .045 : .24)+(waves.data[t]-128)*.08);
          const angle=Math.max(0,1-q*1.72);
          const f=angle*angle*angle*(blue ? .26 : .55);
          pixels[p]=pixels[p]*(1-f)+light+f*167;
          pixels[p+1]=pixels[p+1]*(1-f)+light+f*204;
          pixels[p+2]=pixels[p+2]*(1-f)+light+f*222;
        }
      }
    }
  }

  function triangle(a,b,c){
    if(surface.side){
      const area=(P[b]-P[a])*(P[c+1]-P[a+1])-(P[c]-P[a])*(P[b+1]-P[a+1]);
      if(area*surface.side>=0)return;
    }
    raster(a,b,c);
  }

  function clip(a,b,c){
    let count=0,extra=capacity;
    for(let j=0,s=c;j<3;j++){
      const e=j===0?a:j===1?b:c;
      const start=C[s+2],end=C[e+2];
      if((start<near)!==(end<near)){
        const t=(near-start)/(end-start);
        project(extra,C[s]+t*(C[e]-C[s]),C[s+1]+t*(C[e+1]-C[s+1]),near);
        for(let k=3;k<STRIDE;k++)P[extra+k]=P[s+k]+t*(P[e+k]-P[s+k]);
        poly[count++]=extra;extra+=STRIDE;
      }
      if(end>=near)poly[count++]=e;
      s=e;
    }
    triangle(poly[0],poly[1],poly[2]);
    if(count===4)triangle(poly[0],poly[2],poly[3]);
  }

  function batch(chunk){
    const {ids,data}=chunk,m=vp.elements;
    surface=chunk.surface;
    for(let i=0;i<data.length;i+=STRIDE){
      const x=data[i],y=data[i+1],z=data[i+2];
      const u=C[i]=m[0]*x+m[4]*y+m[8]*z+m[12];
      const v=C[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
      const w=C[i+2]=m[3]*x+m[7]*y+m[11]*z+m[15];
      flags[i]=(w<near?1:0)|(u< -w?2:0)|(u>w?4:0)|(v< -w?8:0)|(v>w?16:0)|(w>far?32:0);
      if(w>=near)project(i,u,v,w);
      for(let j=3;j<STRIDE;j++)P[i+j]=data[i+j];
    }
    for(let i=0;i<ids.length;i+=3){
      const a=ids[i],b=ids[i+1],c=ids[i+2];
      if(flags[a]&flags[b]&flags[c])continue;
      if((flags[a]|flags[b]|flags[c])&1)clip(a,b,c);
      else triangle(a,b,c);
    }
  }

  function background(camera){
    const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
    for(let y=0,i=0;y<height;y++){
      const v=(1-(y+.5)*2/height+p[9])/p[5];
      const x0=v*m[4]-m[8],y0=v*m[5]-m[9],z0=v*m[6]-m[10];
      for(let x=0;x<width;x++,i++){
        if(depth[i])continue;
        const k=i*4;
        if(!sky){pixels[k]=187;pixels[k+1]=217;pixels[k+2]=240;continue}
        const u=((x+.5)*2/width-1+p[8])/p[0];
        const dx=x0+u*m[0],dy=y0+u*m[1],dz=z0+u*m[2];
        const sx=Math.floor((.51+Math.atan2(dz,dx)*.15915494)*sky.width)&(sky.width-1);
        const sy=Math.floor((.544-Math.atan2(dy,Math.sqrt(dx*dx+dz*dz))*.287)*sky.height);
        const t=(Math.min(sky.height-1,sy)*sky.width+sx)*4;
        pixels[k]=sky.pixels[t];pixels[k+1]=sky.pixels[t+1];pixels[k+2]=sky.pixels[t+2];
      }
    }
  }

  return function draw(camera,tSeconds){
    const w=canvas.clientWidth||canvas.width,h=canvas.clientHeight||canvas.height;
    const scale=Math.min(1,Math.sqrt(168000/(w*h)),720/Math.max(w,h));
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
    if(W!==width||H!==height){
      width=canvas.width=W;height=canvas.height=H;
      image=ctx.createImageData(width,height);
      pixels=image.data;pixels.fill(255);
      depth=new Float32Array(width*height);
    }
    camera.updateWorldMatrix(true,false);
    near=camera.near;far=camera.far;
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp);
    eye.setFromMatrixPosition(camera.matrixWorld);
    visible.length=0;
    for(const chunk of chunks)if(frustum.intersectsBox(chunk.bounds)){
      chunk.distance=chunk.center.distanceToSquared(eye);
      visible.push(chunk);
    }
    visible.sort((a,b)=>a.distance-b.distance);
    depth.fill(0);
    for(const chunk of visible)batch(chunk);
    background(camera);
    ctx.putImageData(image,0,0);
  };
}
