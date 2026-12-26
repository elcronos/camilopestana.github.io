import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {addFurniture} from './teak.js';
import {addGarden} from './garden.js';
import {addWater} from './water.js';
import {resort} from './resort.js';

const textureNames=['deck','teak','lime','canvas','thatch','basalt','bark','sand','grass','branches','sky'];
const v=(x,y,z)=>new T.Vector3(x,y,z);
export async function buildScene(progress){
 const scene=new T.Scene(),tex={},loader=new T.TextureLoader();
 let n=0;
 await Promise.all(textureNames.map(async name=>{
   const t=await loader.loadAsync(window.embedded?.[name] || 'assets/'+name+'.webp');
   t.colorSpace=T.SRGBColorSpace;
   if(name!=='branches'&&name!=='sky')t.wrapS=t.wrapT=T.RepeatWrapping;
   t.anisotropy=name==='deck'?8:4;
   if(name==='sky')t.wrapS=T.RepeatWrapping;
   t.name=name;tex[name]=t;progress(++n/textureNames.length*.75);
 }));
 const sunDirection=v(.48,.89,.26).normalize();
 const mat=(name,options={})=>{
   const m=new T.MeshStandardMaterial({name,roughness:.86,map:tex[name]||null,...options});
   return m;
 };
 // Ground-contact ambient occlusion. A common falloff texture is vertex-tinted
 // and batched separately so it never enters the solid mesh shadow map.
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const ctx=shade.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,64);
 for(const [k,a] of [[0,1],[.34,.84],[.56,.44],[.77,.12],[1,0]])grad.addColorStop(k,'rgba(14,11,8,'+a+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const shadowMap=new T.CanvasTexture(shade), sh=[];
 function shadow(x,z,w,h,opacity,rot=0,height=.006){
   const g=new T.PlaneGeometry(w,h).rotateX(-Math.PI/2).rotateY(rot).translate(x,height,z);
   const c=[];for(let j=0;j<4;j++)c.push(1,1,1,opacity);
   g.setAttribute('color',new T.Float32BufferAttribute(c,4));sh.push(g);
 }
 const kit={tex,mat,shadow,sunDirection,waterReflections:true};
 const skyMat=new T.ShaderMaterial({name:'Sky',uniforms:{photo:{value:tex.sky}},side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform sampler2D photo;varying vec3 w;
  void main(){vec3 d=normalize(w);
   vec2 uv=vec2(.51+atan(d.z,d.x)*.15915494,.456+asin(d.y)*.287);
   vec3 col=texture2D(photo,uv).rgb;
   float glint=max(0.,dot(d,normalize(vec3(.48,.89,.26))));
   col=mix(col,vec3(.76,.855,.94),.085)+vec3(.72,.54,.32)*pow(glint,16.);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`});
 const sky=new T.Mesh(new T.SphereGeometry(300,48,24),skyMat);
 sky.name='Sky';sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
 scene.fog=new T.FogExp2(0xd0e4ec,.012);
 const hemi=new T.HemisphereLight(0xe3f0ff,0xcab8a0,1.91);
 const sun=new T.DirectionalLight(0xffedcf,2.25);
 sun.target.position.set(2,0,-7);
 sun.position.copy(sunDirection).multiplyScalar(39).add(sun.target.position);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:73});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00018;sun.shadow.normalBias=.024;sun.shadow.radius=2;
 scene.add(hemi,sun,sun.target);
 const fill=new T.DirectionalLight(0xffeed5,.46);
 fill.position.set(-6,4,-9);scene.add(fill);
 const group=new T.Group();scene.add(group);
 const spray=resort(group,kit);
 // Merge opaque architecture by material to reduce mobile draw calls.
 group.updateMatrixWorld();
 const parts=new Map();
 group.traverse(obj=>{
  if(!obj.isMesh)return;
  const geo=obj.geometry;
  if(!parts.has(obj.material))parts.set(obj.material,[]);
  const g=geo.index?geo.toNonIndexed():geo.clone();
  g.applyMatrix4(obj.matrixWorld);
  parts.get(obj.material).push(g);
 });
 scene.remove(group);
 for(const [m,gs] of parts){
   const mesh=new T.Mesh(mergeGeometries(gs,false),m);
   mesh.name=m.name||'Resort';mesh.castShadow=!m.transparent;mesh.receiveShadow=true;
   scene.add(mesh);
   gs.forEach(g=>g.dispose());
 }
 addFurniture(scene,kit);addGarden(scene,kit);
 scene.traverse(o=>{if(o.isMesh&&o!==sky&&!o.material.transparent)o.receiveShadow=o.castShadow=true});
 const occlusion=new T.Mesh(mergeGeometries(sh),new T.MeshBasicMaterial({map:shadowMap,transparent:true,vertexColors:true,depthWrite:false}));
 occlusion.renderOrder=1;occlusion.name='Contact shadows';scene.add(occlusion);
 const mist=spray(scene);
 const water=addWater(scene,kit);
 scene.updateMatrixWorld(true);progress(.95);
 return {scene,kit,update:(renderer,camera,t)=>{mist(t);water(renderer,camera,t)}};
}
