/* Fixed low-frequency ambient transport through the real slot, packing seat
 and sun hood. Shared by WebGL and WASM via existing vertex tint, no lights or
 texture reads at frame time. This does not claim dynamic path traced GI. */
import {grid,bounds,radiance} from './gaugeProbeData.js'
const data=Uint8Array.from(atob(radiance),c=>c.charCodeAt(0)),[X,Y,Z]=grid,scale=1.2/255;
const coord=(a,k,dim)=>Math.max(0,Math.min(dim-1.000001,(a-bounds[k])/(bounds[k+3]-bounds[k])*(dim-1)));
export function shadeGauge(b,first){
 const m=b.matrix.elements,sv=[0,0,0],wt=[0,0,0],lo=[0,0,0],nn=[0,0,0],lob=[0,0,0];
 for(let j=first;j<b.p.length/3;j++){let p=j*3,c=j*4,x=b.p[p]-m[12],y=b.p[p+1]-m[13],z=b.p[p+2]-m[14],nx=b.n[p],ny=b.n[p+1],nz=b.n[p+2];
 for(let k=0;k<3;k++){let v=4*k;nn[k]=nx*m[v]+ny*m[v+1]+nz*m[v+2];lob[k]=2*k+(nn[k]<0?1:0);let q=coord(x*m[v]+y*m[v+1]+z*m[v+2]+nn[k]*.059,k,grid[k]);lo[k]=Math.floor(q);wt[k]=q-lo[k];sv[k]=0}
 for(let dz=0;dz<2;dz++)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
 let w=(dx?wt[0]:1-wt[0])*(dy?wt[1]:1-wt[1])*(dz?wt[2]:1-wt[2]);
 let address=((lo[2]+dz)*Y*X+(lo[1]+dy)*X+lo[0]+dx)*18;
 for(let k=0;k<3;k++){let v=address+lob[k]*3,f=w*nn[k]*nn[k];sv[0]+=f*data[v];sv[1]+=f*data[v+1];sv[2]+=f*data[v+2]}}
 for(let k=0;k<3;k++)b.c[c+k]*=.59+.43*sv[k]*scale;
 }
}

