import {scene,cam,ren,group,Batch,ivory,pearl,old,ink,slate,teal,brass,gold,light,red,PI,H,TAU,clamp,mix,smooth,sin,cos,abs,min,max,atan2,v,halo} from './world.js';
import {gear,ticks,arch,pillar,spire,finial,pier,orrery,drift} from './works.js';
import {pose,unit,floor,walkable} from './kinetics.js';
const sides=[-1,1],blue=0x60e7ed,bronze=0x87503a,green=0x337855;
const radial=(n,fn)=>{for(let i=0;i<n;i++)fn(TAU*i/n,i)};
const landmark=m=>{m.traverse(o=>o.userData.landmark=true);return m};
const build=(b,parent,x=0,y=0,z=0)=>landmark(b.bake(parent,x,y,z));
function cypress(b,x,y,z,h){
 b.save(x,y,z);b.cyl(ink,0,.21,0,.49,.43,8,.55).cyl(gold,0,.41,0,.56,.07,8).cyl(bronze,0,h*.27,0,.13,h*.5,8);
 for(let i=0;i<5;i++)b.cyl([0x123e37,0x1c5642,green,0x539256,0x9bc572][i],sin(i)*.05,h*(.39+i*.129),0,(.2-i*.027)*h,h*.425,9,.025);
 b.restore()
}
function vine(b,x,y,z,n){
 b.cyl(green,x,y-n*.071,z,.024,n*.142,5,.048);
 for(let i=0;i<n;i++)b.box(i%3?green:0x81af62,x+.074*(i%2?1:-1),y-.14*i,z+.054*sin(i),.15,.23,.05,.57*i,i%2?-.65:.65)
}
function shelf(b,x,y,z,w,h,ry,detail){
 b.save(x,y,z,0,ry);b.box(ink,0,h*.5,0,w,h,.33);
 for(let s of sides)b.box(brass,s*w/2,h*.5,.08,.13,h,.45);
 let count=Math.floor(h/(detail?.51:1.8)),rows=detail?8:6;
 for(let i=0;i<count;i++){
 let d=h/count;b.box(i%3?bronze:gold,0,i*d,.14,w,.065,.54);
 for(let j=0;j<rows;j++){
 let c=[0x99584a,teal,old,0x613736,0x344657,0x38525b,bronze][(i*9+j*3)%7],ht=(.68+.226*sin(i*7+j*3))*d,u=w/rows;
 b.box(c,u*(j-(rows-1)*.5),d*i+.05+ht/2,.27,u*.91,ht,.24,0,.045*cos(j*3+i));
 }
 }
 b.box(pearl,0,h,.05,w+.22,.18,.63).box(brass,0,h-.14,.05,w+.16,.08,.6);b.restore()
}
function rose(b,r){
 b.save(0,0,0,-H);
 b.rim(pearl,0,0,0,r,.082*r,.11*r,48,0,TAU,.006);
 b.rim(gold,0,0,0,r*.91,.024*r,.113*r);b.rim(brass,0,0,0,r*.47,.034*r,.101*r);
 radial(12,(a,i)=>{
 b.save(0,0,0,0,a);
 b.rim(i%2?brass:ivory,0,0,r*.685,r*.195,r*.022,r*.049,16);
 b.box(gold,0,0,r*.315,r*.019,.062*r,.42*r);
 b.box(light,0,0,r*.72,r*.061,.06*r,.061*r,PI/4);b.restore()
 });
 b.rim(brass,0,0,0,r*.191,.048*r,.13*r,24);b.restore()
}
function backdrop(root,l,end,events){
 let b=new Batch(),d=l.region;
 if(d===3){
 // Sunken terraces give the canals a living landscape, with bronze grates and drifting pollen.
 for(let s of sides)for(let k=0;k<4;k++){
 let x=s*(14.7+2.3*sin(k*1.8+s)),y=-3.1+2.4*cos(k*2.41+s),z=14-k*11;
 b.save(x,y,z);
 b.cyl(old,0,-14,0,2.27,27,12,3.2).cyl(teal,0,-.8,0,3.81,1.32,16,4.25);
 b.rim(brass,0,-.22,0,4.28,.21,.25,24);b.cyl(0x688f54,0,-.13,0,4.08,.25,16);
 for(let j=0;j<5;j++)cypress(b,sin(j*2.81)*2.43,0,cos(j*2.81)*2.43,3.6+2.4*cos(j*3.3+k));
 radial(14,(a,j)=>{b.save(0,0,0,0,a);b.ball(j%2?0x346745:0x6b9943,0,.23,3.5,1.21,.66,.76,7);
 vine(b,0,.21,4.2,14+j%5*4);
 if(j%3===0)b.ball(0xfaab47,0,.84,3.56,.32,.29,.33,7);
 b.restore()});
 b.restore()
 }
 let pollen=new Batch();for(let j=0;j<115;j++){
 let x=sin(j*731.45)*17,y=cos(j*23.13)*4,z=sin(j*11.87)*22;
 pollen.box(j%3?gold:light,x,y,z,.04,.04,.065,.21*j,.64*j)
 }
 let m=build(pollen,root);m.layers.set(1);events.push(t=>{m.position.set(sin(t*.42),.67*sin(t*.65),cos(t*.56));m.rotation.y=.022*t})
 }
 let lens=landmark(orrery(root,end.x,end.y+(d===4?10:26),end.z-(d===4?52:89),d===4?21:30,false));
 let core=build(new Batch().ball(ink,0,0,0,10,10,10,40).hoop(light,0,0,0,10.26,.19,0,0,86).hoop(brass,0,0,0,11,.08,0,0,84),lens);
 let dawn=build(new Batch().ball(light,0,0,0,9.93,9.93,9.93,48),lens,0,0,-1.3);
 halo(dawn,0,0,10,38,0xffba56,.66);
 events.push((t,u,q)=>{lens.rotation.z=q*H;core.position.y=32*smooth((q-.22)/.76);dawn.position.z=-1.3+10*q});
 for(let s of sides){
 let x=s*(d===2?40:d===1?21:27);
 for(let j=-1;j<5;j++){
 let z=j*14-25,h=cos(j*4+s+1)*5+4;
 b.save(x,h,z,0,-s*H);
 if(d===0){
 b.cyl(old,0,-29,0,3.1,38,8,5.4);
 for(let k=-1;k<=1;k++){
 let y=2.6*sin(k*2+j*4);
 shelf(b,k*4.3,-10,.6*cos(.72*k),4.1,14+y,0,false);
 pillar(b,k*4.3-2.13,-11,1.24,.56,16+y);finial(b,k*4.3-2.13,5+y,1.24,2)
 }
 b.box(pearl,0,-10,0,14,1,5).box(brass,0,-9.2,0,14,.24,5.2)
 }else if(d===1){
 for(let sign of sides){
 b.save(0,-h,0,0,0,sign<0?PI:0);
 arch(b,0,13,0,6.97,13,1.08,3);b.cyl(slate,-6.4,20,0,1.8,18+h,8,.11);
 b.cyl(gold,-6.4,29+h*.5,0,.2,6,8,.02);
 b.box(slate,0,0,0,14,1,3.4);b.box(brass,0,.64,0,14,.22,3.6);b.restore()}
 }else if(d===3){
 arch(b,0,-7-h,0,7.04,24,1.23,3);
 b.box(ivory,0,-.41-h,0,14.14,1.6,5).box(teal,0,.43-h,0,14.14,.13,4.86);
 for(let k=-1;k<=1;k++)cypress(b,k*3,-h+.48,-1,3.8+1.4*cos(k*4+z)); 
 for(let k=0;k<6;k++)b.box(k%3?0x84c8c2:0xade0d8,(k-3)*.49,-17-h,2.57+.1*sin(k),.5,34,.38);
 }else spire(b,0,h-4,0,3.2+cos(j*4),45,j%3!==0);
 b.restore()
 }
 for(let j=0;j<6;j++)spire(b,s*(15+(j*23)%42),6+12*sin(3.45*j+s),-57-j*7,2.7+j%3,62,j%2===0);
 }
 if(d===1){
 for(let s of sides){spire(b,end.x+s*11,7,end.z-6,3.44,44);b.save(end.x+s*11,-6,end.z-6,0,0,PI);spire(b,0,0,0,3.42,40,false);b.restore()}
 let r=new Batch();rose(r,10);let m=build(r,root,end.x,5,end.z-9);events.push((t,u)=>m.rotation.z=t*.023+u*.24)
 }
 if(d===2||l.final){
 let a=new Batch();a.cyl(ink,0,-21,0,2,40,18,3);a.cyl(brass,0,-3,0,4.42,1,32,5);gear(a,6,-1.6,.47,40);
 a.ball(l.final?ink:light,0,1,0,3.83,3.83,3.83,36);build(a,root);
 let star=landmark(orrery(root,0,1,0,6.85,false));halo(star,0,2,2,15,0xffc555,.41)
 }
 build(b,root).layers.set(1);
}
function platform(root,base,l,n,i,wheels){
 const g=group(root),p=pose(n),k=n.kind,b=new Batch(),parts=[],wet=new Batch(),moving=!!n.drive;
 const leaf=k==='leaf',lift=k==='lift'||k==='screw',target=i===l.goal;
 pier(b,2.53);
 if(moving){
 let cog=new Batch();gear(cog,2.39,-1.07,.29,32);let wheel=build(cog,g);
 parts.push((t,q,spin)=>wheel.rotation.y=-q*1.31-.04*t+spin*.3);
 b.cyl(slate,0,-1.35,0,1.91,.81,24,2.21).cyl(brass,0,-1.74,0,1.79,.21,24);
 }else{
 b.cyl(ivory,0,-19,0,1.32,36,12,2).cyl(slate,0,-1.5,0,2.43,1.21,24,2.19).cyl(gold,0,-1.47,0,2.46,.12,24);
 radial(8,a=>{b.save(0,0,0,0,a);b.box(old,0,-15,1.79,.66,26,.31).box(ink,0,-12,1.98,.26,18,.15);b.restore()})
 }
 if(k==='slide'){
 let len=(n.hi-n.lo)*unit;base.save(p.x,p.y,p.z);
 for(let s of sides){
 base.box(slate,len/2,-2.22,s*1.08,len+5,.64,.41).box(gold,len/2,-1.9,s*1.08,len+5,.06,.47);
 for(let j=0;j<=(n.hi-n.lo)*8;j++)base.box(brass,j*unit/8,-2.08,s*1.3,.14,.29,.22);
 for(let j=0;j<=n.hi;j++){
 base.cyl(pearl,j*unit,-2.46,s*1.08,.68,.44,8);
 base.cyl(slate,j*unit,-1.88,s*1.08,.37,.115,12).cyl(gold,j*unit,-1.79,s*1.08,.17,.083,8);
 if(s>0){
 base.box(slate,j*unit,-2.43,0,.26,.42,3.45);
 base.hoop(brass,j*unit,-2.4,0,.69,.054,0,0,16);
 base.box(gold,j*unit,-2.39,0,.48,.48,.17,0,PI/4);
 }
 }
 for(let j=0;j<n.hi;j++){
 base.save((j+.5)*unit,-2.37,s*1.08,-H);
 base.rim(brass,0,0,0,unit*.5,.16,.17,18,H,PI);
 base.rim(teal,0,0,0,unit*.47,.27,.31,16,H,PI,.007);
 base.restore()
 }
 // Keep this physical cabinet out of the open port. The two book galleries
 // face diagonally across the slide; the original runner, stop and drive stay put.
 const rad=4.72,ay=-Math.PI/4;
 const bay=group(g,s*rad*.70710678,0,s*rad*.70710678);
 bay.rotation.y=ay;const cabinet=new Batch();
 const rear=new Batch().save(0,0,0,0,ay);
 rear.box(ink,s*(rad-1.73),-.55,0,4.08,.26,.58)
   .box(brass,s*(rad-.14),-.22,0,.98,.48,1.83)
   .box(slate,s*(rad-1.61),-1.06,0,3.59,.18,.27,0,s*.38).restore().bake(g);
 cabinet.save(-2.19*s,0,0);
 shelf(cabinet,2.19*s,0,0,2.39,2.4,-s*H,true);
 cabinet.save(2.4*s,1.36,0,0,s*H);
 cabinet.box(teal,0,0,0,2.35,2.47,.1).hoop(gold,0,0,.09,.8,.054,0,0,32).hoop(brass,0,0,.09,.65,.021,0,0,28);
 cabinet.box(gold,0,0,.1,.52,.52,.16,0,PI/4);
 for(let u of sides)cabinet.box(brass,0,1.06*u,.09,2.31,.06,.09).box(brass,u*1.07,0,.09,.04,2.29,.09);
 cabinet.restore();
 for(let a of sides){pillar(cabinet,2.11*s,0,1.37*a,.185,3.07);finial(cabinet,s*2.11,3.07,1.37*a,.73)}
 cabinet.box(slate,s*2.17,2.97,0,.89,.17,3.29).box(gold,s*2.17,3.08,0,.92,.084,3.29);
 cabinet.restore();build(cabinet,bay);
 let ribs=new Batch();for(let z of [-1.34,1.34])ribs.box(brass,-s*.61,.24,z,1.45,.087,.1,0,-s*.34).box(gold,-s*1.33,.49,z,.17,.17,.17,0,PI/4);
 ribs.box(teal,-.61*s,.22,0,1.32,.09,2.56,0,-s*.34);
 let m=build(ribs,bay,-.05*s,3.12,0);parts.push((t,q,spin)=>m.rotation.z=-s*(.32+.73*spin))
 }
 base.restore()
 }else if(k==='wheel'){
 // An offset pivot below the axle keeps the passenger cabin upright by counter-rotation.
 let m=group(root,n.x*unit,n.y*floor,n.z*unit),a=new Batch();wheels.push(m);
 // The upright cabin and its reversed-gravity hood/coat sweep an annulus, not a point.
 a.save(0,0,0,-H);a.rim(ivory,0,0,0,12.47,.97,.91,64,0,TAU,.006);
 a.rim(brass,0,0,0,12.54,.18,1.14,64);a.rim(gold,0,0,0,11.49,.12,1.03,64);
 ticks(a,13.14,0,64,slate,.37,.74,.73);
 radial(12,(angle,k)=>{
 a.save(0,0,0,0,angle);
 a.box(gold,0,0,11.87,.26,1.31,.32,PI/4);
 // Recess the twelve relief bosses in the wheel tyre, not the inverted riding envelope.
 a.rim(k%3?brass:light,0,.53,12.00,.44,.092,.19,16);
 if(k%3===0)a.box(slate,0,0,12.41,.67,1.19,1.54);
 a.restore()
 });
 a.restore();
 let hoop=build(a,m);
 let r=new Batch();rose(r,3.29);let rosette=build(r,m);
 let saddle=new Batch();
 for(let s of sides){
 // Relieve the walk port at axle height. The upper yoke still bears back
   // on the original axle line through a cranked under-deck support.
   saddle.box(brass,s*2.94,0,s*1.94,.16,3.36,.32)
    .box(slate,s*2.94,-1.44,s*.97,.31,.31,2.23)
    .box(brass,s*2.70,-1.44,0,.66,.24,.36);
 saddle.cyl(old,2.94*s,1.77,1.94*s,.32,.52,8,.09);saddle.ball(light,2.94*s,2.22,1.94*s,.11)
 }
 saddle.box(slate,0,-1.39,0,5.31,.43,.67);saddle.box(gold,0,-1.63,0,5.55,.083,.74);build(saddle,g);
 for(let s of sides){
 let bearing=group(m);let track=new Batch(); const z=s*3.21;
 // The rods flank the berth; their cross-ties meet the tyre behind the shoe.
 track.box(brass,s*2.67,-9.32,z,.31,4.58,.33).box(slate,s*2.67,-10.96,z,.49,1.12,.49)
  .ball(gold,s*2.67,-7.15,z,.27,.27,.27,10)
  .box(slate,s*2.67,-11.59,z*.5,.33,.35,Math.abs(z)+.28);
 build(track,bearing);
 parts.push((t,q)=>bearing.rotation.z=q*H)
 }
 parts.push((t,q)=>{hoop.rotation.z=q*H;rosette.rotation.z=-q*H*1.66});
 b.cyl(ink,0,-1.9,0,.76,.34,12,.97);halo(g,0,1.98,-.63,2.45,0xffba62,.26);
 }else if(lift){
 base.save(p.x,0,p.z);base.cyl(old,0,-22,0,1.4,38,12,1.85).cyl(ink,0,-2.51,0,2.11,.66,16);
 for(let s of sides){
 for(let j=0;j<4;j++)base.box(j===3?light:gold,s*2.21,j*floor,s*2.21,.42,.127,.42,PI/4);
 base.cyl(brass,s*2.21,4.13,s*2.21,.074,15,8).cyl(old,s*2.21,11.34,s*2.21,.19,.67,8,.08);
 let pend=build(new Batch().ball(brass,0,0,0,.25,.62,.25,10).cyl(ink,0,0,0,.27,.29,8),root,p.x+s*2.21,0,p.z+s*2.21);
 parts.push((t,q)=>pend.position.y=(3-q)*floor)
 }
 base.restore();
 let shaft=new Batch().cyl(teal,0,-9.03,0,1.56,14.7,16,1.72);
 for(let j=0;j<24;j++){
 shaft.save(0,-2-j*.515,0,0,j*PI/4).box(j%4?ivory:brass,0,0,1.74,1.32,.37,.89);shaft.restore()
 }
 build(shaft,g);
 for(let j=0;j<3;j++){
 let a=new Batch().cyl(j%2?old:ivory,0,-2.14,0,1.97-j*.09,4.11,16).cyl(brass,0,-.31,0,2.18-j*.12,.46,16);
 let m=build(a,root,p.x,-2,p.z);parts.push((t,q)=>m.position.y=-2+min(q,j)*floor)
 }
 }else if(k==='orbit'){
 let r=n.r*unit,a=n.lo*TAU/n.div,len=(n.hi-n.lo)*TAU/n.div;
 for(let s of sides)base.rim(s>0?brass:pearl,0,-2.24,0,r+s*.84,.26,.38,52,a,len,.002);
 for(let j=n.lo;j<=n.hi;j++){
 base.save(0,0,0,0,TAU*j/n.div).box(brass,0,-2.45,r,1.4,.34,2.67).box(light,0,-2.16,r,.48,.18,.48,PI/4);
 for(let s of sides)base.cyl(gold,0,-2.04,r+s*1.33,.112,1.71,8);
 base.restore()
 }
 b.ball(i%2?teal:bronze,0,-3.71,0,2.63,2.63,2.63,24).hoop(gold,0,-3.71,0,3.13,.079,H-.42).hoop(pearl,0,-3.71,0,3.32,.15,H-.42);
 b.box(brass,0,-6.68,0,.27,1.49,.27);
 let arm=build(new Batch().box(brass,0,0,r*.5,.43,.25,r).box(ink,0,-.28,r*.5,.34,.35,r).cyl(gold,0,1.23+i*.27,r,.18,2.53+i*.55,12),root,0,-8.1-i*.55,0);
 parts.push((t,q)=>arm.rotation.y=q*TAU/n.div)
 }else if(leaf){
 b.cyl(old,0,-6.42,0,.67,9.3,8,1.33);
 for(const j of n.ports){
 let a=-H*j;b.save(0,0,0,0,a);
 b.box(brass,0,.055,-1.26,.89,.078,2.64).box(slate,0,.096,-1.26,.72,.04,2.61).box(pearl,0,.128,-2.33,.32,.042,.32,PI/4);b.restore();
 wet.save(0,0,0,0,a).box(blue,0,.128,-1.27,.64,.04,2.6);wet.restore()
 }
 b.cyl(slate,0,.115,0,.74,.067,24);wet.cyl(blue,0,.135,0,.7,.052,24);
 radial(8,(a,j)=>{
 b.save(0,0,0,0,a);b.box(green,0,-.58,2.37,1.45,.32,.37);vine(b,0,-.7,2.61,7+j%4*3);b.restore()});
 for(let j=0;j<4;j++){
 let stem=group(g);stem.rotation.y=j*H+H/2;
 let m=build(new Batch().cyl(teal,0,-1.1,0,.73,2.4,7,.16).hoop(gold,0,-.53,0,.58,.041,H,0,12),stem,0,-.79,2.11);
 parts.push((t,q,spin)=>m.rotation.x=-.38-.93*spin)
 }
 }else if(k==='echo'){
 let star=new Batch();star.hoop(gold,0,0,0,.82,.041,0).hoop(brass,0,0,0,.71,.036,0,H);
 for(let s of sides)star.save(0,0,0,0,0,s<0?PI:0).cyl(light,0,.29,0,.28,.58,5,.01).restore();
 let m=build(star,g,0,2.99,0);halo(m,0,0,0,5);
 parts.push((t,q,spin,w,found)=>{m.visible=!found;m.rotation.y=t;m.position.y=2.99+sin(t*2)*.11})
 }
 if(target){
 // A true framed portal outside the free forecourt. The final stair passes
 // *between* the open stone jambs, not through an ornamental brass circle.
 arch(b,0,3.62,-2.42,3.59,3.62,.61,.91);
 for(let s of sides)finial(b,s*3.22,4.77,-2.42,1.43);
 b.save(0,3.62,-2.91,-H).rim(brass,0,0,0,3.78,.15,.15,36,-H,PI)
  .rim(gold,0,0,0,3.96,.055,.15,36,-H,PI).restore();
 for(let h of sides){b.box(slate,h*2.81,-.41,-2.02,2.12,.39,.83,h*.51)
  .box(brass,h*3.29,-.17,-2.42,.92,.27,.94);}
 b.box(ink,0,3.72,-2.44,7.18,.29,.44).box(brass,0,3.56,-2.44,6.91,.10,.34);
 for(let s of sides){
 let door=new Batch().box(teal,s*.797,1.8,0,1.59,3.55,.22).box(brass,s*.086,1.8,.16,.087,3.5,.13);
 door.save(0,1.9,.19,-H).rim(gold,0,0,0,1.18,.091,.14,24,s>0?0:PI,PI);door.restore();
 let m=build(door,g,0,0,-2.42);parts.push((t,q,spin,w,f,unlocked)=>m.position.x=s*unlocked*2.64)
 }
 let lamp=halo(g,0,6.29,-2.12,5);b.ball(light,0,6.29,-2.14,.228);
 parts.push((t,q,spin,w,f,unlocked)=>lamp.material.opacity=.2+unlocked*.7)
 }else if(!i){
 for(let s of sides){
   // The finial overhangs the old collision radius. Seat the entire lamp on
   // a corner bracket, never in the reachable hub or its cardinal links.
   const a=Math.atan2(2.00,2.55*s),r=Math.hypot(2,2.55);
   b.save(0,0,0,0,-a).box(ink,r-.54,-.39,0,1.60,.24,.50)
    .box(brass,r,-.15,0,.69,.34,.67).restore();
   b.cyl(pearl,s*2.55,.57,2,.32,1.14,8,.25);finial(b,s*2.55,1.14,2,1.12)}
 }
 if(l.water&&!moving&&k!=='echo'){
 for(let s of sides){
   const x=2.55*s,z=-2.44*s,a=Math.atan2(z,x),r=Math.hypot(x,z);
   b.save(0,0,0,0,-a).box(slate,r-.65,-.58,0,1.98,.32,.73)
    .cyl(teal,r,-.24,0,.63,.49,12).restore();
   cypress(b,x,0,z,3.15);vine(b,x,-.08,z+.55*s,26)}
 wet.cyl(blue,0,.076,0,1.32,.046,32).box(blue,0,.08,target?1.25:-1.25,.53,.046,2.51);
 for(let s of sides)for(let j=0;j<3;j++){
 let stream=new Batch().box(j%2?0x86cbd0:blue,2.54*s,-17,(j-1)*.38,.12,33.8,.367);
 for(let h=0;h<10;h++)stream.box(0xc4feff,2.63*s,-1-h*3,(j-1)*.38,.05,1.18,.103);
 let m=build(stream,g);parts.push((t,q,spin,w)=>{m.visible=w;m.position.y=-.46+.32*sin(t*5+j)})
 }
 }
 if(wet.p.length){let m=build(wet,g);parts.push((t,q,spin,w)=>m.visible=w);
 if(leaf)for(let j of n.ports){
 let u=group(m);u.rotation.y=-H*j;
 let ripples=build(new Batch().box(0xe3fbff,0,.165,0,.43,.016,.04).box(0xc9eeff,0,.166,.126,.31,.02,.035),u);
 parts.push((t,q,spin,w)=>{ripples.position.z=-.84-(t*.85+j*.53)%1.67})
 }}
 build(b,g);let trim=build(new Batch().hoop(light,0,.094,0,2.326,.036),g);
 return {g,animate(t,q,p,spin,w,found,unlocked,marked){
 g.position.set(p.x,p.y,p.z);g.rotation.y=p.a;trim.visible=marked;for(let f of parts)f(t,q,spin,w,found,unlocked)
 }}
}

