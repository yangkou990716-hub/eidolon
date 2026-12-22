// Independent constraint fixture, not bundled and not a place the player can yet visit.
// Dimensions are metres. Traveller gravity does not appear in the socket test:
// the block is rigid, and the receiver's own local cross-section decides.
export const keyPieces=[
 {tag:'blade',profile:[-.32,-.10,.32,.10],depth:[-.38,.28]},
 {tag:'head-lug',profile:[.13,.10,.32,.31],depth:[-.17,.16]},
 {tag:'heel-lug',profile:[-.32,-.24,-.15,-.10],depth:[-.38,-.26]}
]
const slot=(main,side,heel)=>[main,side,heel]
const quarter=Math.PI/2, maxNose=.28, maxStroke=.285
const cell=(x,y)=>[x,y]
const qs=(p,k)=>{
 let n=(k%4+4)%4
 for(;n;n--)p=[-p[1],p[0]]
 return p
}
const rectCorners=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]]
const box=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]
function rotatedRect(rect,turn){return box(rectCorners(rect).map(p=>qs(p,turn)))}
export const openMouth=slot([-.35,-.13,.35,.13],[.10,.08,.35,.34],[-.35,-.27,-.12,-.08])
export const narrowThroat=[[-.35,-.123,.35,.123]]
const makeWell=(frame,slotTurn,base=[0,0])=>({
 frame,slotTurn,base,
 plates:[{z:0.0,slots:openMouth.map(r=>rotatedRect(r,slotTurn))},
         {z:.56,slots:narrowThroat.map(r=>rotatedRect(r,slotTurn))}]
})
export const sockets={
 floor:makeWell(0,0),       // Key apron, positive face.
 wall:makeWell(1,1),        // Side plane: a new slot, not a mirror of the HUD.
}
const hullArea=p=>Math.abs(p.reduce((sum,q,i)=>{const n=p[(i+1)%p.length];return sum+q[0]*n[1]-q[1]*n[0]},0))*.5
const crosses=(a,b,h)=>a+(b-a)*h
function cut(points,axis,edge,side){
 const out=[]
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],f=(a[axis]-edge)*side,g=(b[axis]-edge)*side
  if(f>=0)out.push(a)
  if((f<0)!==(g<0)){
   const t=f/(f-g);out.push([crosses(a[0],b[0],t),crosses(a[1],b[1],t)])
  }
 }
 return out
}
function clipRect(p,r){
 for(let i=0;i<4;i++)p=cut(p,i%2,r[i],i<2?1:-1)
 return p
}
const meet=(a,b)=>{const m=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];return m[0]<m[2]&&m[1]<m[3]?m:null}
function coveredArea(poly,open){
 let area=0
 // Exact union area for at most three convex, rectangular openings.
 for(let mask=1;mask<1<<open.length;mask++){
  let R=null,begin=false,terms=0
  for(let j=0;j<open.length;j++)if(mask>>j&1){
   R=begin?meet(R,open[j]):open[j];begin=true;terms++
   if(!R)break
  }
  if(R)area+=(terms%2?1:-1)*hullArea(clipRect(poly,R))
 }
 return area
}
function testPiece(piece,slot,turn,offset){
 const co=Math.cos(turn*quarter),si=Math.sin(turn*quarter)
 const profile=rectCorners(piece.profile).map(([x,y])=>cell(x*co-y*si+offset[0],x*si+y*co+offset[1]))
 return Math.max(0,hullArea(profile)-coveredArea(profile,slot))
}
export function fit(side,worldTurn,offset=[0,0]){
 const opening=sockets[side]
 if(!opening||!Number.isFinite(worldTurn)||!offset.every(Number.isFinite))return null
 const turn=worldTurn-opening.frame
 // Overlap can only change when one end of a prism reaches a fixed plate.
 // Evaluate the actual breakpoints rather than hoping a fixed update step
 // catches an obstruction in a very thin plate.
 const frames=[]
 for(let plate of opening.plates)for(let piece of keyPieces){
  const [minZ,maxZ]=piece.depth
  const enter=plate.z-maxZ,exit=plate.z-minZ
  if(enter>maxStroke || exit < -maxNose)continue
  const solidArea=testPiece(piece,plate.slots,turn,offset)
  frames.push({plate:plate.z,piece:piece.tag,enter,exit,solidArea})
 }
 frames.sort((a,b)=>a.enter-b.enter||a.plate-b.plate)
 const jam=frames.find(x=>x.solidArea>1e-10)||null
 return {side,worldTurn,turn,offset,stroke:jam?jam.enter-.002:maxStroke,fits:!jam,jam,frames}
}

// Orthogonal service bypass: a truly reeved belt, not a filter on weight.
// Fixed length shares actual spans. Direct runs are changed only by one end;
// folded runs contribute twice, so identical take-up gives half rider travel.
export const routing={
 apron:{staticLength:9.4,suspensionRuns:1,lowerStop:1.2,upperStop:1.8,dockHeight:1.68},
 wall:{staticLength:8.16,suspensionRuns:2,lowerStop:1.2,upperStop:1.8,dockHeight:1.52}
}
export function belt(kind,spool){
 const r=routing[kind]
 if(!r||!Number.isFinite(spool)||spool<0||spool>1)return null
 const L=10.0+spool*1.2
 const withoutStop=(L-r.staticLength)/r.suspensionRuns
 const height=Math.min(r.upperStop,Math.max(r.lowerStop,withoutStop))
 // A descending plate can still be below a ready dock. Cable cannot invent
 // tension after either stop; slack or overstretch is separated from fit.
 const slack=L-(r.staticLength+height*r.suspensionRuns)
 return {kind,spool,totalLength:L,height,slack,aligned:Math.abs(slack)<1e-9&&Math.abs(height-r.dockHeight)<=.026}
}
export function relay(side,worldTurn,pocket,spool){
 const k=fit(side,worldTurn,pocket),rig=belt(side==='wall'?'wall':'apron',spool)
 if(!k||!rig)return null
 return {key:k,rig,reached:k.fits&&rig.aligned}
}
