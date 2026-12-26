// Reconstructed planting, in metres. Only the two island centres and the
// relative layout come from the camera sweep. Plant shapes are generated.
import * as THREE from 'three';

const vec = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const rgb = hex => new THREE.Color(hex);
const up = vec(0,1,0), tau = Math.PI * 2;
const polar = (a,r=1,h=0) => vec(Math.cos(a)*r,h,Math.sin(a)*r);
const along = (p,d,k,h=0) => vec(p.x+k*d.x,p.y+k*d.y+h,p.z+k*d.z);
const shade = (c,f) => c.clone().multiplyScalar(f);
const blend = (a,b,t) => a.clone().lerp(b,t);

// Batch the whole garden by material. Branch tips, stems and leaflets get
// their own vertices so overlapping canopies retain depth in the sun map.
function batch(name, material) {
  const positions=[], uvs=[], colors=[], indices=[];
  function point(p,c,u=0,v=0) {
    const i=positions.length/3;
    positions.push(p.x,p.y,p.z);
    colors.push(c.r,c.g,c.b);
    uvs.push(u,v);
    return i;
  }
  function quad(a,b,c,d){ indices.push(a,b,d,b,c,d); }
  function finish(scene){
    if (!positions.length) return;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    positions.length=uvs.length=colors.length=indices.length=0;
  }
  return { point, quad, indices, finish };
}

