/* Exterior fittings on R01's measured, playable lower sound conduits. Replaces
   the original conduit meshes only; the ring/diamond sight remains. Doors, collision, abilities and sound rules are elsewhere. */
export function buildEchoNotchArt({root,Batch,group}){
 const W=group(root),tau=Math.PI*2,meshes=[],parts=[];
 const stone=0x57676a,rough=0x384749,dark=0x20313c,felt=0x222a29,ivory=0xe6d6b8,copper=0xba8255,chrome=0xd49742,green=0x609187,blue=0x296165,red=0xad6648;
 let b=new Batch();const part=(id,fn)=>{let a=b.i.length;fn();parts.push({id,tri:(b.i.length-a)/3})},finish=(name,parent=W)=>{let m=b.bake(parent);m.name='echo-notch:'+name;b=new Batch();meshes.push(m);return m};
 const sub=(a,b)=>a.map((v,j)=>v-b[j]),norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // A parallel-transport frame avoids twisting through the upright elbows.
 // Keep the smooth radial surface normal distinct from a cut lip/planar end.
 function pipe(p,r,wall,color,n=12,arc=tau,start=0){
 let axis=null,rows=[];for(let j=0;j<p.length;j++){let t=norm(sub(p[Math.min(p.length-1,j+1)],p[Math.max(0,j-1)]));
 if(!axis)axis=Math.abs(t[1])>.83?[0,0,1]:[0,1,0];axis=norm(sub(axis,t.map(k=>k*dot(axis,t))));const side=norm(cross(t,axis)),nn=[],outer=[],inner=[];
 for(let k=0;k<=n;k++){let a=start+k*arc/n,N=axis.map((x,i)=>x*Math.cos(a)+side[i]*Math.sin(a));nn.push(N);outer.push(N.map((x,i)=>p[j][i]+r*x));inner.push(N.map((x,i)=>p[j][i]+(r-wall)*x))}
 rows.push({nn,outer,inner});}
 const sm=(c,P,N)=>{b.face(c,...P);let at=b.n.length-12;for(let k=0;k<4;k++){let m=b.matrix.elements,[x,y,z]=N[k];b.n[at++]=m[0]*x+m[4]*y+m[8]*z;b.n[at++]=m[1]*x+m[5]*y+m[9]*z;b.n[at++]=m[2]*x+m[6]*y+m[10]*z}};
 for(let j=0;j<rows.length-1;j++){let a=rows[j],q=rows[j+1];for(let k=0;k<n;k++){let next=k+1;
 sm(color,[a.outer[k],a.outer[next],q.outer[next],q.outer[k]],[a.nn[k],a.nn[next],q.nn[next],q.nn[k]]);
 b.face(dark,a.inner[next],a.inner[k],q.inner[k],q.inner[next]);if(!j)b.face(chrome,a.outer[next],a.outer[k],a.inner[k],a.inner[next]);if(j===rows.length-2)b.face(copper,q.outer[k],q.outer[next],q.inner[next],q.inner[k]);}
 if(arc<tau){for(let k of [0,n])b.face(copper,a.outer[k],q.outer[k],q.inner[k],a.inner[k]);}}
 }
 const fX=131.1,refX=132,Y=21,basalt=0x59635f,inner=0x554538;
 const P=(x,y,z)=>[x,y,z];const pipeX=(x0,x1,y,z,r,w,c,arc=tau)=>pipe([P(x0,y,z),P(x1,y,z)],r,w,c,12,arc);
 const pipeY=(x,y0,y1,z,r,w,c,arc=tau)=>pipe([P(x,y0,z),P(x,y1,z)],r,w,c,12,arc);
 const pipeZ=(x,y,z0,z1,r,w,c,arc=tau)=>pipe([P(x,y,z0),P(x,y,z1)],r,w,c,12,arc);
 part('both/primary-physical-bores',()=>{pipeZ(refX,Y,-93,-107,.231,.051,blue);pipeX(fX,refX,Y,-93,.164,.043,copper);
 for(let [z0,z1] of [[-93,-95],[-97,-101],[-104,-107]])pipeZ(fX,Y,z0,z1,.167,.041,copper);
 pipeX(fX,refX,Y,-107,.167,.041,copper);});
 part('return/duplex-bore-and-internal-septum',()=>{const path=[P(refX,Y,-107),P(145,Y,-107),P(145,Y,-111)];
 for(let [start,c] of [[.02,blue],[Math.PI+.02,copper]])pipe(path,.257,.054,c,10,Math.PI-.04,start);
 for(let i=0;i<2;i++){let a=path[i],q=path[i+1];const up=(p,s)=>[p[0],p[1]+s*.198,p[2]];b.face(inner,up(a,-1),up(q,-1),up(q,1),up(a,1));}});
 part('stone/hung-piers',()=>{for(let z of [-93.96,-99.04,-105.42]){b.cyl(rough,130.77,16.49,z,.64,6.30,7,.97).box(basalt,131.52,19.59,z,2.49,.42,1.09);for(let s of [0,1]){let x=s?refX:fX;b.box(blue,x,20.01,z,.61,.43,.53).box(copper,x,20.30,z,.695,.135,.69);pipeZ(x,21,z-.11,z+.11,s?.379:.344,.082,green,tau*.68);}}});
 // Single pale stoneware marker on the fixed line, two keyed metal bands
 // on the variable line. Their spacing stays readable at the walking lens.
 part('calibration/one-enamel-vs-two-brass-bands',()=>{for(let z of [-94.05,-98.53,-105.38]){pipeZ(refX,Y,z+.13,z-.13,.323,.074,ivory);pipeZ(refX,Y,z-.115,z-.205,.327,.07,green);
 for(let k of [-.119,.119])pipeZ(fX,Y,z+k-.072,z+k+.072,.274,.069,chrome); }
 for(let x of [135.07,139.39]){pipeX(x-.21,x-.08,Y,-107,.319,.055,ivory,tau*.48);pipeX(x+.095,x+.169,Y,-107,.318,.057,chrome);}});
 part('fixed/aligned-inlet-couplers',()=>{b.box(rough,131.63,20.69,-93.0,1.47,.936,.70);pipeZ(132,Y,-93.08,-92.75,.416,.11,blue);pipeZ(132,Y,-92.83,-92.72,.469,.104,chrome);pipeX(131.05,131.41,Y,-93,.295,.075,copper);});
 part('fixed/brass-lip-and-flange-ears',()=>{for(let z of [-95,-97,-101,-104]){pipeY(fX,Y-.195,Y+.031,z,.351,.107,copper);pipeY(fX,Y-.277,Y-.18,z,.30,.072,inner);
 for(let s of [-1,1]){b.box(dark,fX+s*.277,Y-.15,z,.123,.167,.409);b.cyl(chrome,fX+s*.277,Y-.026,z,.067,.09,6);} }});
 part('rail/depth-guides',()=>{for(let [z,span] of [[-96,2.0],[-102.5,3.0]]){for(let s of [-1,1])b.box(dark,130.49,19.762,z+s*(span*.5-.21),.129,2.83,.153);
 b.box(stone,130.55,18.32,z,.45,.269,span+.69);b.box(blue,130.42,19.89,z,.125,2.68,.46);
 for(let i=0;i<=8;i++)b.box(i%2?copper:ivory,130.518,20.94-i*.277,z,.084,.045,i%2?.137:.31);
 }});
 part('reference/dry-seamed-jacket',()=>{for(let [z0,z1] of [[-94.6,-96.5],[-98.1,-100.1],[-103.4,-106.3]]){pipeZ(refX,Y,z0,z1,.327,.071,blue,tau*.737);pipeZ(refX,Y,z1,z1+.093,.368,.078,chrome);}});
 part('return/dual-gallery-cutaway',()=>{for(let x of [133.4,136.7,141.24,144.45]){pipeX(x-.249,x+.249,Y,-107,.380,.075,blue,tau*.76);b.box(copper,x,21.23,-106.69,.36,.226,.17);}
 for(let x of [135.0,139.4]){b.box(dark,x,20.15,-107,.55,.28,1.03).box(stone,x,18.21,-107,.82,3.83,.70);}});
 part('socket/cast-bell-and-adapter',()=>{pipeZ(145,Y,-110.41,-110.96,.426,.088,copper);pipeZ(145,Y,-110.94,-111.13,.474,.116,chrome);b.box(blue,145,20.59,-110.62,1.32,.46,.89);for(let x of [144.43,145.57])b.cyl(chrome,x,20.88,-110.62,.104,.135,6);});
 finish('fixed-castings-and-structural-saddles');
 const shoes=[];for(let [k,z,len] of [[0,-96,2],[1,-102.5,3]]){let shoe=group(W,fX,Y,z),prefix=k?'wall/':'ground/';
 part(prefix+'moving-centreline-bore',()=>pipeZ(0,0,-len*.5,len*.5,.167,.040,copper));
 part(prefix+'two-slip-glands',()=>{for(let s of [-1,1]){let zz=s*len*.5;pipeY(0,-.14,.13,zz,.298,.066,k?green:copper);pipeY(0,-.082,.011,zz,.324,.071,chrome);pipeY(0,.015,.095,zz,.321,.071,ivory);for(let j=0;j<3;j++)pipeY(0,.132+j*.085,.156+j*.085,zz,.252-j*.008,.039,inner);}});
 part(prefix+'return-yoke-and-guide-car',()=>{b.box(k?blue:dark,-.421,-.275,0,.39,.32,len+.45);for(let s of [-1,1])b.box(copper,-.49,-.196,s*(len/2-.21),.217,.388,.288);
 b.box(ivory,-.57,-.085,0,.167,.10,.552).box(red,-.59,-.08,.276,.174,.166,.081);});
 part(prefix+'service-sleeve-with-actual-slot',()=>{pipeZ(0,0,-len*.5+.32,len*.5-.32,.279,.057,k?green:blue,tau*.68);});
 finish(k?'wall-return-shoe':'ground-return-shoe',shoe);shoes.push(shoe);}
 const legs=[];for(let [z,len] of [[-96,2],[-102.5,3]]){let leg=group(W,fX,Y,z);part('telescope/inner-legs-'+len,()=>{for(let s of [-1,1])pipeY(0,0,-1,s*len*.5,.168,.038,copper);});finish(len===2?'ground-telescopic-risers':'wall-telescopic-risers',leg);legs.push(leg);}
 const selector=group(W,131.1,21,-101);part('selector/brass-face-gate',()=>{b.save(0,.055,0,0,0,Math.PI/2).cyl(dark,0,0,0,.358,.782,14).restore();b.box(chrome,.412,.014,0,.077,.62,.135);b.box(ivory,.423,.249,0,.097,.14,.16);});finish('quarter-turn-gate',selector);
 const feel=group(W,145,21,-111.23);part('monitor/residual-pressure-leaf',()=>{b.box(copper,0,.014,0,.91,.102,.092);b.box(ivory,.361,.042,0,.172,.214,.083);b.box(blue,-.355,-.012,0,.221,.252,.145)});finish('output-reed',feel);
 const jaw=group(W,145,20.61,-111.23);part('latch/double-detent-jaw',()=>{b.box(dark,0,.01,0,.73,.10,.11);for(let s of [-1,1])b.box(chrome,s*.33,.09,0,.102,.231,.125);});finish('locked-flange',jaw);
 const clip=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));let state={};
 return {group:W,meshes,parts,measures:{reference:31,baseOther:32.8,raisedBypass:4.2,maxSlide:2.1},setVisible(on){W.visible=!!on},
 update({measurement,difference=1.8,face=0,peak=1,latched=0,t=0,paths,reduce=false}={}){
  if(measurement){difference=measurement.b-measurement.a;peak=measurement.peak;paths=measurement.paths;}
  const f=clip(face,0,1),fd=clip((difference-1.8-4.2*f)/2,0,2.1),wd=2.1*f;
  shoes[0].position.y=paths?.[1]?.[3]?.[1]??21-fd;shoes[1].position.y=paths?.[1]?.[7]?.[1]??21-wd;
  for(let k=0;k<2;k++){let length=21-shoes[k].position.y;legs[k].scale.y=Math.max(.001,length);legs[k].visible=length>.001;}
  selector.rotation.x=-f*Math.PI/2;feel.rotation.z=reduce?Math.min(1.93,peak)*.18:Math.min(1.93,peak)*(.14+.109*Math.sin(t*9.57));jaw.rotation.z=latched?latched===1?-.43:.43:0;
  state={difference,face:f,peak,latched,slide:21-shoes[0].position.y,wallDrop:21-shoes[1].position.y,selector:selector.rotation.x,leaf:feel.rotation.z,pawl:jaw.rotation.z};},read(){return {...state}}};
}
