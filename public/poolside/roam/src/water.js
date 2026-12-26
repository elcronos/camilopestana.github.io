// Poolside, in metres. Both basins share a single mirror camera. Floor and
// wall intersections are solved in the fragment shader after refraction.
import * as THREE from 'three';

const LEVEL = -.075;
const POOL = [2.2,-16,10.2,1];
const POND = [-7.35,-16,-2.2,2];
const SEA = [18.95,-1000,1000,1000];

// Periodic superposition of waves. RG holds the two surface derivatives,
// B holds a focused-light map, A the signed displacement. Build once at
// startup, then advect at different scales and speeds on the GPU.
function waveTexture(){
  const n=256, count=n*n, sine=new Float32Array(n);
  const u=new Float32Array(count), v=new Float32Array(count);
  const height=new Float32Array(count), focus=new Float32Array(count);
  let seed=91877;
  function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
  for(let i=0;i<n;i++)sine[i]=Math.sin(i*Math.PI*2/n);
  const at=(x,y)=>(x&255)+((y&255)<<8);
  for(let i=0;i<44;i++){
    const a=rand()*Math.PI*2, k=3+Math.pow(rand(),1.35)*22;
    const kx=Math.round(k*Math.cos(a)), kz=Math.round(k*Math.sin(a));
    const amp=1/Math.sqrt(k), start=Math.floor(rand()*n);
    for(let z=0,j=0;z<n;z++){
      let phase=start+z*kz;
      for(let x=0;x<n;x++,j++,phase+=kx){
        const d=sine[phase&255]*amp;
        u[j]+=d*kx/k;
        v[j]+=d*kz/k;
        height[j]+=sine[(phase+64)&255]*amp/k;
      }
    }
  }
  // Trace a regular grid of rays through the surface onto a plane. Bilinear
  // splatting conserves flux and makes bright, curved folds in the caustics.
  for(let z=0,j=0;z<n;z++)for(let x=0;x<n;x++,j++){
    const a=x+u[j]*3.9,b=z+v[j]*3.9,i=Math.floor(a),k=Math.floor(b);
    const dx=a-i,dz=b-k;
    focus[at(i,k)]+=(1-dx)*(1-dz);
    focus[at(i+1,k)]+=dx*(1-dz);
    focus[at(i,k+1)]+=(1-dx)*dz;
    focus[at(i+1,k+1)]+=dx*dz;
  }
  const pixels=new Uint8Array(count*4);
  const byte=v=>Math.round(THREE.MathUtils.clamp(v,0,255));
  for(let z=0,j=0;z<n;z++)for(let x=0;x<n;x++,j++){
    let sum=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)
      sum+=focus[at(x+a,z+b)]*(2-Math.abs(a))*(2-Math.abs(b));
    pixels[4*j]=byte(127.5+u[j]*39);
    pixels[4*j+1]=byte(127.5+v[j]*39);
    pixels[4*j+2]=byte(sum*3.3);
    pixels[4*j+3]=byte(127.5+height[j]*161);
  }
  const result=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
  result.name='Periodic wave slopes and caustics';
  result.wrapS=result.wrapT=THREE.RepeatWrapping;
  result.magFilter=THREE.LinearFilter;
  result.minFilter=THREE.LinearMipmapLinearFilter;
  result.generateMipmaps=true;
  result.needsUpdate=true;
  return result;
}

const vertexShader=/* glsl */`
  #include <common>
  #include <shadowmap_pars_vertex>
  varying vec3 vWorld;
  void main(){
    vec4 wp=modelMatrix*vec4(position,1.);
    vWorld=wp.xyz;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*(wp+vec4(0.,.01,0.,0.));
    #endif
    gl_Position=projectionMatrix*viewMatrix*wp;
  }
`;

