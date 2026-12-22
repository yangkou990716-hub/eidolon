/* The same fixed survey post is read twice: in ordinary gravity the opening
 faces west; after the roll the player sees the underside. A cast ninety-degree
 elbow joins those two real sections. No billboard, camera, UI or game rules. */
export function buildEchoWitnessArt({index,Batch,group}){
 const PI=Math.PI,H=PI/2,brass=0xd49742,iron=0x253646,bronze=0xa9774f,cast=0x496c69,ivory=0xe6d6b8,glaze=0xa6c4b3,shadow=0x222f33,gold=0xffc666;
 // The independent mechanical sum gauge is mounted across Z=-94.204.
 // Carry the reader's head toward the bridge on one short cast neck, above
 // the full player's head tube. Do not move the functional meter nor mast.
 // cantilevered head lies beyond the wall-normal full body/boot envelope.
 // The world survey datum and sibling acoustic displays stay fixed.
 const neck=.79,overhang=-1.91;
 let b=new Batch(),ranges={},anchors=[];b.save(0,0,neck);
 const tag=(n,f)=>{let start=b.i.length;f();ranges[n]=[start,b.i.length]};
 // Rim local Y is the bore axis. The near/ground face points -X. The second
 // plate points -Y, towards the actual lower camera after the floor rolls.
 const F=[{normal:[-1,0,0],axis:'west',e:[0,0,H],round:[-.41,-.46,.13],lozenge:[-.41,-1.88,.13]},
          // The natural camera after importing a portable save approaches
          // from +Z, nearly edge-on to the western pair. A third real window
          // on the return cheek shares the mounting; no camera-facing quad.
          {normal:[0,0,1],axis:'return',e:[H,0,0],round:[.29,-.46,1.10],lozenge:[.29,-1.88,1.10]},
          {normal:[0,-1,0],axis:'under',e:[PI,0,0],round:[.08,-2.54,-.76],lozenge:[.08,-2.54,.72]}];
 for(const [n,N,R] of [['round',32,.675],['lozenge',4,.765]]){
  tag(n,()=>{for(const f of F){let p=f[n];b.save(...p,...f.e);
   // Flat front, warm exterior edge and a stepped dark bore; deliberately
   // no lid, slab or bright centre. The full interior remains open.
   b.rim(iron,0,-.071,0,R+.053,.184,.275,N)
    .rim(n==='round'?glaze:brass,0,.079,0,R+.035,.161,.104,N)
    .rim(ivory,0,.139,0,R+.015,.093,.063,N)
    ;
   // An enamel-filled kerf catches light on the underside where the camera
   // looks up from below. The full silhouette is open without the kerf.
   const first=b.c.length; b.rim(f.axis==='under'?0xffdf86:n==='round'?bronze:ivory,0,.123,0,R-.134,.051,.075,N);
   if(f.axis==='under')for(let i=first;i<b.c.length;i+=4){b.c[i]*=.70;b.c[i+1]*=.75;b.c[i+2]*=.78;}
   b.restore();anchors.push({shape:n,normal:f.normal,point:[p[0]+overhang,p[1],p[2]+neck],radius:R+.053});}});}
 let low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];for(let j=0;j<b.p.length;j++){let k=j%3;low[k]=Math.min(low[k],b.p[j]);high[k]=Math.max(high[k],b.p[j])}
 low[0]+=overhang;high[0]+=overhang;
 tag('housing',()=>{
  // One bent side rail and two brazed webs, behind the apertures rather than
  // straight across them. The lower gallery is a narrow mast off the axis.
  for(let z of [-.51,.74]){b.box(cast,.054,-1.09,z,.164,2.76,.117).box(bronze,-.148,-1.10,z,.47,.156,.105);}
  for(let z of [-1.27,1.32])b.box(cast,.157,-2.39,z,.93,.15,.108);
  b.box(cast,.66,-2.39,0,.11,.13,2.72).box(bronze,.63,-2.24,.03,.38,.26,.27);
  // The return cheek clears both original open bores; these forged lugs
  // meet the old lower elbow rather than adding a third stacked cage.
  b.box(cast,.92,-1.42,.94,.12,2.29,.14).box(bronze,.71,-2.37,.96,.47,.18,.18);
  b.box(cast,.03,-1.09,.91,.32,.13,.32);
  b.restore();b.box(cast,.65,-2.40,neck/2+.028,.30,.23,neck+.24);
  // The low shoe previously intersected the legal rim on the wall face.
  // A setback mast and twin cast corbels still carry the original readers.
  const footZ=-1.13;
  b.box(iron,.65,-3.65,footZ,.297,2.61,.318)
   .box(cast,.65,-4.94,footZ,.43,.345,.43).box(brass,.65,-5.16,footZ,.54,.11,.52);
  b.box(cast,.65,-2.46,(footZ+.19)*.5,.34,.22,.19-footZ)
   .box(bronze,.65,-2.67,footZ+.36,.25,.17,.93,0,0,-.52);
  // Forked bracket transfers the set-back mast into the original foundation
  // behind the walkway; both plates and the pin have real thickness.
  b.box(cast,.65-overhang/2,-5.51,footZ,-overhang+.61,.22,.42)
   .box(iron,.65-overhang,-5.72,footZ,.76,.42,.74)
   .box(brass,.65-overhang,-5.49,footZ,.67,.11,.53);
  for(const z of [-.15,.15])b.box(bronze,.65-overhang*.50,-5.20,footZ+z,-overhang+.15,.12,.085,0,-.29);
  // This fork is carried by the actual stationary inlet casting of A05
  // (world 131.63,20.69,-93), not by a suspended block or the rolling pad.
  const rod=(A,B,r,col)=>{const d=B.map((q,i)=>q-A[i]),m=A.map((q,i)=>(q+B[i])/2),l=Math.hypot(...d);b.save(...m,Math.atan2(Math.hypot(d[0],d[2]),d[1]),Math.atan2(d[0],d[2]),0).cyl(col,0,0,0,r,l,8).restore()};
  const W=(x,y,z)=>[x-126.2-overhang,y-27.2,z+94.1];
  for(const k of [-.12,.12]){
   rod(W(126.85,21.48,-95.23+k),W(131.44,20.78,-93.11+k),.118,cast);
   rod(W(126.85,21.20,-95.23+k),W(131.44,20.53,-93.11+k),.079,bronze);
  }
  for(let x of [127.12,128.68,130.36]){let h=(x-126.85)/4.59,z=-95.23+h*2.12;rod(W(x,21.48-.70*h,z-.12),W(x,21.21-.68*h,z+.12),.058,brass);}
  b.box(cast,...W(131.40,20.68,-93.12),.46,.39,.49);
  b.box(bronze,-.066,.183,.11+neck,.501,.127,.17).cyl(brass,-.06,.315,.11+neck,.099,.189,8,.065);
 });
 const fixed=b.bake(index,overhang,0,0);fixed.name='echo-notch:double-bored-witness';fixed.userData.ranges=ranges;fixed.userData.instrument=true;
 index.userData.witnessBounds={min:low,max:high};index.userData.witnessAnchors=anchors;
 const sh=group(index,overhang,0,neck);b=new Batch();b.box(bronze,-.525,-1.15,.136,.083,.064,.464).box(ivory,-.578,-1.101,.338,.083,.132,.077);
 b.box(bronze,.077,-2.697,-.019,.50,.064,.072).box(ivory,.299,-2.701,-.019,.091,.105,.117);
 let needle=b.bake(sh);needle.name='echo-notch:pressure-crosshead';needle.userData.instrument=true;
 return {fixed,needle,range:ranges,anchors,update({peak=0,t=0,reduce=false}={}){let p=Math.max(0,Math.min(1.93,peak));sh.position.y=(reduce?.07*p:.087*p*Math.sin(t*9))}};
}

