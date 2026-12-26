import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Metric blockout read from the Poolside capture, completed on the camera side.
// +X points along the view towards the sea, -Z follows the deck.
export function resort(root,kit){
 const {mat,shadow}=kit;
 const PI=Math.PI,{cos,sin}=Math;
 let seed=1423;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const deck=mat('deck',{color:0xeee8ec,roughness:.74});
 const lime=mat('lime',{color:0xfffefa,roughness:.83});
 const shell=mat('lime',{color:0xd6d2d0});
 const ash=mat('basalt',{color:0xb7bfc3});
 const dark=mat('basalt',{color:0x77807f});
 const rock=mat('basalt',{color:0x928477});
 const grass=mat('grass',{color:0xaac8a0});
 const sand=mat('sand',{color:0xfff7ec});
 const earth=mat('basalt',{color:0x865f4b});
 const wood=mat('teak',{color:0x74442d}),timber=mat('teak',{color:0x4e3020}),rail=mat('teak',{color:0xae7951});
 const render=mat('canvas',{color:0xf0e5ce}),cloth=mat('canvas',{color:0xfaf1df}),blue=mat('canvas',{color:0x225575});
 const reed=mat('thatch',{color:0xad8861,side:T.DoubleSide});
 const reedEdge=mat('thatch',{color:0x6c5337,side:T.DoubleSide});
 const glass=mat('',{color:0x284041,metalness:.16,roughness:.26});
 const bronze=mat('',{color:0x725436,metalness:.46,roughness:.44});
 const glow=mat('',{color:0xffe1a9,emissive:0xd68035});
 let parent=root;
 function mesh(g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function box(m,x,y,z,w,h,d,repeat=1,bevel=0){
   const g=bevel?new RoundedBoxGeometry(w,h,d,1,bevel):new T.BoxGeometry(w,h,d);
   const {uv,position:p,normal:n}=g.attributes;
   const s=1/repeat, u0=rand(),v0=rand();
   for(let i=0;i<p.count;i++){
     const xx=Math.abs(n.getX(i))>.6,yy=Math.abs(n.getY(i))>.6;
     const u=xx?p.getZ(i):p.getX(i),v=yy?-p.getZ(i):p.getY(i);
     uv.setXY(i,u0+u*s,v0+v*s);
   }
   return mesh(g,m,x,y,z);
 }
 function layer(m,x0,x1,z0,z1,top,thick=.22,repeat=1.48){
   return box(m,(x0+x1)/2,top-thick/2,(z0+z1)/2,x1-x0,thick,z1-z0,repeat);
 }
 function cyl(m,x,y,z,r1,r2,h,n=18){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
 function beam(m,a,b,r){
   const from=new T.Vector3(...a),to=new T.Vector3(...b),d=to.clone().sub(from);
   const bar=cyl(m,...from.addScaledVector(d,.5).toArray(),r,r,d.length(),9);
   bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return bar;
 }
 function plane4(m,corners,w,h){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
   g.setAttribute('uv',new T.Float32BufferAttribute([0,0,w,0,w, h,0,h],2));
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return mesh(g,m,0,0,0);
 }
 // The central deck and two basins are distinct solids, so the view can
 // cross the original camera's near plane without revealing a flat backdrop.
 layer(deck,-2.08,2.08,-16.13,4.74,0,.28,1.55);
 layer(deck,2.08,10.39,1.15,4.74,0,.23,1.55);
 layer(deck,-7.5,-2.08,2.14,4.74,0,.23,1.55);
 layer(ash,-2.20,-2.08,-16.16,2.14,.008);
 layer(ash,-7.5,-7.35,-16.16,2.14,.008);
 layer(ash,-7.35,-2.20,-16.16,-16,.008);
 layer(ash,-7.35,-2.20,2,2.14,.008);
 for(let i=0;i<17;i++){
   const z=-16+i;
   for(const x of [2.14,10.29])box(lime,x,-.091,z+.5,x<3?.12:.18,.2,.997,1.2,.004);
 }
 for(const z of [-16.08,1.075])for(let j=0;j<8;j++)box(lime,2.08+(j+.5)*1.0375,-.091,z,1.035,.2,.16,1.2,.004);
 // Slate dividers at the beach end and under the front landing.
 layer(dark,-8,13,-18.87,-16.125,-.039,.21);
 layer(grass,-24,15.6,-94,-18.85,-.045,.5,1.75);
 layer(grass,-24,-7.5,-18.85,4.75,-.035,.32,1.37);
 layer(grass,-24,15.6,4.74,88,-.035,.32,1.62);
 layer(grass,10.38,15.6,-18.85,4.74,-.039,.27,1.21);
 function pave(x,z,cols,rows,w,d){
  for(let j=0;j<cols;j++)for(let k=0;k<rows;k++)
    box((j+k)%3?shell:lime,x+(j+.5)*w,-.09,z+(k+.5)*d,w-.009,.18,d-.009,1.98);
 }
 pave(-8.91,-18.88,2,32,.705,.74);
 pave(-7.5,-18.88,23,3,.896,.909);
 pave(10.39,-16.15,3,25,.80,.836);
 pave(-7.5,4.74,23,1,.896,.87);
 for(const z of [3.32,-6,-17.48]){
   pave(12.8,z-.77,4,2,.675,.77);
 }
 // Sand falls to the surf, with an uninterrupted low tideline.
 plane4(Object.assign(sand,{side:T.DoubleSide}),[[15.49,0,-75],[15.49,0,75],[20.6,-.834,75],[20.6,-.834,-75]],89,3.4);
 layer(rock,15.34,15.52,-60,60,-.025,.5);
 for(let i=0;i<116;i++){
   const x=15.58+rand()*3.13,z=rand()*30-22;
   const pebble=mesh(new T.IcosahedronGeometry(.065,0),i%5?lime:rock,x,-.163*(x-15.49),z);
   pebble.scale.set(.3+rand(),.13+rand()*.22,rand()*.62+.22);
 }
 // The stepping stones land on raised basalt feet submerged in the pond.
 for(let i=0;i<7;i++){
   const x=-7.35+5.15*(i+.5)/7;
   box(dark,x,-.112,-7.62,.52,.18,.70);
   box(lime,x,-.031,-7.62,.662,.104,.93,1.1,.014);
 }
 for(const [x,z] of [[-5.95,-2.45],[-4.7,-13.3]]){
   cyl(ash,x,.007,z,1.045,1.045,.177,64);
   cyl(earth,x,.09,z,.93,.93,.03,64);
 }
 const fountains=[[-4.6,-4.7],[-4.6,-9.4]];
 for(const [x,z] of fountains){
   box(wood,x,-.024,z,1.085,.128,1.085,1,.022);
   cyl(bronze,x,.079,z,.293,.32,.092,32);
   const path=[[.10, .11],[.26,.13],[.40,.23],[.52,.40],[.55,.46],[.55,.49],[.52,.495],[.465,.406],[.22,.22],[.10,.206]].map(([u,y])=>new T.Vector2(u,y));
   mesh(new T.LatheGeometry(path,64),dark,x,0,z);
   cyl(mat('',{color:0x708980,roughness:.15}),x,.463,z,.507,.507,.012,48);
   cyl(lime,x,.521,z,.095,.13,.104);
 }
 function group(x,y,z,rot=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rot;root.add(g);parent=g}
 function roof(w,d,y,pitch){
   const W=w/2,D=d/2,H=y+pitch, ridge=Math.max(.045,W-D);
   const faces=[
    [[-W,y,D],[W,y,D],[ridge,H,0],[-ridge,H,0]],
    [[W,y,-D],[-W,y,-D],[-ridge,H,0],[ridge,H,0]],
    [[W,y,D],[W,y,-D],[ridge,H,-.003],[ridge,H,.003]],
    [[-W,y,-D],[-W,y,D],[-ridge,H,.003],[-ridge,H,-.003]]];
   for(const [a,b,c,e] of faces){
     const L=Math.hypot(b[0]-a[0],b[2]-a[2]);
     plane4(reed,[a,b,c,e],L/1.36,Math.hypot(D,pitch)/1.62);
     plane4(reedEdge,[a,b,b.map((v,i)=>i===1?v-.16:v),a.map((v,i)=>i===1?v-.16:v)],L*1.2,.39);
     beam(timber,a,b,.075);beam(timber,a,e,.08);
     const N=Math.ceil(L/.46);
     for(let i=0;i<N;i++){
       const t=(i+.5)/N;
       const from=a.map((v,k)=>v+(b[k]-v)*t-(k===1?.078:0)), to=e.map((v,k)=>v+(c[k]-v)*t-(k===1?.07:0));
       beam(wood,from,to,.037);
     }
   }
   beam(wood,[-ridge,H,0],[ridge,H,0],.10);
 }
 function villa(x,z,angle){
   group(x,0,z,angle);
   box(render,0,1.62,0,7.3,3.27,5.3,2);
   box(ash,0,.093,.42,7.5,.23,6.6);
   box(wood,0,.20,3.17,7.5,.13,1.18);
   for(const h of [-2.74,-.88,.88,2.74]){
     box(glass,h,1.47,2.67,1.45,2.23,.07);
     for(const s of [-1,1])box(timber,h+.75*s,1.47,2.72,.091,2.37,.15);
     for(const y of [.354,2.60])box(wood,h,y,2.75,1.6,.098,.164);
     if(Math.abs(h)>1.8)for(let i=0;i<15;i++)box(wood,h,.5+i*.137,2.78,1.43,.069,.064);
     else box(wood,h,1.47,2.735,.07,2.23,.08);
   }
   for(const u of [-3.49,-1.73,1.73,3.49]){
      box(timber,u,1.57,3.53,.143,2.74,.143);
      box(dark,u,.35,3.53,.21,.23,.21);
   }
   box(wood,0,2.87,3.53,7.55,.19,.18);
   roof(8.84,7.91,2.99,2.18);
 }
 for(let j=0;j<6;j++)villa(-14.2,11.22-9.593*j,PI/2);
 for(let j=0;j<3;j++)villa(-6.01+j*9.71,13.77,PI);
 for(let j=0;j<3;j++)villa(-7.9+j*9.32,-34.1,0);
 function cabana(x,z,angle=0){
   group(x,0,z,angle);
   box(ash,0,.08,0,4.13,.23,4.14);
   box(wood,0,.224,0,4.18,.109,4.17);
   for(let k=0;k<2;k++)box(deck,0,.061+.07*k,2.52-.27*k,2.77,.128+.072*k,.47);
   for(const i of [-1,1])for(const j of [-1,1]){
     const a=1.71*i,b=1.71*j;
     box(timber,a,1.55,b,.171,2.62,.17);
     box(rail,a,.45,b,.24,.37,.24);
     box(wood,a,2.72,b,.26,.21,.26);
     for(let n=-2;n<=2;n++){
       const f=cyl(cloth,a+i*(.055*n-.151),1.68,b+j*(.042*n-.14),.096,.056,2.27,10);
       f.rotation.z=.076*i;
     }
     cyl(bronze,a-.13*i,1.34,b-.132*j,.188,.188,.10);
     box(wood,0,2.75,b,3.87,.195,.152);
     box(wood,a,2.75,0,.16,.196,3.76);
   }
   for(let i=0;i<10;i++)box(timber,0,2.885,1.82-.40*i,4.13,.075,.087);
   box(wood,0,.48,-.40,2.85,.39,1.86);
   box(cloth,0,.812,-.39,2.86,.32,1.85,1.78,.09);
   for(let i=-1;i<=1;i++)box(i?blue:cloth,.83*i,1.184,-.96,.81,.61,.263,.81,.127).rotation.x=-.22;
   beam(bronze,[0,2.81,0],[0,2.54,0],.016);cyl(glow,0,2.30,0,.16,.142,.416,13);
   roof(5.22,4.91,2.986,1.64);
 }
 cabana(-.8,-21.5);cabana(8,-25.47,-.28);
 cabana(4.55,7.98,PI);
 parent=root;
 for(const [x,z] of [[-8.99,.67],[-8.99,-8.7],[-8.99,-13.64],[12.98,1.55],[12.98,-8.93],[12.98,-13.6],[2.2,-19.02],[8.84,-19.12]]){
   box(timber,x,.243,z,.105,.55,.105);box(glow,x,.565,z,.13,.159,.13);
   box(bronze,x,.673,z,.20,.054,.20);shadow(x,z,.41,.42,.49);
 }
 // Sculpted boulders close the headland beyond the playable shore.
 for(const end of [-34,21])for(let i=0;i<49;i++){
    const x=13.5+rand()*18,z=end+(rand()-.5)*8;
    const g=mesh(new T.DodecahedronGeometry(1,0),i%3?rock:ash,x,-.48,z);
    g.rotation.y=rand()*PI;g.scale.set(1.2+rand()*2,.59+rand()*2,1+rand()*2);
 }
 return function spray(scene){
   const count=540,points=new Float32Array(count*3),params=[];
   for(let i=0;i<count;i++)params.push([rand(),rand()*2*PI,rand()*.98,.12+rand()*.24]);
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(points,3));
   const sp=new T.Points(geo,new T.PointsMaterial({color:0xedffff,size:.022,opacity:.78,transparent:true,depthWrite:false}));
   sp.frustumCulled=false;scene.add(sp);
   return t=>{
     for(let i=0;i<count;i++){
       const [p,angle,amp,h]=params[i],u=(p+t*1.65)%1,[x,z]=fountains[i%2];
       const rad=.022+.22*u*amp;
       points.set([x+rad*cos(angle),.489+4*h*u*(1-u),z+rad*sin(angle)],i*3);
     }
     geo.attributes.position.needsUpdate=true;
   };
 };
}