export function addGarden(scene,kit){
  let seed=0x7c1e;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rand=(a,b)=>a+(b-a)*rnd();
  const drift=k=>rand(-k,k);
  const choose=a=>a[Math.floor(rnd()*a.length)];
  const green=(a,b)=>blend(rgb(a),rgb(b),rnd());
  const bark=batch('Coconut trunks and coastal almond boughs',
    kit.mat('bark',{color:0xffffff,vertexColors:true,roughness:.96}));
  const leaves=batch('Fronds, rosettes and understorey',new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.74,side:THREE.DoubleSide,emissive:0x0a1005
  }));
  const atlas=kit.tex?.branches;
  const crowns=atlas ? batch('Layered crowns and ground cover',new THREE.MeshStandardMaterial({
    vertexColors:true,map:atlas,alphaTest:.39,side:THREE.DoubleSide,roughness:.91,emissive:0x080d04
  })) : null;
  const planter=batch('Beach garden walls',new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.91
  }));

  // Parallel-transport ring axes along a slightly bent stem to avoid seams
  // when it tilts. The first and last vertex of each ring share coordinates.
  function stem(target,path,radii,tints,sides,grain=0){
    const yAxis=path.at(-1).clone().sub(path[0]).normalize();
    let u=Math.abs(yAxis.y)<.85 ? vec().crossVectors(up,yAxis).normalize() : vec(1,0,0);
    const uv0=rnd(), phase=rand(0,tau);
    let distance=rnd();
    for(let i=0;i<path.length;i++){
      const p=path[i];
      if(i)distance+=p.distanceTo(path[i-1]);
      const axis=path[Math.min(i+1,path.length-1)].clone()
        .sub(path[Math.max(0,i-1)]).normalize();
      const w=vec().crossVectors(axis,u).normalize();
      u=vec().crossVectors(w,axis);
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides, ripple=Math.sin(a*3+phase)+.55*Math.cos(a*5+distance);
        const r=radii[i]*(1+grain*ripple);
        const at=along(along(p,u,r*Math.cos(a)),w,r*Math.sin(a));
        const c=shade(tints[i],1+grain*ripple*.9);
        const circum=uv0+a*radii[0];
        const k=grain>.05 ? target.point(at,c,distance,circum) : target.point(at,c,circum,distance);
        if(i&&j)target.quad(k-sides-2,k-sides-1,k,k-1);
      }
    }
  }
  function wood(a,b,r1,r2,c,segments=5,bulk=.25){
    const d=b.clone().sub(a);
    const bow=polar(rand(0,tau),bulk*d.length()*.32,drift(.03));
    const at=t=>along(a,d,t).addScaledVector(bow,4*t*(1-t));
    if(r1>.049){
      const path=[],radius=[],tone=[];
      for(let i=0;i<5;i++){
        const t=i*.25;
        path.push(at(t));
        radius.push(THREE.MathUtils.lerp(r1,r2,t)*[1.12,1,.95,1.08,1][i]);
        tone.push(shade(c,rand(.73,1.08)));
      }
      stem(bark,path,radius,tone,segments,.1);
    }else{
      stem(bark,[a,at(.5),b],[r1,r1*.55+r2*.45,r2],[shade(c,.78),c,c],segments,.065);
    }
    return at;
  }

  // Curved blade, with edges offset progressively from a raised central vein.
  function blade(a,b,c,side,width,tint){
    const ax=along(a,side,-width*.24),bx=along(a,side,width*.24);
    const k=leaves.point(ax,shade(tint,.42));
    leaves.point(bx,shade(tint,.53));
    leaves.point(along(b,side,width),tint);
    leaves.point(along(b,side,-width),shade(tint,.83));
    leaves.point(c,shade(tint,1.16));
    leaves.quad(k,k+1,k+2,k+3);
    leaves.indices.push(k+3,k+2,k+4);
  }
  function rosette(p,size,count=15,a=0x233715,b=0x879839){
    const phase=rand(0,tau);
    for(let j=0;j<count;j++){
      const t=j/count,az=phase+j*2.4+drift(.2);
      const radial=polar(az),side=polar(az+Math.PI/2,1,drift(.31));
      const span=size*rand(.63,1.04),spread=span*(.18+.73*t);
      const mid=along(p,radial,spread*.48,span*(.61-t*.23));
      const tip=along(p,radial,spread,span*(1-.97*t));
      blade(p,mid,tip,side,span*rand(.055,.109),shade(green(a,b),1.1-.31*t));
    }
  }
  function coconut(p,size){
    const color=green(0x6c7626,0x918044);
    const axis=polar(rand(0,tau),.55,-1).normalize();
    stem(leaves,[-.86,-.34,.45,1.1].map(t=>along(p,axis,t*size)),
      [.012,.72*size,.66*size,.005],[color,color,shade(color,.74),shade(color,.61)],5);
  }

  function frond(crown,az,age,size,near){
    const d=polar(az),cross=polar(az+Math.PI/2);
    const bend=drift(.57)*size;
    const spread=size*(.57+3.84*Math.sin(age*2.45))*rand(.89,1.09);
    const rise=size*(3.94-2.63*age);
    const sag=size*(.73+3.81*age+drift(.34));
    const spine=t=>along(along(crown,d,spread*(t+.29*t*(1-t)),t*(rise-sag*t)),cross,t*t*bend);
    const tint=age>.93 ? green(0x886135,0x685524)
      : shade(green(0x3a6126,0x78902c),1.18-.57*age);
    const rib=blend(tint,rgb(0xab913f),.43);
    const path=[],r=[],c=[];
    for(let j=0;j<=7;j++){
      const t=j/7;
      path.push(spine(t));
      r.push(size*(.008+.058*(1-t)**2));
      c.push(blend(rib,tint,t));
    }
    stem(leaves,path,r,c,3);
    const n=near?51:32;
    for(const sign of [-1,1]){
      for(let j=0;j<n;j++){
        if(rnd()<.041)continue;
        const t=.082+.905*(j+rand(0,.66))/n;
        const origin=spine(t);
        const len=size*(.19+.88*Math.sin(t*Math.PI)**.77)*rand(.85,1.06);
        const spread=len*rand(.65,.93)*(1-.34*t);
        const advance=len*(.18+.56*t+drift(.072));
        const droop=len*(.34+.67*age+.16*Math.sin(j*.53)+drift(.145));
        const end=along(along(origin,d,advance),cross,spread*sign,-droop);
        const mid=along(along(origin,d,.45*advance),cross,.53*spread*sign,.065*len-.24*droop);
        const side=d.clone().addScaledVector(cross,-sign*.48*t);
        side.y=rand(-.38,.27)+.25-age*.52;
        blade(origin,mid,end,side,(near ? .034 : .047)*size*rand(.74,1.14),shade(tint,rand(.61,1.18)));
      }
    }
  }
  function palm(x,z,height,leanX,leanZ,near=true,y=0){
    const root=vec(x,y-.055,z),curve=drift(.45);
    const centre=t=>vec(x+leanX*t+curve*Math.sin(3.14*t),
      root.y+t*height,z+leanZ*t-.4*curve*Math.sin(3.14*t));
    const scale=rand(.91,1.11),rings=near?31:20;
    const path=[],r=[],c=[];
    const knot=green(0xada393,0xd2cec1);
    for(let j=0;j<rings;j++){
      const tint=shade(knot,rand(.83,1.1));
      const radius=scale*(.145+.108*Math.exp(-j*.56)+.033*Math.exp((j-rings)*.24));
      for(const k of [0,.18,.94]){
        path.push(centre((j+k)/rings));
        r.push(radius*(k===0 ? .992 : k===.18 ? 1.04 : 1));
        c.push(shade(tint,(k===0 ? .68 : k===.18 ? 1.05 : 1)*(.64+.36*Math.min(1,j*.21))));
      }
    }
    stem(bark,path,r,c,near?11:8,.028);
    const crown=centre(1),n=near?24:18;
    for(let k=0;k<n;k++){
      const az=k*2.4+drift(.11);
      const age=(k+.5)/n;
      const base=along(crown,up,.18-.64*age);
      frond(base,az,age,scale*rand(.86,1.05),near);
      if(near&&k%2===0)coconut(base.clone().add(polar(az,.27,-.36)),rand(.13,.19));
    }
    // Fibres on old leaf bases at the crown.
    for(let j=0;j<22;j++){
      const az=rand(0,tau),size=rand(.24,1.02);
      blade(crown,along(crown,polar(az),.29,-.28),along(crown,polar(az),.31,-size-.47),
        polar(az+Math.PI/2),.044,green(0x694b2a,0x88663d));
    }
    if(near&&y===0)kit.shadow(x,z,1.95,1.73,.63);
  }

  // Bend a leafy twig around its own axis, then lean it out from one of
  // the terminal branches. No camera-facing geometry or per-frame updates.
  function spray(origin,az,lean,length,tone){
    if(!crowns){
      const tip=along(origin,polar(az),length*Math.sin(lean),length*Math.cos(lean));
      blade(origin,origin.clone().lerp(tip,.6),tip,polar(az+Math.PI/2),length*.31,
        green(0x314125,0x6b8334));
      return;
    }
    const axis=polar(az,Math.sin(lean),Math.cos(lean));
    const side=polar(az+Math.PI/2).applyAxisAngle(axis,drift(.95));
    const normal=vec().crossVectors(side,axis);
    const width=length*rand(.78,1.13)*.5;
    const ux=choose([0,.5]),vy=choose([0,.5]),flip=rnd()<.5;
    const bend=drift(.23);
    for(let row=0;row<=2;row++){
      const t=row*.5;
      const p=along(along(origin,axis,t*length),normal,bend*t*t*length);
      const color=shade(tone,.51+.57*t);
      for(let col=0;col<=1;col++){
        const u=flip ? 1-col : col;
        const k=crowns.point(along(p,side,width*(col*2-1)),color,
          ux+.005+.49*u,vy+.005+.49*t);
        if(row&&col)crowns.quad(k-3,k-2,k,k-1);
      }
    }
  }
  function tuft(p,a,span,light,count,tree){
    for(let i=0;i<count;i++){
      const az=a+i*2.3999+drift(.24);
      const lean=tree?rand(.26,1.94):rand(.07,1.18);
      const tint=shade(green(0xe6edd1,0xeaf6ff),light*rand(.76,1.25));
      spray(p,az,lean,span*rand(.75,1.16),tint);
    }
  }

  function almond(x,z,size,dx,dz){
    const foot=vec(x,-.025,z),trunk=green(0x78685b,0x938374);
    const fork=vec(x+dx,.92*size,z+dz);
    const mid=vec(x+dx*.28,.51*size,z+dz*.48);
    const r=rand(.18,.24)*size/3;
    stem(bark,[foot,along(foot,up,.4),mid,fork],
      [1.65*r,1.1*r,r,r*.8],[shade(trunk,.52),trunk,trunk,shade(trunk,.72)],11,.16);
    for(let i=0;i<7;i++){
      const az=rand(0,tau);
      wood(along(foot,up,rand(.28,.61)),along(foot,polar(az),rand(.44,.97),.018),
        .59*r,.01,trunk,5);
    }
    // Uneven, layered horizontal branching, with one higher central leader.
    const phase=rand(0,tau);
    for(let j=0;j<6;j++){
      const a=j*2.4+phase;
      const h=j===5?1.1:rand(.24,.86);
      const from=mid.clone().lerp(fork,j===5 ? 1 : rand(.13,1));
      const to=along(fork,polar(a),size*(j===5 ? .22 : rand(.36,.72)),size*h);
      const radius=r*rand(.37,.68);
      const limb=wood(from,to,radius,.053,shade(trunk,.89),7,.46);
      if(j%3===1){
        const node=limb(.36);
        rosette(node,.48,13);
        const lateral=along(node,polar(a+1.28),.93,.24);
        wood(node,lateral,.042,.008,trunk,5);
        tuft(lateral,a,.93,.78,5,true);
      }
      for(let k=0;k<4;k++){
        const a1=a+rand(-1.25,1.25);
        const arm=limb(k===0 ? 1 : rand(.54,.94));
        const twig=along(arm,polar(a1),rand(.21,.53)*size,rand(.02,.53)*size);
        wood(arm,twig,.057,.019,trunk,5);
        for(let l=0;l<3;l++){
          const a2=a1+(l-1)*1.4+drift(.33);
          const bud=along(twig,polar(a2),rand(.07,.31)*size,rand(-.06,.15)*size);
          wood(twig,bud,.024,.007,shade(trunk,.86),3);
          const light=.6+.73*THREE.MathUtils.clamp((bud.y/size-1.15)/1.23,0,1);
          tuft(bud,a2,rand(.34,.49)*size,light,5,true);
        }
      }
    }
    kit.shadow(x,z,2.14,1.72,.57);
  }

  // Dense foliage beds hide the wall bases. Keep the openings at each
  // crossing free so the view down the stepping stones reaches the sea.
  function bed(x,z,dx,dz,height,ground=0){
    const nx=Math.ceil(dx/(.65*height)),nz=Math.ceil(dz/(.62*height));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const at=vec(x+dx*((i+.5+drift(.33))/nx-.5),ground,z+dz*((j+.5+drift(.33))/nz-.5));
      tuft(at,rand(0,tau),height*rand(.68,1.16),rand(.69,1.23),8,false);
      if(rnd()<.14)rosette(at,height*.79,12,0x32421e,0x889842);
    }
    if(!ground)kit.shadow(x,z,dx*1.6+height,dz*1.6+height,.54);
  }
  // Jointed banana blades, with a raised central vein and occasional
  // splits on the outer edge. Taper both the width and height at the tip.
  function broadBlade(root,mid,tip,side,size,tone){
    const count=8;
    const arc=t=>root.clone().lerp(mid,t).lerp(mid.clone().lerp(tip,t),t);
    const vein=blend(tone,rgb(0xc1ca57),.35);
    for(let sign of [-1,1]){
      for(let i=0;i<=count;i++){
        const t=i/count,center=arc(t);
        const width=size*.158*(.045+Math.sin(Math.PI*t)**.61);
        const rim=along(center,side,sign*width,width*(-.24+.23*sign+drift(.16)));
        if(rnd()<.1)rim.lerp(center,.47);
        const k=leaves.point(center,shade(vein,.68+.46*t));
        leaves.point(rim,shade(tone,rand(.61,1.03)));
        if(i)leaves.quad(k-2,k-1,k+1,k);
      }
    }
  }
  function ginger(x,z,size){
    const lower=vec(x,.03,z);
    rosette(lower,.66*size,12);
    for(let j=0;j<7;j++){
      const a=j*2.4+drift(.23),side=polar(a+Math.PI/2,1,drift(.38)),d=polar(a);
      const top=along(lower,d,rand(.05,.37)*size,rand(.56,1)*size);
      const mid=along(top,d,.25*size,.38*size),end=along(mid,d,.31*size,rand(-.13,.49)*size);
      const c=green(0x235526,0x728832);
      blade(lower,top.clone().lerp(lower,.54),top,side,.016*size,c);
      broadBlade(top,mid,end,side,size,c);
      if(j===0||j===4){
        const flower=along(top,d,.14*size,.11*size);
        for(let k=0;k<5;k++){
          const dir=polar(a+k*2.4);
          const q=along(flower,dir,.067,.088);
          blade(flower,q,along(q,dir,.02,rand(.021,.085)),polar(a+k*2.4+Math.PI/2),
            .029,green(0xfb6824,0xffad31));
        }
      }
    }
  }
  function planterBox(z,length){
    const x=13.66,w=1.16,h=.36;
    const cream=rgb(0xf2eada),soil=rgb(0x4b382a);
    // Face-dependent vertex tints add contact darkening below the top lip.
    function cuboid(cx,cy,cz,w,h,l,color){
      const g=new THREE.BoxGeometry(w,h,l);
      const v=g.attributes.position;
      let first;
      for(let i=0;i<v.count;i++){
        const k=planter.point(vec(cx+v.getX(i),cy+v.getY(i),cz+v.getZ(i)),
          shade(color,v.getY(i)>0?1:.70));
        if(i===0)first=k;
      }
      for(const i of g.index.array)planter.indices.push(first+i);
      g.dispose();
    }
    cuboid(x,h*.5,z,w,h,length,cream);
    cuboid(x,h+.006,z,w-.17,.022,length-.18,soil);
    kit.shadow(x,z,w*1.9,length*1.53,.61);
    bed(x,z,w-.37,length-.31,.53,h+.017);
    for(let j=0;j<6;j++)rosette(vec(x+drift(.3),h+.017,z+drift(length*.4)),rand(.35,.69),12);
  }

  // The two pool islands, beach palms, and the garden behind the camera.
  palm(-5.95,-2.45,6.9,-.84,-.35,true,.105);
  palm(-4.7,-13.3,7.78,.63,-.41,true,.105);
  palm(14.36,-4.64,7.62,1.08,.29);
  palm(13.74,-14.53,6.43,.96,-1.15);
  palm(14.72,-16.15,8.27,1.72,-.44);
  palm(14.49,6.95,8.63,1.83,.82);
  palm(-9.54,-10.47,8.83,.9,-.72,false);
  palm(-6.42,-21.12,7.72,1.04,.44,false);
  palm(5.12,-23.91,7.01,-.91,1.83,false);
  palm(8.85,9.55,8.34,-1.24,-.64,false);
  palm(-5.91,7.96,6.32,-.94,.92,false);
  palm(14.67,-23.11,8.41,2.47,-.53,false);

  almond(14.32,-8.15,3.01,-.61,-.67);
  almond(13.82,.88,3.37,.91,.25);
  almond(13.84,-20.18,2.96,.16,.58);
  almond(4.46,-19.06,2.8,.21,.44);
  almond(-4.93,-19.4,3.14,-.48,.66);
  almond(-9.45,-2.36,3.07,.57,-.66);
  almond(-9.51,-15.47,2.62,.41,.25);
  almond(-2.17,7.61,3.31,.32,-.53);
  almond(9.55,7.92,3.15,-.36,.48);
  almond(1.11,-27.56,3.81,-.46,.29);

  // Fringing shrubs at the island edge, above the reflecting pond.
  for(let j=0;j<13;j++){
    const p=vec(-4.7,.105,-13.3).add(polar(j*tau/13,.49));
    tuft(p,j,.48,1.04,6,false);
    if(j%2===0)rosette(p,.37,11);
  }
  for(let j=0;j<23;j++){
    const a=j*tau/23;
    const start=vec(-5.95,rand(.27,.63),-2.45).add(polar(a,.156));
    const end=vec(-5.95,.096,-2.45).add(polar(a,rand(.32,.65)));
    wood(start,end,rand(.011,.032),.008,green(0x694634,0x897463),4);
  }
  planterBox(-1.86,3.21);
  planterBox(-11.45,3.7);
  for(const [x,z,dx,dz,h] of [
    [13.77,1.17,1.07,1.78,.63],[14.1,-4.35,1.21,1.12,.74],
    [13.87,-8.17,1.18,1.72,.59],[14.09,-15.09,1.2,2.11,.68],
    [14.06,-22.38,1.4,6.34,.82],[14.18,8.46,1.62,6.53,.74],
    [-9.78,-1.28,.65,6.18,.77],[-9.78,-11.84,.67,9.08,.81],
    [-9.79,-20.35,.76,3.88,.92],[-9.62,6.72,.81,3.31,.72],
    [-6.19,-21.58,3.82,4.72,1.17],[4.05,-22.97,2.15,5.28,1.21],
    [1.21,-27.18,27.63,3.85,1.86],[.04,-30.05,31.79,3.7,2.84],
    [-4.5,10.11,11.15,3.79,1.23],[-5.29,6.83,5.11,2.36,.72],
    [8.78,6.91,2.8,2.51,.8]
  ])bed(x,z,dx,dz,h);
  for(const [x,z,s] of [
    [-9.58,-3.83,1.19],[-9.75,.31,1.01],[-9.73,-8.02,1.09],
    [-9.69,-13.68,1.18],[-9.86,-15.51,.96],[-9.78,6.42,1.14],
    [-5.53,-19.51,1.24],[-6.92,-20.02,.87],[3.77,-20.22,1.28],
    [7.81,-21.31,1.28],[13.81,5.7,.95],[13.74,-21.15,.82],
    [7.6,6.11,1.04],[-5.5,6.13,1.16],[-3.13,7.62,1.33]
  ])ginger(x,z,s);
  for(const [x,z] of [[-9.29,-1.3],[-9.35,-9.46],[-9.49,-14.45],[-5.4,-19.9],
    [13.62,-3.92],[13.31,-8.51],[13.58,-15.51],[4.27,-19.31],[14.56,1.12]]){
    for(let j=0;j<5;j++)rosette(vec(x+drift(.26),.03,z+drift(.52)),rand(.4,.85),16);
  }
  for(const group of [bark,leaves,crowns,planter])group?.finish(scene);
}