const fragmentShader=/* glsl */`
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  uniform sampler2D waves,mirror;
  uniform float time,ready;
  uniform vec3 sun;
  uniform vec4 bounds;
  uniform mat4 mirrorVP;
  varying vec3 vWorld;

  // Rotate the second wavetrain to prevent sliding parallel interference.
  const mat2 turn=mat2(.6,.8,-.8,.6);
  vec3 wave(vec2 p,float t){
    vec4 a=texture2D(waves,p+vec2(-.056,.029)*t);
    vec4 b=texture2D(waves,turn*p*1.71+vec2(.086,.07)*t);
    vec4 c=texture2D(waves,p*3.6+vec2(.142,-.087)*t);
    vec2 slope=(a.rg-.5)+((b.rg-.5)*turn)*.61+(c.rg-.5)*.33;
    return vec3(slope,a.a+.42*b.a-.71);
  }
  float caustics(vec2 p,float t){
    vec2 q=p*.259+vec2(.004,.009)*t;
    vec2 warp=(texture2D(waves,q*.62-vec2(.014,.021)*t).rg-.5)*.024;
    float a=texture2D(waves,q+warp).b;
    float b=texture2D(waves,turn*q*1.47-warp-vec2(.022,.016)*t).b;
    return (a+b)*2.45;
  }
  float grain(vec2 id){
    vec3 p=fract(id.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float tiles(vec2 uv){
    vec2 aa=max(fwidth(uv),vec2(.0001));
    vec2 e=.5-abs(fract(uv)-.5);
    vec2 gr=smoothstep(.011-.44*aa,.011+.44*aa,e);
    float visible=1.-smoothstep(.20,1.35,max(aa.x,aa.y));
    float stone=grain(floor(uv));
    return mix(1.,(.84+.33*stone)*(.74+.26*min(gr.x,gr.y)),visible);
  }
  vec2 ring(vec2 p,float t){
    float r=length(p);
    return p/max(r,.01)*sin(49.*r-t*9.)*.017*exp(-1.54*abs(r-.50));
  }

  void main(){
    vec3 eye=cameraPosition-vWorld;
    float dist=length(eye);
    vec3 V=eye/dist;
    vec2 p=vWorld.xz;
    float t=time;
    float shade=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow light=directionalLightShadows[0];
      shade=getShadow(directionalShadowMap[0],light.shadowMapSize,light.shadowIntensity,
                      light.shadowBias,light.shadowRadius,vDirectionalShadowCoord[0]);
    #endif
    vec3 color;

    #ifdef SEA
      float d=max(0.,p.x-bounds.x);
      vec3 wide=wave(p*vec2(.079,.042),t*.7);
      vec3 chop=wave(p*vec2(.368,.241),t*.71);
      float swell=sin(p.x*2.35+t*1.95+.39*sin(p.y*1.6)+wide.z*.9);
      vec2 S=.24*wide.xy+.11*chop.xy+vec2(swell*.044,0.);
      vec3 N=normalize(vec3(S.x,1.,S.y));
      float facing=clamp(dot(N,V),.0,1.);
      float F=.024+.95*pow(1.-facing,5.);
      float shoal=clamp((d+wide.z*1.86)*.098,0.,1.);
      vec3 under=mix(vec3(.095,.42,.43),vec3(.007,.198,.248),shoal);
      under=mix(under,vec3(.013,.115,.169),smoothstep(14.,57.,d));
      under*=.84+.16*shade+.15*wide.z;
      vec3 sky=mix(vec3(.44,.66,.88),vec3(.18,.43,.68),smoothstep(.0,.78,facing));
      color=mix(under,sky,.58*F);
      vec3 R=reflect(-V,N);
      float sparkle=pow(max(0.,dot(R,sun)),420.);
      color+=vec3(1.,.89,.71)*sparkle*3.;
      float phase=2.55*d+1.50*t+.93*wide.z+.63*chop.z+.65*sin(p.y*.53+t*.36);
      float crest=sin(phase);
      float bubbles=texture2D(waves,p*.42+vec2(.10,.012)*t).b;
      float band=smoothstep(.47,1.05,crest+.65*bubbles+.21*chop.z);
      float foam=band*(1.-smoothstep(.24,4.6,d))*(.59+1.05*bubbles);
      color=mix(color,vec3(.82,.94,.96),clamp(foam,0.,.9));
      color=mix(color,vec3(.43,.60,.73),.81*smoothstep(37.,260.,dist));
    #else
      vec2 edge=min(p-bounds.xy,bounds.zw-p);
      float rim=min(edge.x,edge.y);
      vec3 w=wave(p*vec2(.318,.404),t*.77);
      #ifdef POND
        vec2 S=w.xy*.026+ring(p-vec2(-4.6,-4.7),t)+ring(p-vec2(-4.6,-9.4),t);
        float depth=.41;
      #else
        vec2 S=w.xy*.114;
        float depth=1.34;
      #endif
      S*=mix(.28,1.,smoothstep(0.,.26,rim));
      vec3 N=normalize(vec3(S.x,1.,S.y));
      float facing=clamp(dot(N,V),.0,1.);
      float F=.021+.964*pow(1.-facing,5.);

      // The refracted ray can strike either a tiled side wall or the floor.
      vec3 B=refract(-V,N,.7502);
      vec2 exitXZ=mix(p-bounds.xy,bounds.zw-p,step(vec2(0.),B.xz))/max(abs(B.xz),vec2(.00001));
      float wall=min(exitXZ.x,exitXZ.y);
      float floorT=depth/max(.01,-B.y);
      float path=min(wall,floorT);
      vec3 hit=vec3(p.x,0.,p.y)+B*path;
      vec2 uv=hit.xz;
      float side=1.;
      if(wall<floorT){uv=vec2(exitXZ.x<exitXZ.y?hit.z:hit.x,hit.y);side=.69;}
      vec2 proj=hit.xz-hit.y*sun.xz/max(.15,sun.y);
      float caustic=caustics(proj,t);
      float seam=clamp(abs(wall-floorT)*2.,0.,1.);

      #ifdef POND
        vec3 under=vec3(.043,.090,.066)*tiles(uv*3.3);
        under*=.89+.11*caustic;
        under*=.50+.50*shade;
        F=.084+.89*pow(1.-facing,4.);
      #else
        vec3 under=vec3(.046,.34,.32)*tiles(uv*8.);
        under*=.69+.31*caustic;
        under*=.44+.56*shade;
        vec3 transmittance=exp(-vec3(1.16,.55,.43)*path);
        under=mix(vec3(.008,.096,.108),under,transmittance);
      #endif
      under*=side*(.82+.18*seam)*(.68+.32*smoothstep(0.,.12,rim));

      // Reproject the disturbed reflected ray into the last mirror view.
      // This remains world-locked between reflection updates.
      vec3 R=reflect(-V,N);
      vec3 D=R-reflect(-V,vec3(0.,1.,0.));
      vec4 q=mirrorVP*vec4(vWorld+D*dist*.64,1.);
      vec2 st=q.xy/max(.001,q.w)*.5+.5;
      vec2 visible=min(st,1.-st);
      float coverage=ready*smoothstep(0.,.048,min(visible.x,visible.y));
      vec3 sky=mix(vec3(.49,.71,.84),vec3(.22,.47,.73),clamp(R.y,0.,1.));
      vec3 reflection=mix(sky,texture2D(mirror,clamp(st,0.,1.)).rgb,coverage);
      color=mix(under,reflection,clamp(F,0.,1.));
      float glint=pow(max(0.,dot(R,sun)),560.);
      color+=vec3(1.,.94,.81)*glint*shade*3.3;
      color+=vec3(.22,.28,.28)*(1.-smoothstep(.0,.018,rim));
    #endif

    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function addWater(scene,kit={}){
  const texture=waveTexture();
  const sun=(kit.sunDirection||new THREE.Vector3(.48,.89,.26)).clone().normalize();
  const target=new THREE.WebGLRenderTarget(512,512,{depthBuffer:true,stencilBuffer:false});
  target.texture.name='Shared surface reflection';
  const vp=new THREE.Matrix4(), time={value:0}, ready={value:0};

  function sheet(name,extents,level,tint,defines){
    const [x0,z0,x1,z1]=extents;
    const geometry=new THREE.PlaneGeometry(x1-x0,z1-z0);
    geometry.rotateX(-Math.PI/2);
    const material=new THREE.ShaderMaterial({
      name,defines,vertexShader,fragmentShader,lights:true,
      uniforms:{
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
        waves:{value:texture},mirror:{value:target.texture},mirrorVP:{value:vp},
        time,ready,sun:{value:sun},bounds:{value:new THREE.Vector4(...extents)}
      }
    });
    material.color=new THREE.Color(tint);
    material.userData.exportColor=tint;
    const m=new THREE.Mesh(geometry,material);
    m.name=name;m.position.set((x0+x1)/2,level,(z0+z1)/2);
    m.receiveShadow=true;
    scene.add(m);
    return m;
  }
  const pool=sheet('Pool water',POOL,LEVEL,0x388c92,{});
  const pond=sheet('Pond water',POND,LEVEL,0x40574a,{POND:1});
  const sea=sheet('Ocean water',SEA,-.60,0x5e9eb4,{SEA:1});
  const mirror=new THREE.PerspectiveCamera();
  const look=new THREE.Vector3(),eye=new THREE.Vector3();
  const clip=new THREE.Plane(), p=new THREE.Vector4(), q=new THREE.Vector4();
  const frustum=new THREE.Frustum(),camVP=new THREE.Matrix4();
  const basinBoxes=[POOL,POND].map(([x0,z0,x1,z1])=>new THREE.Box3(
    new THREE.Vector3(x0,LEVEL-.02,z0),new THREE.Vector3(x1,LEVEL+.02,z1)));
  const size=new THREE.Vector2();
  let last=-Infinity,busy=false;
  const previous=new THREE.Matrix4();
  function update(renderer,camera,seconds=0){
    time.value=seconds;
    if(!renderer||busy||kit.waterReflections===false||!camera.isPerspectiveCamera)return;
    if(seconds>=last&&seconds-last<.049)return;
    camera.updateWorldMatrix(true,false);
    camVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(ready.value&&previous.equals(camVP))return;
    frustum.setFromProjectionMatrix(camVP);
    if(!basinBoxes.some(box=>frustum.intersectsBox(box)))return;
    eye.setFromMatrixPosition(camera.matrixWorld);
    if(eye.y<=LEVEL+.005)return;
    eye.y=2*LEVEL-eye.y;
    camera.getWorldDirection(look);look.y=-look.y;
    mirror.position.copy(eye);
    mirror.up.setFromMatrixColumn(camera.matrixWorld,1);mirror.up.y=-mirror.up.y;
    mirror.lookAt(look.add(eye));
    mirror.near=camera.near;mirror.far=camera.far;
    mirror.layers.mask=camera.layers.mask;
    mirror.updateMatrixWorld();
    const projection=mirror.projectionMatrix.copy(camera.projectionMatrix);
    // A small overscan hides the edge of the map as the waves distort it.
    const a=projection.elements;
    a[0]/=1.21;a[5]/=1.21;

    // Oblique near plane in the reflected camera (Lengyel). The submerged
    // half-space must never project over the visible sky or reflected trees.
    clip.normal.set(0,1,0);clip.constant=-LEVEL-.001;
    clip.applyMatrix4(mirror.matrixWorldInverse);
    p.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
    q.set((Math.sign(p.x)+a[8])/a[0],(Math.sign(p.y)+a[9])/a[5],-1,(1+a[10])/a[14]);
    const denom=p.dot(q);
    if(denom<=.0001)return;
    p.multiplyScalar(2/denom);
    a[2]=p.x;a[6]=p.y;a[10]=p.z+1;a[14]=p.w;
    mirror.projectionMatrixInverse.copy(projection).invert();
    vp.multiplyMatrices(projection,mirror.matrixWorldInverse);
    renderer.getDrawingBufferSize(size);
    const scale=Math.min(.71,672/Math.max(size.x,size.y));
    target.setSize(Math.max(112,Math.round(size.x*scale)),Math.max(112,Math.round(size.y*scale)));

    const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
    const needs=renderer.shadowMap.needsUpdate,xr=renderer.xr.enabled;
    const showPool=pool.visible,showPond=pond.visible,showSea=sea.visible;
    busy=true;
    try{
      pool.visible=pond.visible=sea.visible=false;
      renderer.xr.enabled=false;
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene,mirror);
      ready.value=1;last=seconds;
      previous.copy(camVP);
    }finally{
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate=auto;
      renderer.shadowMap.needsUpdate=needs;
      renderer.xr.enabled=xr;
      pool.visible=showPool;pond.visible=showPond;sea.visible=showSea;
      busy=false;
    }
  }
  update.dispose=()=>{
    for(const m of [pool,pond,sea]){
      scene.remove(m);m.geometry.dispose();m.material.dispose();
    }
    target.dispose();texture.dispose();
  };
  return update;
}
