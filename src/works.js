import {T,scene,PI,H,TAU,sin,cos,max,min,abs,clamp,v,rng,group,halo,Batch,ivory,pearl,old,slate,ink,teal,brass,gold,light,red} from './world.js';
export let shadowSun;
export const drift=[],motions=[],D=14;
const times=(n,f)=>{for(let i=0;i<n;i++)f(i,TAU*i/n)};
function ticks(b,r,y,n,c,w=.07,d=.23,h=.052){
 times(n,(j,a)=>{let len=d*(j%4?1:2.1);b.box(c,(r-len*.5)*sin(a),y,(r-len*.5)*cos(a),w,h,len,a)})
}
function gear(b,r,y,h,n,c=brass){
 b.rim(c,0,y,0,r,.39,h,48);b.rim(ink,0,y-h*.46,0,r-.24,.39,.19,48);
 times(n,(i,a)=>b.box(c,r*sin(a),y,r*cos(a),r*2.68/n,h,.36,a));
 times(8,(i,a)=>b.box(c,r*.55*sin(a),y,r*.55*cos(a),.18,h*.86,r*.85,a));
}
function finial(b,x,y,z,r=1){
 b.save(x,y,z);b.cyl(brass,0,.09*r,0,.24*r,.18*r,8,.16*r).ball(gold,0,r*.34,0,r*.16).cyl(brass,0,r*.75,0,r*.09,.75*r,8,.006);b.restore()
}
function pillar(b,x,y,z,r,h){
 b.cyl(old,x,y+.3,z,r*1.26,.6,8).cyl(ink,x,y+.66,z,r*1.18,.2,12).cyl(brass,x,y+.82,z,r*1.07,.14,12);
 b.cyl(ivory,x,y+h/2,z,r,h-1.35,12,r*.8,.31);
 b.cyl(brass,x,y+h-.78,z,r,.24,12).cyl(slate,x,y+h-.56,z,r,.22,12,r*1.26).cyl(pearl,x,y+h-.24,z,r*1.4,.48,12);
 times(8,(i,a)=>b.box(old,x+sin(a)*r*.89,y+h*.5,z+cos(a)*r*.89,r*.105,h-2,r*.11,a))
}
function arch(b,x,y,z,r,h,w,d,c=ivory){
 b.save(x,y,z,-H);b.rim(c,0,0,0,r,w,d,24,-H,PI,.005);
 b.rim(brass,0,0,0,r-w,.08,d+.08,32,-H,PI);
 b.rim(old,0,0,0,r+.09,.09,d+.09,32,-H,PI);b.restore();
 for(const s of [-1,1])pillar(b,x+s*(r-w/2),y-h,z,w*.49,h);
 b.box(brass,x,y+r-w*.38,z,w*.67,w*1.4,d+.31);
}
function spire(b,x,y,z,r,h,top=true){
 b.save(x,y,z);b.cyl(old,0,-h*.54,0,r*.68,h,10,r,.32);
 b.cyl(ink,0,-.36*r,0,r*1.12,.61*r,12,r);
 b.cyl(brass,0,-.26*r,0,r*1.14,.11*r,12).cyl(ivory,0,.03*r,0,r*1.19,.34*r,12);
 times(6,(i,a)=>b.box(ivory,.82*r*sin(a),-h*.44,.82*r*cos(a),.22*r,h*.75,.31*r,a,0,0,.46));
 if(top){
 b.cyl(slate,0,r*.91,0,r*.82,r*1.53,12);
 times(8,(i,a)=>b.cyl(ivory,.83*r*sin(a),r,.83*r*cos(a),r*.141,r*1.62,7));
 b.cyl(pearl,0,1.84*r,0,r*1.12,.34*r,12).cyl(brass,0,r*2.07,0,r*1.05,.16*r,16);
 b.ball(teal,0,r*2.12,0,r,r*1.2,r,16);
 b.cyl(ink,0,2.16*r,0,r*1.04,.094*r,16).cyl(brass,0,r*3.25,0,r*.31,.114*r,12);
 times(6,(i,a)=>{b.save(0,0,0,0,a);
 b.hoop(brass,0,2.11*r,0,r*1.12,.017*r,0,0,12,PI);
 b.restore()});
 b.cyl(brass,0,3.46*r,0,r*.16,r*.6,8,.06*r).cyl(ink,0,4.23*r,0,r*.079,1.2*r,8,.001);
 }else b.cyl(teal,0,r*1.66,0,r,r*3.2,8,.15*r);
 b.restore()
}
export function orrery(parent,x,y,z,r,star=true,detail=1){
 const g=group(parent,x,y,z);
 for(let j=0;j<3;j++){
 let b=new Batch(),R=r*(1-j*.166);b.save(0,0,0,H);
 b.rim(j?brass:slate,0,0,0,R,r*(j?.031:.068),r*(j?.045:.105),80);
 b.rim(gold,0,0,0,R+.021,r*.012,r*(j?.055:.122),80);
 if(!j){b.rim(ivory,0,0,0,R-r*.089,.058*r,.092*r,40,0,TAU,.016);b.hoop(brass,0,0,0,R+r*.046,r*.009,H,0,96)}
 if(detail)ticks(b,R-.005,r*(j?.03:.066),j?64:120,j?ivory:gold,r*.008,r*(j?.018:.033),.023*r);
 times(j?4:8,(i,a)=>{b.save(0,0,0,0,a);b.box(ink,0,0,R,.056*r,.139*r,.16*r).box(brass,0,0,R,.062*r,.15*r,.068*r);b.ball(gold,0,.086*r,R,.029*r,.029*r,.029*r,10);b.restore()});
 if(j===2){b.ball(teal,R,0,0,.105*r).hoop(brass,R,0,0,.13*r,.012*r)}
 b.restore();let node=b.bake(g);node.rotation.order='YXZ';
 drift.push((t,spin)=>{node.rotation.z=(j===1?-1:1)*(.018*(j+1)*t+spin*(j+1)*.36);node.rotation.y=[.14,-.71,.54][j]+(j-1)*.52*sin(t*.086+spin*.75);node.rotation.x=[.08,.42,-.55][j]+(j?.21*sin(t*.12+j+spin):0)})
 }
 if(star){let b=new Batch();b.ball(ink,0,0,0,r*.36,r*.36,r*.36,56).hoop(light,0,0,0,r*.368,r*.015,0,0,96).hoop(brass,0,0,0,r*.405,r*.009,0,0,80);
 b.hoop(gold,0,0,0,r*.44,r*.011,.95,.24,72);
 let eclipse=b.bake(g);let glow=halo(g,0,0,-.24*r,2*r,0xff9031,1.2);if(r===22)shadowSun={eclipse,glow}}
 return g
}
export function vistas(){
 let b=new Batch();
 // Twin aqueducts, hanging instruments, scattered islands on the horizon
 for(const s of [-1,1]){
 b.save(34*s,0,-40,0,H+.13*s);
 for(let i=-4;i<=4;i++){let x=i*16,h=s===1?10:4;
 b.save(x,h-10,0,-H);b.rim(ivory,0,0,0,8.1,1.32,3.2,14,-H,PI,.008);b.rim(old,0,0,0,6.86,.36,3.45,16,-H,PI);b.restore();
 b.box(old,x,h-1.55,0,16,1.25,3.35).box(slate,x,h-.8,0,16,.33,3.55).box(pearl,x,h-.36,0,16,.66,3.99);
 b.cyl(old,x-8,h-27,0,1.31,45,8,1.66);b.cyl(ink,x-8,h-10,0,1.83,1.33,8);
 if(!(i%3))spire(b,x,h+4,0,2.2,6);
 }b.restore();
 }
 for(let i=0;i<34;i++){let a=i*2.4,r=58+rng()*100,x=sin(a)*r,z=cos(a)*r-30;
 if(abs(x)<10||abs(x)<20&&z>0)continue;
 if(i%3) {b.cyl(ivory,x,-19,z,1.94,65,8,3.36);b.cyl(teal,x,17,z,3.5,7,8,.04)}else spire(b,x,rng()*45-19,z,1.1+4*rng(),76,false)
 }
 for(const [x,y,z,r] of [[-24,-2,-14,2.36],[25,-6,-8,1.89],[-22,16,-57,3.1],[26,-1,7,1.58],[17,-2,28,2.96],[-20,-9,22,2.1]])spire(b,x,y,z,r,48);
 let o=b.bake(scene);o.layers.set(1);
 orrery(scene,-46,19,-33,11,true,0);
 orrery(scene,19,12,-34,7.4,true,1).traverse(o=>o.userData.landmark=true);
 orrery(scene,0,6,-115,22,true,1);
 let a=new Batch();
 for(let s of [-1,1]){
 spire(a,s*20,5,-108,3.86,64);spire(a,s*24,-4,-104,2.7,52);
 spire(a,s*8,-14,-107,3.23,63);
 }a.bake(scene);
 // Slowly circling flock
 let wings=[];
 for(let i=0;i<8;i++){
 let u=group(scene),body=new Batch().ball(ink,0,0,0,.081,.074,.25,8).bake(u);
 let parts=[-1,1].map(s=>new Batch().box(slate,s*.22,0,0,.51,.035,.215,-s*.15).box(slate,s*.57,-.04,.09,.31,.023,.118,-s*.39,-s*.31).bake(u));
 wings.push({u,parts})
 }
 drift.push(t=>{wings.forEach(({u,parts},i)=>{let a=t*.147+i*.081;u.position.set(-5+cos(a)*(23+i*.54),5+sin(i*8.17)*1.7+2*sin(a*1.6),-12+sin(a)*22);u.rotation.y=-a+PI;
 parts[0].rotation.z=-.1+.46*sin(t*5.3+i)*max(0,sin(t*1.5+i));parts[1].rotation.z=-parts[0].rotation.z})});return o
}
export function tower(parent,x,z,r=2.76,rotor=false){
 let b=new Batch();
 const R=r;
 b.cyl(ink,0,-6.6,0,.73*R,9.6,24,R*.84).cyl(old,0,-13.1,0,.45*R,6.8,16,.88*R).cyl(teal,0,-21.1,0,.08*R,10,12,.52*R);
 times(12,(i,a)=>{b.save(0,0,0,0,a);
 b.box(i%3===0?pearl:ivory,0,-7.16,.81*R,R*.31,8.98,R*.239,0,0,0,.45);
 b.box(brass,0,-5.68,.937*R,R*.084,5.45,.07);b.box(ink,0,-10.04,.942*R,.18,.67,.061,0,.77);
 if(i%3===0){
 b.box(teal,0,-7.11,R*.96,.69,5.67,.058);
 b.box(gold,0,-7.31,R*.981,.039,4.7,.037);
 for(let u of [-1,1])b.box(brass,u*.31,-7.15,R*.981,.046,5.54,.048);
 b.box(brass,0,-8.58,R*.989,.42,.42,.045,0,PI/4);
 b.box(ink,0,-8.58,R*1.002,.274,.274,.047,0,PI/4);
 }
 b.restore()});
 for(const [y,k,h,c] of [[-12.6,.8,.23,brass],[-11.9,.94,.67,slate],[-11.5,1,.23,brass],[-3.6,1.02,.46,brass],[-3.14,1.09,.43,slate],[-2.77,1.04,.26,ivory],[-2.45,1,.37,ink],[-2.15,.89,.4,brass],[-1.7,.79,.75,ink],[-1.12,.91,.33,brass],[-.73,.97,.46,slate]])b.cyl(c,0,y,0,k*r,h,32);
 b.bake(parent,x,0,z);
 if(rotor){let wheel=new Batch();gear(wheel,r*1.26,-1.75,.4,40);let spin=wheel.bake(parent,x,0,z);
 return spin}
}
export function pier(b,r,brake=false){
 b.cyl(old,0,-.51,0,r,.68,48,r*1.02).cyl(brass,0,-.205,0,r+.06,.115,48);
 b.cyl(ink,0,-.095,0,r,.17,48);
 b.rim(ivory,0,-.08,0,r-.04,.81,.187,32,0,TAU,.009);
 b.cyl(slate,0,-.066,0,r-.831,.17,64);
 b.rim(brass,0,.025,0,r-.82,.085,.035,64);
 b.rim(gold,0,.025,0,r-.978,.031,.031,64);
 ticks(b,r-1,.033,64,brass,.04,.115,.031);
 b.hoop(brass,0,.039,0,r*.35,.043);
 b.cyl(brake?brass:teal,0,.027,0,r*.29,.048,32);
 times(8,(i,a)=>{b.save(0,0,0,0,a);
 if(i%2===1){
 const tip=r-1.41;
 b.face(brass,[0,.05,.82],[-.163,.05,1.15],[0,.05,tip],[.163,.05,1.15]);
 b.box(ink,0,.057,1.148,.117,.014,.117,PI/4)
 }
 b.box(brass,0,.032,r-.44,.104,.072,.105,PI/4);b.box(gold,0,.059,.57,.12,.036,.12,PI/4);b.restore()});
 if(r>3.6){
 b.rim(brass,0,.043,0,r*.476,.028,.021,64);
 times(12,(i,a)=>{b.save(0,0,0,0,a);
 b.rim(gold,0,.045,r*.47,.713,.016,.025,24);
 b.box(gold,0,.059,r*.47,.098,.021,.098,PI/4);
 b.restore()})
 }
 if(brake){
 b.cyl(ink,0,.062,0,.48,.022,32);
 for(let s of [-1,1])b.box(gold,.13*s,.084,0,.113,.032,.42)
 }else b.ball(light,0,.061,0,.227,.058,.227)
}
export function span(b,start,end,width=3.15,trim=true){
 let len=end-start,mid=(start+end)*.5;
 b.box(slate,0,-.67,mid,width-.16,.82,len-.03).box(ink,0,-.22,mid,width,.39,len-.016);
 b.box(brass,0,-.84,mid,width-.09,.105,len-.02);
 let n=Math.ceil(len/1.27),d=len/n;
 for(const s of [-1,1]){
 for(let i=0;i<n;i++){let z=start+d*(i+.5);
 b.box([ivory,ivory,pearl,0xdaccb4,0xe2d5bd][i%5],s*(width*.25+.052),-.066,z,width*.5-.17,.137,d-.022);
 b.box(old,s*(width*.5-.083),-.19,z,.16,.374,d-.017);
 if(trim){
 b.box(brass,s*(width*.5-.216),.003,z,.04,.015,d-.03);
 b.box(old,s*.457,.003,z,.147,.017,.147,PI/4);
 b.box(brass,s*.457,.014,z,.068,.014,.068,PI/4)
 }
 }
 b.box(brass,.114*s,-.003,mid,.045,.023,len);
 b.box(brass,(width*.5-.014)*s,-.31,mid,.055,.052,len-.046);
 if(trim){
 for(let i=0;i<=1;i++){
 let z=i?end-.25:start+.25;
 b.box(slate,(width*.5-.12)*s,-.08,z,.297,.64,.424);
 b.box(brass,(width*.5-.12)*s,.25,z,.31,.07,.445);
 b.box(brass,(width*.5-.12)*s,-.44,z,.31,.09,.445)
 }}
 }
 b.box(brass,0,-.19,end-.06,width+.04,.29,.085);
 for(let s of [-1,1])b.box(old,s*(width*.5-.068),-.64,mid,.107,.22,len-.11);
}
export function beam(b,start,end){
 b.box(light,0,.029,(start+end)*.5,.124,.026,end-start);
 for(let i=start+.48;i<end-.2;i+=1.8)b.box(light,0,.044,i,.235,.018,.235,PI/4)
}
export function disk(parent,x,z,ports,r=2.83,brake=false){
 let spin=tower(parent,x,z,r,true),g=group(parent,x,0,z),b=new Batch(),l=new Batch();
 pier(b,r,brake);
 let arms=[];
 for(let i of ports){
 let u=group(g);u.rotation.y=PI-i*H;
 let a=new Batch(),bulb=new Batch();
 span(a,r-.19,6.985);
 a.box(slate,0,-1.29,4.14,2.46,.56,3.1);
 for(let s of [-1,1]){
 a.box(brass,1.21*s,-1.22,4.43,.117,.134,3.46);
 a.box(ivory,.97*s,-1.985,3.85,.4,.57,3.67,0,0,-.484);
 a.box(ink,s*1.245,-.19,6.47,.31,.39,.49,PI/4)
 }
 a.box(teal,0,-1.01,6.47,2.64,.36,.76);
 a.bake(u);beam(bulb,r-.09,6.978);let lit=bulb.bake(u);arms.push({u,lit});
 l.save(0,0,0,0,PI-i*H);beam(l,.69,r);l.restore()
 }
 b.bake(g);l.hoop(light,0,.073,0,.71,.043);
 let line=l.bake(g),glow=halo(g,0,.22,0,2.2);
 return {g,ports,spin,arms,line,glow,x,z,r,k:0,power(on){line.visible=glow.visible=on;for(let {lit} of arms)lit.visible=on}}
}
export function sanctum(parent,x,z,dirs,r=3.1,bright=true){
 tower(parent,x,z,r);let b=new Batch(),l=new Batch(),g=group(parent,x,0,z);
 pier(b,r);
 for(let [i,end=7,start=r-.17] of dirs){
 b.save(0,0,0,0,PI-i*H);span(b,start,end);b.restore();l.save(0,0,0,0,PI-i*H);beam(l,.69,end);l.restore()
 }
 b.bake(g);l.hoop(light,0,.068,0,.71,.046);let lit=l.bake(g);lit.visible=bright;
 return {g,lit,x,z,r}
}
export function entrance(){
 let start=group(scene,0,-1.4,14);
 tower(start,0,0,4.2);let b=new Batch();pier(b,4.2);
 for(let s of [-1,1]){
 // The old floor sockets sit inside the four existing movement exclusions.
 // Seat the full-height turnings further out on physical, under-slung shoes;
 // the low bolt still shows why its original patch of stone is not walkable.
 b.cyl(slate,s*3.68,.083,1.02,.209,.166,12).cyl(brass,s*3.68,.194,1.02,.174,.057,12);
 b.cyl(slate,s*2.53,.078,-2.4,.181,.156,12).cyl(brass,s*2.53,.183,-2.4,.147,.055,12);
 for(const [x,z,to,zt] of [[3.68*s,1.02,4.91*s,1.34],[2.53*s,-2.4,3.69*s,-3.47]]){
  const dx=to-x,dz=zt-z,midX=(to+x)*.5,midZ=(zt+z)*.5;
  b.box(ink,midX,-.29,midZ,Math.hypot(dx,dz)+.66,.35,.48,-Math.atan2(dz,dx));
  b.cyl(old,to,-.13,zt,.48,.24,10,.44).cyl(brass,to,-.021,zt,.46,.071,10);
 }
 pillar(b,s*4.91,0,1.34,.36,2.13);finial(b,s*4.91,2.13,1.34,.69);
 b.cyl(ink,s*3.69,.53,-3.47,.369,1.11,8,.25).cyl(brass,s*3.69,1.09,-3.47,.32,.24,8);
 b.ball(light,s*3.69,1.405,-3.47,.157,.275,.157);
 halo(start,s*3.69,1.47,-3.47,1.85)
 }
 b.bake(start);
 let steps=new Batch();
 for(let i=0;i<9;i++){let y=1.4*(i+1)/9,z=-3.63-(i+.5)*.374;
 steps.box(ink,0,y-.57,z,3.68,1.05,.376);
 steps.box(ivory,0,y-.064,z,3.81,.125,.37);
 steps.box(brass,0,y-.058,z+.174,3.81,.032,.031);
 steps.box(slate,0,y+.002,z,.33,.014,.37);
 steps.box(light,0,y+.017,z,.139,.025,.37);
 for(let s of [-1,1])steps.box(brass,s*1.72,y+.008,z,.054,.018,.37)
 }
 steps.box(light,0,.052,-2.21,.127,.03,2.92);steps.bake(start)
}
export function gate(parent,x,z,dir=0){
 const g=group(parent,x,0,z);g.rotation.y=-dir*H;
 let b=new Batch();arch(b,0,3.36,0,2.53,3.36,.61,1.03);
 for(let s of [-1,1]){
  b.save(s*2.31,0,0);
  b.box(ink,0,1.73,.406,.37,2.23,.067);
  b.box(brass,0,1.73,.45,.049,2.04,.04);
  b.box(gold,0,1.83,.46,.284,.284,.056,0,PI/4);
  b.restore()
 }
 b.box(ink,0,5.62,.626,.486,.486,.136,0,PI/4);b.box(gold,0,5.62,.711,.3,.3,.065,0,PI/4);
 for(let s of [-1,1]){finial(b,s*2.26,3.46,0,.68);b.box(teal,s*2.32,1.74,.002,.71,1.88,.73)}
 b.box(slate,0,-.48,0,5.34,.77,1.49).box(brass,0,-.144,0,5.43,.23,1.56);// The ceremonial rings are hung from the stone crown, not at hood height.
 b.hoop(gold,0,4.21,0,1.69,.053,0).hoop(brass,0,4.21,0,1.51,.034,0);
 b.box(brass,0,5.84,.032,.21,.30,.16);
 b.bake(g);
 let parts=[-1,1].map(s=>{
 let p=new Batch();p.box(slate,s*.85,1.5,0,1.68,3,.48);
 p.box(brass,s*.1,1.51,0,.152,3.02,.584);
 p.cyl(ink,s*.83,3.42,0,.88,.875,4,.015);
 for(let k of [-1,1]){
 p.save(0,1.65,k*.268,H);p.rim(gold,0,0,0,1.41,.064,.063,32,s>0?0:PI,PI);p.rim(brass,0,0,0,1.31,.031,.052,32,s>0?0:PI,PI);p.restore();
 p.box(brass,s*.41,1.65,k*.27,.51,.51,.063,0,PI/4)
 }
 return p.bake(g)
 });
 let gem=new Batch().ball(light,0,4.38,.21,.19,.267,.19).bake(g),aura=halo(g,0,4.38,.21,2.75);
 return {g,p:0,opened:false,animate(dt){this.p=clamp(this.p+(this.opened?1:-1)*dt*.645);let a=this.p*this.p*(3-2*this.p);
 parts.forEach((m,i)=>{m.position.y=-a*4.35;m.position.x=(i?1:-1)*.31*sin(PI*a)});
 gem.visible=aura.visible=this.opened}}
}


