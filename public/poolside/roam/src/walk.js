// Coordinates in estimated metres. Yaw zero points down the deck (-Z).
export const rad=Math.PI/180,clamp=(a,l,h)=>Math.min(h,Math.max(l,a));
export const home=[1.015,4.68,-1.48,-10];
export const spots={
  'First table':home, 'Loungers':[1.30,-7.58,-39,-11],
  'Pavilion':[1.4,-17.47,181,-6], 'Garden':[-8.21,-7.62,90,-8],
  'Across the pool':[11.55,-12.58,-118,-7], 'Shore':[17.3,-6,55,-4]
};
export function valid(x,z){
 if(x< -8.72||x>18.66||z< -18.6||z>5.24)return false;
 // Water and planted borders. Leave crossings at the stepping stones and sand paths.
 if(x>1.96&&x<10.49&&z> -16.28&&z<1.25)return false;
 if(x< -1.96&&x> -7.54&&z> -16.28&&z<2.25&&Math.abs(z+7.62)>.38)return false;
 if(x>12.62&&x<15.68&&![3.32,-6,-17.48].some(v=>Math.abs(z-v)<.60))return false;
 if(Math.abs(x-.03)<.74&&Math.abs(z)<.74)return false;
 if(Math.abs(x+.15)<.74&&Math.abs(z+3.2)<.74)return false;
 if(x<.48&&x> -2.16&&z< -4.45&&z> -14.33&&Math.abs(z+7.62)>.33)return false;
 return true;
}
export function move(p,fwd,right){
 const a=p.yaw*rad,n=Math.max(1,Math.ceil(Math.hypot(fwd,right)/.065));
 const dx=(Math.sin(a)*fwd+Math.cos(a)*right)/n,dz=(-Math.cos(a)*fwd+Math.sin(a)*right)/n;
 for(let i=0;i<n;i++){
  if(valid(p.x+dx,p.z))p.x+=dx;
  if(valid(p.x,p.z+dz))p.z+=dz;
 }
}
// Each segment has explicit endpoints and duration, so slow frames cannot cut corners.
const route=[home,[1.26,.62,-25,-13],[1.23,-2.46,-23,-9],[1.25,-5,-17,-7],
 [1.32,-8.7,30,-6],[1.28,-13.7,18,-5],[1.4,-17.48,72,-4],
 [5.2,-17.48,139,-5],[10.4,-17.48,170,-7],[11.56,-16.35,183,-6],
 [11.56,-11.6,224,-5],[11.56,-6,255,-6],[11.56,-1,208,-5],
 [11.56,3.25,247,-6],[8.4,3.52,301,-6],[3.54,3.88,323,-7],[home[0],home[1],358.52,home[3]]];
const parts=route.slice(1).map((b,i)=>{
 const a=route[i];
 return {a,b,dt:Math.max(Math.hypot(b[0]-a[0],b[1]-a[1])/1.94,Math.abs(b[2]-a[2])/34)};
});
export const duration=parts.reduce((n,p)=>n+p.dt,0);
export function follow(t){
 for(const {a,b,dt} of parts){
  if(t<=dt){
   const u=clamp(t/dt,0,1),s=u*u*(3-2*u);
   return a.map((v,i)=>v+(b[i]-v)*(i<2?u:s));
  }
  t-=dt;
 }
 return home;
}
