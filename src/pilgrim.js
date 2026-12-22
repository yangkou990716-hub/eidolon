import {T,scene,PI,H,TAU,sin,cos,max,min,abs,clamp,v,rng,group,halo,Batch,ivory,pearl,old,slate,ink,teal,brass,gold,light,red} from './world.js';
export function traveler(live=false){
 const root=group(scene),body=group(root),coat=group(body),hood=group(body,0,1.39,0);
 let b=new Batch();
 // Pleats and embroidered hem of the travelling mantle
 for(let i=0;i<28;i++){
 const hem=(a)=>.36-.134*cos(a)+.036*cos(a*7);
 const vertex=(a,t)=>{let r=.248+.216*t+.042*t*sin(7*a);
 return [r*sin(a),1.21*(1-t)+hem(a)*t,.12*t+r*cos(a)*.86]};
 let a=i*TAU/28,q=(i+1)*TAU/28;
 for(let [l,h,c] of [[0,.82,i%4===0?0xc93818:0xe54916],[.82,.879,0x8e2515],[.879,.92,gold],[.92,1,0xb92c12]]){
 b.face(c,vertex(a,h),vertex(q,h),vertex(q,l),vertex(a,l))}}
 b.ball(0xc8320e,0,1.104,0,.352,.21,.287).hoop(gold,0,1.224,0,.269,.019);
 b.box(gold,0,.868,.383,.161,.161,.035,0,PI/4,.32);
 b.box(0xff5b15,0,.868,.411,.087,.087,.041,0,PI/4,.32);
 b.bake(coat);
 b=new Batch();
 b.ball(0xf74c0e,0,.053,0,.284,.321,.262,24).ball(0xcf320b,0,.075,.11,.25,.25,.228);
 b.ball(ink,0,.016,-.16,.223,.242,.142);
 for(let s of [-1,1])b.ball(light,s*.073,.024,-.3,.018,.048,.016,8);
 b.hoop(brass,0,.14,.266,.378,.018,.1).ball(gold,0,.525,.299,.044);
 b.ball(0xffb92a,0,-.182,0,.33,.125,.332);
 b.bake(hood);
 let legs=[],arms=[],tail=group(body,0,1.24,.26),tailparts=[];
 for(let s of [-1,1]){
 let joint=group(body,s*.13,.65,0);
 let foot=group(joint,0,-.29,0);
 new Batch().cyl(ink,0,-.142,0,.092,.33,9).bake(joint);
 new Batch().cyl(ink,0,-.113,0,.084,.285,10).cyl(brass,0,-.132,0,.087,.043,10).ball(ink,0,-.268,-.034,.096,.086,.151,10).bake(foot);
 legs.push({joint,foot});
 let arm=group(body,s*.28,1.1,0);
 new Batch().cyl(0xac2810,0,-.184,0,.11,.37,10,.085).cyl(brass,0,-.364,0,.109,.044,10).ball(ink,0,-.424,0,.084,.125,.092,8).bake(arm);arms.push(arm)
 }
 for(let i=0;i<10;i++){
 let n=group(tail,0,0,i?.129:0);
 new Batch().box(i===8?pearl:0xff9516,0,0,.065,.146,.023,.138).bake(n);tailparts.push(n);tail=n
 }
 let phase=0,prev=0,travel=0,stance=0
 if(live){
  // The beacon is a woven, luminous hem on both sides of a rotated floor.
  body.traverse(m=>{if(!m.isMesh)return
   let a=m.geometry.attributes.tint.array
   for(let j=0;j<a.length;j+=4)if(a[j]>.6&&a[j+1]<.45){a[j+3]=3;a[j]*=.95;a[j+1]*=1.28}
  })
  halo(hood,0,.07,0,1.44,0xff791e,.29)
 }
 return {root,signalHand:arms[1],ropeHands:arms,update(t,dt,speed,wind,distance=0,look=0,signal=0){
 phase+=dt*speed*11.48;
 let sway=sin(phase),breath=sin(t*2.47);
 body.position.y=.014+.014*breath+speed*(.061*abs(sway)+.014);
 body.rotation.z=-.034*speed*sway+.054*wind;body.rotation.x=-.106*speed+.058*wind;
 hood.rotation.y=.128*sin(t*1.24)+.055*sway;hood.rotation.x=.02*breath+.26*wind+.072*(1-speed)*sin(t*.72);
 coat.rotation.x=-.171*speed-.028*breath;
 for(let i=0;i<2;i++){
 let s=i===1?1:-1;
 legs[i].joint.rotation.x=s*sway*.78*speed;
 legs[i].foot.rotation.x=.075+max(0,cos(phase)*s)*.97*speed;
 arms[i].rotation.x=-s*sway*.58*speed;arms[i].rotation.z=s*(.14+.106*speed+.61*wind);
 }
 if(live){
  let delta=distance>=prev?distance-prev:0;prev=distance;travel+=delta
  let walk=Math.min(1,delta/Math.max(.01,3.5*dt))
  stance+=(walk-stance)*(1-Math.exp(-dt*14))
  phase=TAU*travel/1.65
  body.position.y=-.014*wind+.019*stance*Math.abs(sin(phase))
  body.position.x=.031*stance*sin(phase)
  body.rotation.x=-.063*stance+.061*wind;body.rotation.z=.027*stance*cos(phase)
  hood.rotation.y=.44*look+.068*sin(t*1.11);hood.rotation.x=.025*breath+.21*wind-.08*look
  coat.rotation.x=-stance*.12-.028*breath-.074*wind
  coat.rotation.z=.034*stance*sin(phase+.5)
  for(let i=0;i<2;i++){
   let u=(travel/1.65+i*.5)%1,s=i?1:-1
   let swing=u>.5?(u-.5)*2:0
   let z=stance*(u<.5?(u-.25)*1.65:.4125*Math.cos(PI*swing))
   let y=.16*stance*sin(PI*swing)-body.position.y
   let {joint,foot}=legs[i]
   joint.rotation.x=0;foot.rotation.x=0;joint.position.y=.65
   joint.position.z=z*.38
   foot.position.set(0,-.296+y,z*.62)
   foot.rotation.x=-.17*stance*sin(TAU*swing)
   arms[i].rotation.x=s*.48*stance*cos(phase)-wind*.29
   arms[i].rotation.z=s*(.16+.13*stance+.72*wind)
  }
 }
 if(live&&signal){arms[1].rotation.x+=1.85*signal;arms[1].rotation.z+=.41*signal;hood.rotation.x-=.13*signal}
 tailparts.forEach((p,i)=>{
 p.rotation.x=i===0?.51-.56*speed-.38*wind+.09*breath:.102*sin(t*4.2-i*.83)-.027;
 p.rotation.y=i===0?-.25+.14*cos(t*1.7):.09*sin(t*3.8-i*.57)+.044*wind;
 p.rotation.z=.075*cos(t*2-i*.36)
 })
 }}
}