// Read the hinge as a machine, not three identical clock faces. All furniture is
// baked into its existing member, beyond the walking plane. The index belongs
// to the moving drum; the shoe and the locking scale belong to the fixed frame.
function readHinge(b,i,r){
 const enamel=[0x274a58,0x244248,0x375260][i],chalk=0xd9d0ad,h=(i===1?1.25:.73);
 for(const side of [-1,1]){
  // Three different dial conventions: four quarters, split sixths, twelve hours.
  const n=[4,6,12][i];
  for(let j=0;j<n;j++){const a=TAU*j/n,sector=TAU/n;
   b.rim(enamel,0,side*(h+.034),0,r-.113,.55,.05,Math.max(4,Math.ceil(42/n)),a+sector*.078,sector*.783);
   for(let k=0;k<3;k++){const phi=a+sector*(.14+k*.24),rnow=r-.43,sz=k===0?.10:.044;
    b.box(k===0?chalk:brass,Math.sin(phi)*rnow,side*(h+.066),Math.cos(phi)*rnow,sz,.027,k===0?.36:.19,phi);}
   b.save(0,side*(h+.064),0,0,a);
   b.box(j===0?light:old,0,0,r-.426,.117,.071,.47,0,.01);
   if(j===0){ // One asymmetric witness mark for a full turn; not a floating waypoint.
    const y=side*.068,corners=[[-.34,y,r-.66],[.34,y,r-.66],[.07,y,r-.23],[-.07,y,r-.23]];
    if(side===1)corners.reverse();b.face(chalk,...corners);
   }
   b.restore();
  }
 }
}
// The two stationary meridian shutters are fastened to the existing guide
// columns. Their concave blades stay put while the enamel dials rotate.
// At this scale the maker's double curve reads without extra point lights.
function meridianShutter(b,side){
 const dark=0x243b48,panel=[0x42696e,0x578287,0x73918a],rim=0xbc9863;
 const pos=(x,y,z)=>[side*(9.86+x),y,z];
 function lamina(a,c,d,e,col){const t=p=>[p[0],p[1],p[2]-.125];let vv=[a,c,d,e];if(side<0)vv.reverse();b.face(col,...vv);b.face(dark,...vv.map(t).reverse());for(let j=0;j<4;j++){let A=vv[j],B=vv[(j+1)%4];b.face(rim,A,t(A),t(B),B);}}
 for(const sg of [-1,1]){
  const y=sg*2.0;b.box(ink,side*10.57,y,.77,1.84,.23,.46);
  b.cyl(brass,side*10.96,y+.06,.77,.25,.18,8);
 }
 const row=[[.13,-2.21,1.08],[-.24,-.78,1.32],[-.81,.84,1.46],[-1.32,2.87,1.43],[-1.39,4.12,1.37]];
 for(let j=0;j<4;j++){
  const a=row[j],c=row[j+1],w=[.50,.71,.79,.63,.091],lp=(r,dx=0,dz=0)=>pos(r[0]+dx,r[1],r[2]+dz);
  lamina(lp(a),lp(a,w[j],-.22),lp(c,w[j+1],-.22),lp(c),panel[j%3]);
  lamina(lp(a,-.066,.032),lp(a,.022,.034),lp(c,.022,.034),lp(c,-.066,.032),rim);
  if(j%2===0)b.box(brass,side*(9.96+a[0]),a[1]+.09,a[2]+.056,.16,.112,.094);
 }
}


