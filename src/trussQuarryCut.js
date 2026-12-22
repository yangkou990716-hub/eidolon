import {T} from './world.js'
// Split-bed quarry. The rock continues the load court's existing masonry:
// one continuous folded unit, with a cross section exposed in two directions.
// Steep knife edges, not new walkable palms or decorative bridge silhouettes.
export function buildTrussQuarryCut({root,Batch}){
 let b=new Batch(),parts={},start=0;const mark=k=>{parts[k]=[start,b.i.length];start=b.i.length};
 const col={shale:0x556167,shadow:0x414954,blue:0x737c83,face:0x89908b,wash:0xa1a695,sun:0xbfc0a8,iron:0x8e7765,calc:0xc9c5ae,split:0x3f4750};
 // [X,Z,skyline,lowest exposed level] along the real cut; a narrower
 // scarf is left behind the pressure-court arch so its gauges still win.
 const spine=[[153,-149,29.4,8.8],[156,-149.4,32.8,7.8],[159,-149.5,31.9,7.1],[160.6,-149.8,28.5,6.5],[163.3,-149.6,22.5,6.1],[165.1,-149.8,26.8,5.4],[168.6,-151,31.7,5.0],[172.8,-152,33.1,6.8],[176.1,-153,29.6,7.7],[181.5,-154.6,24.5,7.4],[184.8,-155.4,20.5,6.9],[188.8,-157.1,16.1,6.5],[193.1,-158.6,17.7,5.8],[196,-159,18.4,5.2],
 [201,-161.5,17.8,4.1],[209,-164.7,14.7,3.8],[216,-163.8,12.4,3.6],[223,-161.6,15.9,4.0],[228,-156.3,18.3,5.1],[230,-148.2,19.2,5.7],[230,-141.1,22.8,6.6],
 [230,-132,27.8,7.1],[230,-129.9,30.4,7.3],[229.9,-125.8,31.2,7.0],[230,-123.3,33.5,6.6],[230.4,-121.1,32.1,6.8],[230.6,-119.8,30.3,7.0],[230.9,-116.2,24.1,7.0],[230.6,-112.5,28.7,7.4],[230.1,-108.9,29.1,8.4],[230,-106.3,25.6,8.8]];
 // Each transverse slice keeps the SAME world bedding plane. In plan, the
 // rock face steps outside at a fault (the grey bands are not copies
 // of the silhouette). Under the old court the low join remains solid.
 // Recess the western bank behind the full hinge-camera sweep. Keep the
 // eastern working face west of the future condensation district.
 for(let i=0;i<=14;i++){const weight=Math.min(1,Math.max(0,(14-i)/5));spine[i][1]-=20*weight;spine[i][2]-=6.4*weight;}
 const sec=[];
 for(let i=0;i<spine.length;i++){
  let [x,z,h,base]=spine[i],a=spine[Math.max(0,i-1)],e=spine[Math.min(i+1,spine.length-1)],l=Math.hypot(e[0]-a[0],e[1]-a[1]);
  sec.push({x,z,h,base,nx:-(e[1]-a[1])/l,nz:(e[0]-a[0])/l,i,ext:.46+1.10*Math.sin(i*.77+.43)+.39*Math.sin(i*1.93+.43)});
 }
 const tint=(c,f)=>{let t=0;for(let i of [0,8,16])t|=Math.min(255,Math.round((c>>i&255)*f))<<i;return t;};
 const tri=(c,A,E,F)=>{let ab=E.map((v,i)=>v-A[i]),ac=F.map((v,i)=>v-A[i]);let ax=ab[1]*ac[2]-ac[1]*ab[2],ay=ab[2]*ac[0]-ac[2]*ab[0],az=ab[0]*ac[1]-ac[0]*ab[1];if(ax*ax+ay*ay+az*az<1e-15)return;b.face(c,A,E,F,F);b.i.length-=3;};
 const quad=(C,A,E,F,G)=>{tri(C,A,E,F);tri(C,A,F,G);};
 const bands=[[-2,.5,0x576064],[8.5,.42,0x58696d],[11.7,.9,0x63787b],[13.1,.15,0x9a9c8f],[14.2,.65,0x637579],[17.2,.48,0x667477],[19.8,.95,0x788486],[20.7,.12,0xb9b6a0],[21.09,.08,0x777974],[22.7,.76,0x737e7d],[25.6,.4,0x8b8f87],[27.1,.1,0xa2a395],[30,.74,0x818d8a],[33.2,.2,0x9b9f91],[45,.0,0x989989]];
 const levels=[...new Set([...bands.map(b=>b[0]),...bands.slice(1).map((b,i)=>bands[i][0]+.83*(b[0]-bands[i][0])),23.7,26.9,29.3,31.1])].sort((a,b)=>a-b);
 const clamp=(x,a,c)=>Math.min(c,Math.max(a,x)),slope=(s,e,t)=>Object.fromEntries(Object.keys(s).map(k=>[k,s[k]+(e[k]-s[k])*t])),key=t=>[t[0],t[1],t[2]].map(q=>Math.fround(q)).join('/');
 function bed(y){let j=0;while(j<bands.length-2&&y>=bands[j+1][0])j++;const [z,r,C]=bands[j],[h,n]=bands[j+1],u=clamp((y-z)/(h-z),0,1);
  return {d:(u<=.83?r*.95+.19*u/.83:r*.95+.19+(n*.95-r*.95-.19)*(u-.83)/.17),c:u<.83?C:tint(C,n<r?1.08:.88)};
 }
 const cuts=new Set([1,2,6,7,22,23,24,28]),rings=[];
 for(let i=0;i<sec.length-1;i++){const s=sec[i],e=sec[i+1],scar=cuts.has(i);
  // One shared profile at each slice. Top, rear, heel and cut faces use the
  // SAME vertices. Wedge pits displace the cliff itself, not overlaid quads.
  for(let u of (scar?[0,.27,.43,.59,.82]:[0,.51]))rings.push(section(s,e,i,u));
 }rings.push(section(sec.at(-2),sec.at(-1),sec.length-2,1));
 function section(s,e,i,u){const t=slope(s,e,u),h=t.h+Math.sin(Math.PI*u)*(i%3===1?1.07:-.29),base=t.base,dip=1.65*Math.sin(t.i*.30-.65)+.43*Math.cos(t.i*.91),ledge=.30*Math.cos(t.i*.6)-((i%5===1)?Math.sin(u*Math.PI)**12*.42:0),vert=[],clr=[],xy=[];
  function add(y,d,c){xy.push(new T.Vector2(d,y));vert.push([t.x+t.nx*d,y,t.z+t.nz*d]);clr.push(c);}
  for(let j=0;j<levels.length;j++){const y=clamp(levels[j]+dip,base,h),Z=y-dip,next=(levels[j]+(levels[j+1]??levels[j]))/2;
   const depth=cuts.has(i)?clamp(1-Math.abs(u-.43)/.100,0,1)*clamp((h-y-.32)/.38,0,1)*clamp((1.85-h+y)/.52,0,1):0;
   add(y,t.ext+ledge+bed(Z).d-.57*depth,tint(bed(next).c,.976+.042*Math.cos(t.i*.62+next*.18)));
  }
  clr[clr.length-1]=0xb7b8a7;
  const bottom=-1.6-3.7*Math.cos(t.i*.72)**2-3.2*Math.cos(t.i*1.03)**6,toe=2.1+1.3*Math.cos(t.i*.73)+.36*Math.sin(t.i*2),pitch=base-1.62-.63*Math.sin(t.i*.96);
  add(h-.34,-3.4,0x5b6467);add(bottom,-3.4,0x495351);add(bottom,t.ext-.5,0x626d68);add(pitch,t.ext+toe,0x858b7b);
  return {v:vert,c:clr,xy};
 }
 // End caps keep the front's full folded profile, including thin bed wedges.
 function cap(n,r){const ring=[],xy=[];for(let j=0;j<r.v.length;j++){if(!ring.length||key(r.v[j])!==key(ring.at(-1))){ring.push(r.v[j]);xy.push(r.xy[j]);}}
  const winding=T.ShapeUtils.area(xy)>0?1:-1;
  for(let t of T.ShapeUtils.triangulateShape(xy,[])){let [a,b,c]=t;if(Math.sign(xy[b].clone().sub(xy[a]).cross(xy[c].clone().sub(xy[a])))!==(n===0?winding:-winding))t=[c,b,a];
   const centre=ring[t[0]].map((x,k)=>(x+ring[t[1]][k]+ring[t[2]][k])/3);
   for(let s=0;s<3;s++){const i=t[s],j=t[(s+1)%3],v=xy[j].clone().sub(xy[i]),l=v.lengthSq(),on=[];
    // Earcut may omit a straight segment's intermediate geological plane.
    // Split the cap to match every one of the body's actual boundary vertices.
    for(let q=0;q<xy.length;q++){const w=xy[q].clone().sub(xy[i]),u=w.dot(v)/l;if(u>=-1e-10&&u<=1+1e-10&&Math.abs(w.cross(v))<1e-9)on.push([u,q]);}
    on.sort((p,q)=>p[0]-q[0]);for(let m=1;m<on.length;m++)tri(0x737e79,centre,ring[on[m-1][1]],ring[on[m][1]]);
   }
  }}
 cap(0,rings[0]);
 for(let i=1;i<rings.length;i++){const a=rings[i-1],e=rings[i];for(let j=0;j<a.v.length;j++){const k=(j+1)%a.v.length;quad(a.c[j],a.v[j],e.v[j],e.v[k],a.v[k]);}}
 cap(1,rings.at(-1));
 mark('folded quarry bed including real hammered recesses, closed heel and daylight notch');
 const core=b,mainParts=parts;b=new Batch();parts={};start=0;
 function foot(A,E,wa,wb,h){const dx=E[0]-A[0],dz=E[2]-A[2],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l,P=(a,w,d,y)=>[a[0]+nx*w*d,a[1]+y,a[2]+nz*w*d],s=[P(A,wa,-1,0),P(A,wa,1,0),P(A,wa*.78,1,-h),P(A,wa*.78,-1,-h)],e=[P(E,wb,-1,0),P(E,wb,1,0),P(E,wb*.78,1,-h),P(E,wb*.78,-1,-h)];
 for(let j=0;j<4;j++){const k=(j+1)%4;quad([0x778781,0x505c5d,0x465254,0x606d6b][j],s[j],s[k],e[k],e[j]);}quad(0x616c6c,...s.slice().reverse());quad(0x68726e,...e);}
 foot([160.15,10.1,-126],[155.6,8.4,-169.6],1.12,2.47,3.75);foot([181,11.1,-128],[183.5,7.5,-171.0],1.35,3.25,4.11);foot([214,9.21,-151],[228,8.10,-155.9],1.6,2.35,3.3);mark('three closed footing tails below existing quarry supports');
 // Keep genuinely sharp bedding edges, but do not upload duplicated or
 // unused vertices from triangle clipping. Identical float attributes only.
 function compact(b){const p=[],n=[],c=[],i=[],vertices=new Map(),remap=new Map();
 for(const old of b.i){
  let id=remap.get(old);if(id===undefined){const pp=b.p.slice(3*old,3*old+3),nn=b.n.slice(3*old,3*old+3),cc=b.c.slice(4*old,4*old+4),k=[...pp,...nn,...cc].map(Math.fround).join('/');
   id=vertices.get(k);if(id===undefined){id=p.length/3;vertices.set(k,id);p.push(...pp);n.push(...nn);c.push(...cc);}remap.set(old,id);}
  i.push(id);
 } b.p=p;b.n=n;b.c=c;b.i=i;return b;}
 const mesh=compact(core).bake(root);mesh.name='楔岩・開採層剖面';mesh.userData.quarryParts=mainParts;
 const footbed=compact(b).bake(mesh);footbed.name='楔岩・埋接基岩';footbed.userData.quarryParts=parts;
 return {mesh};
}