// Each crossing is two independent binding leaves. They close before either bearing moves.
function crossing(root,l){
 const frame=group(root),halves=[];
 for(let s of sides){
 let pivot=group(frame,0,0,s*1.46);pivot.rotation.y=s>0?PI:0;
 let b=new Batch().box(slate,0,-.26,.74,2.16,.36,1.46);
 for(let j=0;j<4;j++)b.box(j%3?pearl:ivory,0,-.054,(j+.5)*.365,2.28,.18,.352);
 for(let k of sides)b.box(brass,k*1.127,0,.73,.08,.13,1.46).box(ink,k*.27,.048,.73,.11,.031,1.46);
 b.box(gold,0,.048,.73,.18,.047,1.46).box(brass,0,-.11,1.43,2.34,.34,.082);
 b.save(0,-.2,.16,0,0,H).cyl(gold,0,0,0,.17,2.49,12);b.restore();
 let m=build(b,pivot),water=build(new Batch().box(blue,0,.09,.73,.55,.046,1.46),m);
 halves.push({m,water})
 }
 return (a,b,q,w)=>{
 frame.visible=!!a&&q>0;if(!frame.visible)return;
 frame.position.set((a.x+b.x)/2,a.y,(a.z+b.z)/2);frame.rotation.y=atan2(a.x-b.x,a.z-b.z);
 for(let j=0;j<2;j++){
 let {m,water}=halves[j],k=smooth((q-.12*j)/.88);
 m.rotation.x=(1-k)*(l.region===0?-1.62:1.63);water.visible=!!l.water&&w
 }
 }
}
function sunstairs(root,end){
 const stairs=group(root,end.x,end.y,end.z-2.2),leaves=[];
 // What appeared to be a colonnade splits into cantilevered stair flights.
 for(let j=0;j<12;j++){
 let s=j%2?1:-1,m=group(stairs,1.77*s,0,-.92-j*1.81),b=new Batch();
 b.box(slate,-1.77*s,-.36,0,3.54,.57,1.8);
 for(let k=0;k<3;k++)b.box(pearl,-1.77*s,-.09+k*.11,.601-k*.601,3.54,.26+k*.11,.59);
 for(let w of [-1,1])b.box(brass,-1.77*s+1.62*w,.21,0,.15,.16,1.82,0,0,.16);
 b.box(gold,-1.77*s,.24,0,.17,.11,1.83,0,0,.175);
 b.save(0,0,0,H).cyl(brass,0,0,0,.25,1.8,12);b.restore();build(b,m);
 let anchor=build(new Batch().box(slate,-.61*s,-.73,0,1.65,.30,.44).box(brass,-.27*s,-1.03,0,.73,.20,.31,0,-s*.56).cyl(old,0,-6.6,0,.37,13,8,.55).cyl(slate,0,0,0,.64,1.37,12).cyl(gold,0,.56,0,.66,.14,12).ball(light,0,1.13,0,.28),stairs,2.98*s,0,m.position.z);
 let crown=build(new Batch().cyl(ivory,0,3.3,0,.57,6.6,8,.37).cyl(gold,0,6.7,0,.54,.23,8).cyl(teal,0,8.9,0,.51,4.4,8,.01),anchor);
 leaves.push({m,s,anchor,crown})
 }
 let altar=new Batch();pier(altar,3.35);altar.cyl(ivory,0,-20,0,1.76,39,12,2.59);build(altar,stairs,0,3.96,-24.21);
 return f=>leaves.forEach(({m,s,anchor,crown},j)=>{
 let a=clamp(f*2.12-j*.099);anchor.position.y=.33*j-4*(1-smooth(a*1.8));
 m.position.y=anchor.position.y;crown.position.y=-12*smooth(a*2);
 m.rotation.z=-s*1.571*(1-smooth((a-.26)/.74))
 })
}
export function district(l){
 let root=group(scene),base=new Batch(),end=pose(l.nodes[l.goal]),events=[],count=drift.length;
 backdrop(root,l,end,events);
 for(let f of drift.splice(count))events.push(f);
 let wheels=[],isles=l.nodes.map((n,i)=>platform(root,base,l,n,i,wheels));
 if(base.p.length)build(base,root);
 let steps=l.final?sunstairs(root,end):null,links=Array.from({length:14},()=>crossing(root,l));
 let stone=new Batch().box(old,0,0,0,.041,.085,.068).bake(root);
 let dust=Array.from({length:26},()=>{let m=stone.clone();m.layers.set(1);root.add(m);return m});stone.visible=false;
 let mark=build(new Batch().hoop(light,0,.18,0,.34,.045),root);
 const block=group(root);
 let arc=new Batch();arc.save(0,0,0,-H);arc.rim(slate,0,0,0,5.9,.6,.75,48,0,TAU,.009);arc.rim(gold,0,0,0,5.28,.15,.83);ticks(arc,6.67,0,56,brass,.19,.76,.5);arc.restore();
 let transit=build(arc,block,end.x,end.y+2,end.z-2.9);
 return {root,isles,mark,end,wheels,update(o){
 let {t,roll,p,ph,anim,edges,wet,found,door,focus,wind,final,exit,route,won}=o;
 root.rotation.z=roll;
 let pulse=anim?sin(PI*anim.f):0;
 for(let f of events)f(t,wind,won&&!l.final?1:final);
 if(steps)steps(final);
 let set=new Set(l.nodes[focus]?.drive?.map(([j])=>j));
 for(let i=0;i<p.length;i++){
 let spin=anim?.moving.has(i)?pulse:0;
 isles[i].animate(t,ph[i],p[i],spin,!!l.water&&wet.has(i),found,door,set.has(i))
 }
 let n=0;
 function link([i,j],q){links[n++](p[i],p[j],q,l.water&&wet.has(i)&&wet.has(j))}
 for(let e of edges){
 let fixed=!anim||e.every(j=>!anim.moving.has(j));
 if(fixed)link(e,1);else if(anim.f<.16)link(e,1-anim.f/.16)
 }
 if(anim&&anim.f>.81)for(let e of anim.after)if(e.some(i=>anim.moving.has(i)))link(e,(anim.f-.81)/.19);
 while(n<links.length)links[n++]();
 transit.rotation.z=t*.045+door*.83+exit*TAU;transit.scale.setScalar(1+exit*.8);
 mark.visible=!!route.length;if(mark.visible){let goal=route.at(-1);mark.position.set(goal.x,goal.y,goal.z)}
 dust.forEach((m,j)=>{
 let f=anim?anim.f:-1;m.visible=f>0&&f<1;
 if(m.visible){let a=j*2.399,r=2.21+.74*pulse,at=p[anim.i];m.position.set(at.x+r*sin(a),at.y-.26+sin(f*PI)*(.67+j%6*.2),at.z+r*cos(a));m.rotation.x=f*9;m.scale.setScalar(pulse)}
 })
 },dispose(){scene.remove(root);root.traverse(o=>{if(o.isMesh)o.geometry.dispose();if(o.isSprite)o.material.dispose()});ren.clearMeshes?.()}}
}