function journalShoe(b,s){
 const x=s*6;
 // Closed lubricated journals: bolt heads, end cap, relieved flange, witness slot.
 b.save(x,0,.99,H);
 b.cyl(ink,0,0,0,.77,.17,24).cyl(brass,0,.115,0,.69,.093,24);
 b.cyl(teal,0,.184,0,.54,.078,24).cyl(0xa67e50,0,.25,0,.31,.095,16);
 for(let j=0;j<6;j++){const a=j*TAU/6+PI/6;b.cyl(gold,.582*sin(a),.194,.582*cos(a),.062,.081,6);}
 b.box(ink,0,.314,0,.36,.029,.075,0,0,0);b.restore();
 for(let k of [-1,1]){b.box(0x436264,x+k*.53,0,.957,.17,2.94,.12);b.box(brass,x+k*.53,1.51,.97,.20,.105,.16);}
}
export function hinge(z,rotation,split=false){
 const pivot=group(scene,0,0,z);pivot.rotation.z=rotation;
 let b=new Batch();
 pier(b,3.38);
 for(let s of [0,PI]){
 b.save(0,0,0,0,s);span(b,3.17,7);beam(b,.71,7);b.restore()
 }
 b.cyl(ink,0,-.87,0,2.66,.59,32,3.24);
 b.cyl(brass,0,-1.46,0,2.13,.53,24,2.59).cyl(teal,0,-2.36,0,1.29,1.36,16,2.19);
 b.cyl(brass,0,-3.17,0,1.34,.45,16,1.41).cyl(ink,0,-4.43,0,.41,2.27,12,1.37);
 if(split){b.bake(pivot);b=new Batch()}
 for(let s of [-1,1]){
 b.box(ink,s*5,-.97,0,5.15,1.37,1.8);
 b.box(brass,s*5,-.6,0,4.87,.31,1.92);
 b.box(ivory,s*5,-.21,0,4.75,.48,1.81);
 b.box(teal,s*4.77,.04,0,3.73,.03,.47);b.box(brass,s*4.77,.082,0,3.69,.051,.129);
 for(let i=0;i<6;i++)b.box(brass,s*(3.66+i*.303),.039,0,.075,.037,.98);
 b.box(teal,s*6,0,0,1.41,4.12,1.88);
 if(split)journalShoe(b,s);else{b.hoop(brass,s*6,0,.96,.54,.041,0,0,32);b.ball(gold,s*6,0,1,.234,.234,.141);}
 for(let u of [-1,1])b.box(brass,s*6,u*1.22,.956,.079,1.29,.053);
 b.cyl(brass,s*6,2.1,0,1.09,.273,8);finial(b,s*6,2.25,0,1.35)
 }
 b.bake(pivot);
 const drums=[];
 for(let i=0;i<3;i++){
 let drum=new Batch(),r=7.3+i*1.24;drum.save(0,0,0,H);
 drum.rim(i===1?slate:ivory,0,0,0,r,.8,i===1?2.5:1.46,48,0,TAU,.006);
 drum.rim(brass,0,0,0,r+.081,.18,1.72,72);
 drum.rim(brass,0,0,0,r-.77,.17,1.71,72);
 if(split){
  // Recessed joints and bronze lip on both faces of the large hinge.
  for(const d of [-1,1]){
   const h=(i===1?1.25:.73)*d
   drum.rim(gold,0,h,0,r-.225,.045,.028,48)
   times(24,(j,a)=>{
    drum.save(0,h,0,0,a)
    drum.box(old,0,0,r-.4,.033,.02,.42)
    drum.cyl(brass,.136,.017*d,r-.38,.067,.045,8)
    drum.restore()
   })
  }
 }
 if(split)readHinge(drum,i,r);else for(let s of [-1,1])ticks(drum,r-.18,s*(i===1?1.26:.74),96,i===1?gold:ink,.063,.184,.062);
 times(8,(j,a)=>{drum.save(0,0,0,0,a);
 drum.box(ink,0,0,r-.28,1.19,1.96,1.046);
 drum.box(brass,0,0,r-.28,.76,2.06,1.16);
 drum.ball(teal,0,1.03,r-.27,.27);drum.ball(light,0,-1.03,r-.27,.205);
 drum.restore()});drum.restore();drums.push(drum.bake(scene,0,0,z))
 }
 const weights=[];
 for(let s of [-1,1]){
 b=new Batch();if(split)meridianShutter(b,s);for(let k of [-1,1])b.cyl(brass,s*11.47,-4,k*.49,.079,25,8);
 b.cyl(ink,s*11.47,0,0,1.15,18.6,8).cyl(brass,s*11.47,8.84,0,1.58,.76,8);
 b.cyl(ivory,s*11.47,10.26,0,1.52,2.11,8,1.01);finial(b,s*11.47,11.26,0,2.21);b.bake(scene,0,0,z);
 let w=new Batch();
 w.cyl(slate,0,0,0,1.65,6.02,12);
 if(split){
  // A stack of separately cast ballast plates whose dark joints can be counted.
  for(let j=0;j<6;j++){const y=-2.39+j*.865;w.cyl(j%2?0x596263:0x72736a,0,y,0,1.78,.73,10);w.cyl(ink,0,y+.363,0,1.81,.049,10);}
  for(let d of [-1,1]){w.box(brass,d*.92,0,1.47,.13,5.38,.16);w.box(0x711f1a,d*.92,.86,1.57,.14,.88,.053);}
 }
 for(let dir of [-1,1]){
 w.cyl(brass,0,2.81*dir,0,1.92,.48,12);w.cyl(ivory,0,1.49*dir,0,1.73,1.86,12);
 w.cyl(gold,0,.47*dir,0,1.83,.19,12)
 }weights.push(w.bake(scene,s*11.47,6*s,z))
 }
 return {pivot,drums,weights,z,rotate(a,u){pivot.rotation.z=a;drums.forEach((o,i)=>{o.rotation.z=a*(i===0?1:i===1?-2:3);o.position.z=z+(i-1)*2.62*Math.sin(PI*u)});weights.forEach((o,i)=>o.position.y=(i?1:-1)*(6-12*u))}}
}
export function constellation(parent,x,z,index){
 let b=new Batch();
 b.hoop(gold,0,0,0,.605,.025,0).hoop(brass,0,0,0,.71,.014,0);
 for(let i=0;i<4;i++){
 b.save(0,0,0,0,0,i*H);
 b.cyl(light,0,.3,0,.114,.64,6,.003);b.restore()
 }
 b.ball(light,0,0,0,.19);b.hoop(brass,0,0,0,.62,.019,H,.3,44);
 let star=b.bake(parent,x,1.64,z);halo(star,0,0,0,3.8,0xffdf94,1.21);
 drift.push(t=>{star.position.y=1.73+.174*sin(t*2+index);star.rotation.y=t*.91;star.rotation.z=.23*sin(t*1.8)});
 return {star,x,z,index}
}
export function epilogue(){
 const parts=[],rays=[];
 for(let i=0;i<10;i++){
 let b=new Batch(),w=3.64,d=.827;
 b.box(ink,0,-.33,0,w-.08,.56,d-.01).box(ivory,0,-.106,0,w,.21,d-.007);
 b.box(brass,0,-.166,0,w+.045,.086,d+.018);
 for(let s of [-1,1])b.box(brass,s*1.59,.011,0,.065,.026,d);
 b.box(slate,0,.009,0,.297,.03,d);b.box(light,0,.03,0,.118,.032,d);
 parts.push(b.bake(scene,0,0,-80-(i+.5)*d))
 }
 const altar=group(scene,0,2.11,-92.42);
 tower(altar,0,0,4.62);let b=new Batch();pier(b,4.62);beam(b,.73,4.28);b.bake(altar);
 for(let j=0;j<16;j++){
 let root=group(scene,0,6,-115);root.rotation.z=j*TAU/16;
 let blade=new Batch();blade.box(slate,0,8.3,0,1.49,.67,3.96);
 blade.box(gold,0,8.39,0,1.56,.18,4.05);
 blade.cyl(ivory,0,13.32,0,.51,9.4,4,2.2).cyl(brass,0,18.52,0,2.18,1.09,4);
 blade.cyl(teal,0,22,0,2.07,6,4,.11);
 blade.box(gold,0,14.5,1.36,.12,9.13,.17);
 rays.push(blade.bake(root))
 }
 let core=new Batch().ball(light,0,0,0,7.99,7.99,7.99,56).bake(scene,0,6,-115);halo(core,0,0,2,52,0xffbc4c,1.9);
 return {transform(u,r){parts.forEach((p,j)=>{
 let k=smoothStep(u*2.18-j*.129);p.position.x=(1-k)*(j%2===1?8:-8);p.position.y=.211*(j+1)+(1-k)*(9-j*1.83);
 p.rotation.z=(j%2===1?1:-1)*(1-k)*H
 });rays.forEach((b,i)=>{b.rotation.z=(1-u)*.49+r*.4;b.position.z=sin(u*PI)*(i%2===0?3:-3);b.position.y=r*2.41});core.scale.setScalar(.205+.418*r);core.position.y=6+r*2.47;
 shadowSun.eclipse.scale.setScalar(1-.987*r);shadowSun.eclipse.position.x=r*7.25;shadowSun.eclipse.position.y=-r*7.5;shadowSun.glow.material.opacity=1.25+r*.53}}
}
function smoothStep(x){x=clamp(x);return x*x*(3-2*x)}

export {gear,ticks,spire,arch,pillar,finial}
