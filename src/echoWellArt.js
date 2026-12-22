/* Echo Well: authored sculpture only. No state, routes, collisions or controls.
   Coordinates are survey coordinates from the district map, in metres. */
export function buildEchoWellArt({root,Batch,group}){
 const W=group(root),d={iron:0x2f3e41,basalt:0x495959,mortar:0x39474c,rust:0x996345,patina:0x557b72,ceramic:0xd8d0ae,
  black:0x101b28,blue:0x296165,brass:0xd49742,gold:0xffc666,paper:0xdcc997},tau=Math.PI*2,h=Math.PI/2,parts=[],meshes=[];
 let b=new Batch(),part=(id,f)=>{let first=b.i.length;f();parts.push({id,triangles:(b.i.length-first)/3})},finish=(id,g=W,x=0,y=0,z=0)=>{let o=b.bake(g,x,y,z);o.name='echo-well:'+id;meshes.push(o);b=new Batch();return o};
 const shaft=group(W,91,10,-61),r=6.81;
 part('shaft/rock-cut-ledges',()=>{for(let i=0;i<7;i++){let y=-15+i*2.05,rr=8.4+(i%3)*.28;
   for(let n=0;n<11;n++){if((i+n)%9===0)continue;b.rim([0x526363,0x65716a,0x5d6a69,0x525e62][(n+i)%4],0,y,0,rr,1.1+(i%2)*.17,1.92,3,(n*.571+i*.04),.56,.004);}}});
 part('shaft/canted-lip',()=>{for(let n of [0,1,3,4,6,7,9,10])b.rim(d.basalt,0,-.71,0,r+.81,1.14,.98,6,n*tau/12,.491,.008)});
 part('shaft/graded-gutter',()=>{for(let n of [0,1,3,4,6,7,9,10]){b.rim(d.blue,0,-.262,0,r+.68,.44,.066,5,n*tau/12,.51);b.rim(d.ceramic,0,-.205,0,r+.70,.072,.11,5,n*tau/12,.51);}});
 part('shaft/drain-outfalls',()=>{for(let a of [.95,3.96])b.save(0,-1.28,0,0,a).box(d.black,0,0,r,.80,.74,.27).box(d.ceramic,0,-.38,r+.28,.98,.11,.97).box(d.rust,-.48,0,r+.12,.13,.8,.62).box(d.rust,.48,0,r+.12,.13,.8,.62).restore()});
 part('shaft/arched-inspection-voids',()=>{for(let a of [.80,2.16,4.21,5.46]){b.save(0,-4.4,0,0,a).save(0,0,r,-h).rim(d.ceramic,0,0,0,.85,.19,.25,12,-h,Math.PI,.014).restore();for(let q of [-1,1])b.box(d.basalt,q*.75,-.76,r,.23,1.52,.33);b.restore()}});
 part('shaft/iron-staples',()=>{for(let j=0;j<7;j++){let yy=-2-j*1.51;b.save(0,yy,0,0,2.48);for(let q of [-1,1])b.box(d.iron,q*.31,0,r-.33,.09,.10,.44);b.box(d.rust,0,0,r-.55,.70,.10,.12).restore()}});
 finish('geology',shaft);
 function horn(upper){
  const f=upper?1:0,pt=upper?[75,22,-78]:[71.8,10,-62.4],side=upper?1:-1;
  const station=upper?group(W,pt[0]+side*5.32,pt[1]-.16,pt[2]-1.84):group(W,86.1,9.84,-55.52);
  const add=(id,fn)=>part((upper?'treble/':'bass/')+id,fn);
  add('basalt-plinth',()=>{b.cyl(d.basalt,0,-.21,0,1.28,.46,8,1.17).cyl(d.mortar,0,.06,0,1.18,.09,8)});
  add('cast-saddle',()=>{for(let q of [-1,1])b.box(d.iron,q*.53,.46,0,.23,.65,.95,0,0,-q*.1);b.box(d.patina,0,.22,0,1.68,.19,1.25)});
  add('saddle-bolts',()=>{for(let a of [-1,1])for(let c of [-1,1])b.cyl(d.brass,.68*a,.346,.46*c,.097,.126,6)});
  add('lower-elbow',()=>{b.save(0,.85,-.42,-h).rim(d.rust,0,0,0,.66,.27,.43,13,0,h,.003).restore()});
  const length=upper?5.06:1.84,throat=upper?.28:.58,mouth=upper?.52:1.43;
  add('pipe-wall',()=>{b.cyl(upper?d.ceramic:d.patina,0,length*.51+.49,0,throat,length,20,throat+.057)});
  add('seamed-band',()=>{for(let i=0;i<3;i++)b.cyl(i===0?d.rust:d.brass,0,.70+length*(i+.22)/3,0,throat+.097,.085,18)});
  add('lap-joint',()=>{b.box(d.iron,-throat*.71,length*.51+.49,throat*.73,.049,length*.94,.048);for(let j=0;j<5;j++)b.ball(d.brass,-throat*.69,.7+length*.16*j,throat*.78,.038,.033,.038,6)});
  add('flared-bell',()=>{for(let j=0;j<4;j++){let t=j/4,t2=(j+1)/4,r1=throat+(mouth-throat)*t*t,r2=throat+(mouth-throat)*t2*t2;
   b.cyl(j===3?d.rust:upper?d.ceramic:d.patina,0,.48+length+(j+.5)*.19,0,r1,.19,24,r2);}});
  add('dark-bore',()=>b.cyl(d.black,0,1.247+length,0,mouth*.935,.021,24));
  add('rolled-bell-lip',()=>b.rim(d.brass,0,1.27+length,0,mouth+.072,.13,.109,24));
  add('water-trap',()=>{b.cyl(d.blue,.24,.44,.74,.22,.49,12,.16);b.box(d.rust,.24,.62,.47,.137,.127,.60)});
  add('drain-tap-and-thumbpiece',()=>{b.box(d.brass,.24,.27,.91,.126,.15,.32).box(d.iron,.24,.37,1.04,.22,.053,.065)});
  add('calibration-scale',()=>{b.box(d.iron,.48,1.59,.48,.24,1.60,.114);for(let i=0;i<9;i++)b.box(d.paper,.48,1.0+.14*i,.549,i%4?.075:.18,.027,.032)});
  add('service-seal',()=>b.save(.49,1.0,.59,-h).cyl(d.rust,0,0,0,.161,.08,8).restore());
  finish(upper?'treble-body':'bass-body',station);
  let reed=group(station);
  add('reed-carriage',()=>b.cyl(d.iron,0,1.29+length,0,mouth*.68,.08,16));
  add('resonating-slots',()=>{for(let i=-2;i<=2;i++)b.box(d.brass,i*mouth*.17,1.343+length,0,.048,.027,mouth*(1.12-.12*Math.abs(i)))});
  add('membrane-pivot',()=>{b.cyl(d.rust,0,1.361+length,0,.13,.068,10);b.box(d.gold,0,1.413+length,0,.054,.027,.18);});
  finish(upper?'treble-reed':'bass-reed',reed);return reed;
 }
 const bass=horn(false),treble=horn(true),lift=group(shaft);
 // Matched fork-level treble mouths. Unlike the squat bass trumpet opposite,
 // they have two visible bores and a real under-floor supply line returning
 // to the still-functional upper instrument. Nothing here is a new control.
 const forkPipe=group(W,84.5,9.84,-62.72),forkReeds=group(forkPipe);
 part('treble-tap/underfloor-riser-to-upper-horn',()=>{b.save(84.5,8.85,-68.86,h).cyl(d.patina,0,0,0,.206,12.28,12).restore();
 b.save(82.4,8.85,-75,0,0,h).cyl(d.patina,0,0,0,.206,4.2,12).restore();b.save(80.3,8.85,-77.415,h).cyl(d.patina,0,0,0,.206,4.83,12).restore();
 b.cyl(d.patina,84.5,9.33,-62.72,.206,.98,12);for(let xx of [80.3,84.5])b.ball(d.rust,xx,8.85,-75,.278,.278,.278,12);
 b.cyl(d.patina,80.3,15.20,-79.83,.206,12.74,12);for(let j=0;j<5;j++)b.cyl(d.brass,80.3,9.66+2.59*j,-79.83,.245,.10,12);});
 finish('treble-supply');
 part('treble-tap/undercut-shared-yoke',()=>{b.cyl(d.basalt,0,-.28,0,.82,.62,10,.68);b.box(d.iron,0,.19,0,.93,.15,1.28);b.box(d.patina,0,.43,0,.72,.32,1.11);});
 for(let m of [-1,1]){let yy=m<0?1.16:1.40,zz=m*.403;
 part(m<0?'treble-tap/front-open-reed':'treble-tap/rear-open-reed',()=>{b.rim(d.ceramic,0,yy+.45,zz,.22,.077,2*yy,15);b.rim(d.patina,0,yy+.46,zz,.24,.063,.14,15);
 b.rim(d.brass,0,2*yy+.46,zz,.361,.105,.159,18);b.rim(d.paper,0,2*yy+.56,zz,.327,.067,.069,18);});
 }
 finish('twin-fork-mouths',forkPipe);
 part('treble-tap/two-responsive-tongues',()=>{for(let m of [-1,1]){let y=m<0?2.94:3.42;b.box(d.iron,0,y,m*.403,.086,.074,.44);b.box(d.gold,0,y+.04,m*.403,.046,.046,.25);}});
 finish('fork-reed-responses',forkReeds);

 part('jaws/bronze-guide-rear',()=>{for(let q of [-1,1]){b.box(d.iron,4.9*q,5,-3.3,.29,13.27,.31);b.box(d.brass,4.9*q,5,-3.10,.092,13.27,.072);}});
 part('jaws/stroke-markings',()=>{for(let i=0;i<=12;i++)b.box(i%3?d.ceramic:d.brass,-4.58,i-.2,-3.24,i%3?.17:.53,.065,.16)});
 part('jaws/welded-backing',()=>{for(let q of [-1,1])for(let j of [0,4,8,12]){b.box(d.rust,5.12*q,j-.35,-3.3,.82,.22,.37);b.cyl(d.brass,5.29*q,j-.19,-3.31,.094,.092,6)}});
 finish('guide-field',shaft);
 part('jaws/moving-yoke',()=>{for(let q of [-1,1])b.box(d.blue,4.87*q,-.64,-3.33,.49,1.1,.54).box(d.brass,4.87*q,-.07,-3.33,.55,.108,.61)});
 part('jaws/level-witness',()=>{b.box(d.ceramic,-4.45,-.36,-3.15,.69,.098,.106);b.box(d.rust,-4.16,-.36,-3.16,.12,.19,.15)});
 finish('sliding-yoke',lift);
 // The opposing bank's receiver is a thick, freestanding cut-stone wall,
 // outside the surveyed traffic corridor. Both bays are genuine through
 // cavities (not dark circles pasted over a slab). It receives the *same*
 // two live responses as the two source reeds in the well below.
 const far=group(W,112,20.9,-103.8);far.rotation.y=-.89;
 function block(c,x,y,w,ht,z=0,depth=1.32){b.box(c,x,y,z,w,ht,depth)}
 const bays=[{x:-2.75,y:3.03,q:2.45,r:1.69,skin:0x9a7755,wire:0xa78353},{x:2.16,y:4.05,q:1.89,r:1.13,skin:0xb0ac89,wire:0x629a91}];
 part('receiver/fissured-rock-foundation',()=>{for(let i=0;i<5;i++){let x=-5.35+i*2.53;b.save(x,-4.17+(i%2)*.33,-.21,0,i*.27).cyl(i%2?d.basalt:d.mortar,0,0,0,1.71+(i%2)*.18,9.2+Math.sin(i)*1.07,6,2.31).restore()}});
 part('receiver/stepped-sill',()=>{for(let n=0;n<5;n++)block(n%2?d.basalt:0x64716b,-4.95+2.48*n,.33,2.465,.61,.02,1.81)});
 part('receiver/stone-pier-ends',()=>{for(let [x,w,height] of [[-5.63,.8,6.2],[-.035,.435,5.9],[4.56,.98,7.23]]){for(let j=0;j<6;j++)block(j%3?d.basalt:0x637370,x,j*height/6+.56+height/12,w-.015,height/6-.027);}});
 part('receiver/spandrel-ashlars',()=>{for(let {x,y,q,r} of bays){
 const pt=(a,dist,z)=>[x+Math.cos(a)*dist,y+Math.sin(a)*dist,z],rect=a=>q/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
 for(let k=0;k<24;k++){let a=k*tau/24+.003,c=(k+1)*tau/24-.003,co=[d.basalt,0x62726d,0x697573,0x536667][(k>>1)%4];
 let fa=pt(a,r,.69),fc=pt(c,r,.69),oa=pt(a,rect(a),.69),oc=pt(c,rect(c),.69),ba=pt(a,r*.957,-.66),bc=pt(c,r*.957,-.66);
 b.face(co,fa,oa,oc,fc);b.face(d.mortar,bc,ba,fa,fc);b.face(0x56605c,pt(c,rect(c),-.66),pt(a,rect(a),-.66),ba,bc);}
 if(y-q>.62)for(let i=0;i<3;i++)block(i%2?0x5e6d67:d.basalt,x-q+(i+.5)*q*2/3,(y-q+.56)/2,q*2/3-.027,y-q-.56);
 for(let i=0;i<3;i++)block(i%2?d.basalt:0x62716d,x-q+(i+.5)*q*2/3,y+q+.31,q*2/3-.02,.6);}});
 part('receiver/rear-masonry-buttresses',()=>{for(let q of [-1,1]){for(let j=0;j<3;j++)block(j%2?0x586865:d.basalt,q*4.73,1.08+j*1.60,1.31,1.6,-1.24+j*.21,1.38-j*.30)}});
 part('receiver/asymmetric-stone-cap',()=>{block(0x768378,-2.74,6.30,5.9,.29,.02,1.67);block(0x78867f,2.27,6.79,4.88,.33,.02,1.71);block(d.ceramic,2.29,6.96,4.11,.081,.02,1.39);});
 part('receiver/recessed-mouth-hoops',()=>{for(let {x,y,r} of bays)for(let [z,rad,w,c] of [[.72,r+.101,.14,d.rust],[.80,r+.026,.083,d.brass],[-.42,r*.94,.12,d.iron]])b.save(x,y,z,h).rim(c,0,0,0,rad,w,.101,32).restore()});
 part('receiver/laced-acoustic-grilles',()=>{for(let [j,{x,y,r,wire}] of bays.entries()){for(let k=-3;k<=3;k++){const off=k*r*.215,len=Math.sqrt((r*.946)**2-off**2)*2;b.box(wire,x+off,y,.686,j?.032:.056,len,.037);if(k%2===0)b.box(d.iron,x,y+off,.649,len,.044,.034);}}});
 part('receiver/two-tuning-lines',()=>{for(let [i,{x,y,r,wire}] of bays.entries()){let left=i?1:-1;const sx=x+left*(r+.33),yy=y+r+.64;block(d.iron,sx,yy,.44,.36,.64,.32);b.save(sx,yy,.87,h).rim(d.brass,0,0,0,.234,.11,.145,12).restore();b.box(wire,sx+.15*left,yy*.54+.21,.89,.063,yy*.92-.3,.064);b.cyl(d.rust,sx+.15*left,.88,.89,.12,.88,8,.087);}});
 part('receiver/paired-indicator-scales',()=>{for(let {x,y,r} of bays){for(let k=0;k<6;k++){let a=-.95+k*.32,dist=r*.79;b.save(x+Math.sin(a)*dist,y+Math.cos(a)*dist,.838,0,0,-a).box(k===0||k===5?d.ceramic:d.rust,0,0,0,k===0||k===5?.075:.048,k===0||k===5?.207:.137,.08).restore()}}});
 finish('terminal-reflector',far);
 const receivers=bays.map(({x,y,r,skin},id)=>{const receiver=group(far,x,y,-.108);
 part(id?'receiver/high-parchment-diaphragm':'receiver/low-hide-diaphragm',()=>{const p=(t,k)=>{let a=k*tau/24;return [Math.cos(a)*r*t,Math.sin(a)*r*t,-.21+.345*(1-t*t)]};for(let j=0;j<4;j++)for(let k=0;k<24;k++)b.face(j===3?d.rust:k%6===0?0xa28c66:skin,p(j/4,k),p((j+1)/4,k),p((j+1)/4,k+1),p(j/4,k+1));});
 part(id?'receiver/high-response-boss':'receiver/low-response-boss',()=>{b.save(0,0,.118,h).cyl(d.brass,0,0,0,r*.159,.114,14,r*.123).restore();b.box(d.paper,0,0,.193,r*.177,.042,.038);});
 finish(id?'high-membrane':'low-membrane',receiver);return receiver});

 const indexes=bays.map(({x,y,r},id)=>{const index=group(far,x,y,.892);
 part(id?'receiver/high-needle-and-bushing':'receiver/low-needle-and-bushing',()=>{b.box(id?0x94c7b1:0xcb955e,0,r*.24,0,r*.100,r*.91,.080);b.box(d.ceramic,0,r*.64,.01,r*.115,r*.237,.093);b.save(0,0,0,h).cyl(d.brass,0,0,0,r*.139,.151,12,r*.109).restore()});finish(id?'high-index':'low-index',index);return index});
 return {parts,meshes,group:W,update({level=0,low=0,high=0,t=0}={}){lift.position.y=12*Math.max(0,Math.min(1,level));bass.position.y=Math.sin(t*12)*Math.max(0,Math.min(1,low))*.115;treble.position.y=Math.sin(t*26)*Math.max(0,Math.min(1,high))*.072;forkReeds.position.y=Math.sin(t*26)*Math.max(0,Math.min(1,high))*.089;indexes[0].rotation.z=.95-1.62*Math.min(1,Math.max(0,low));indexes[1].rotation.z=.95-1.62*Math.min(1,Math.max(0,high));receivers[0].position.z=-.108+Math.sin(t*12)*Math.max(0,Math.min(1,low))*.255;receivers[1].position.z=-.108+Math.sin(t*26)*Math.max(0,Math.min(1,high))*.165;},setVisible(v){W.visible=!!v}};
}
