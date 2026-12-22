// Passive, rigid crossed-axis extractor. Game integration is deliberately absent.
const id=[[1,0,0],[0,1,0],[0,0,1]]
const unit={A:[0,1,0],B:[0,0,1]}
const round=x=>Math.round(x)
const copy=m=>m.map(v=>v.slice())
const dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const length=v=>Math.hypot(...v)
const delta=(a,b)=>length(a.map((x,i)=>x-b[i]))
const tipLocal=[1.30,.11,0], witnessFaceLocal=[0,1,0]
export const axes=Object.freeze({A:'world Y',B:'world Z'})
export const pivotReach=length(tipLocal)
const mount=[0,0,0]
function coordinate(M,x){
 return M[0].map((_,j)=>x[0]*M[0][j]+x[1]*M[1][j]+x[2]*M[2][j])
}
function rotate(v,u,angle){
 const c=Math.cos(angle),s=Math.sin(angle),d=dot(u,v),k=cross(u,v)
 return v.map((q,i)=>q*c+k[i]*s+u[i]*d*(1-c))
}
export function turned(m,axis,sign=1,u=1){
 if(!unit[axis]||![1,-1].includes(sign)||!Number.isFinite(u)||u<0||u>1)throw RangeError('bad input')
 const M=m.map(col=>rotate(col,unit[axis],sign*Math.PI/2*u))
 return u===1?M.map(col=>col.map(round)):M
}
export const start=()=>copy(id)
const vector=(m,v)=>coordinate(m,v).map((x,i)=>x+mount[i])
const socketDef=(order,name)=>{
 const m=order.reduce((pose,axis)=>turned(pose,axis),start())
 return Object.freeze({name,centre:vector(m,tipLocal),normal:coordinate(m,witnessFaceLocal)})
}
export const shelves=Object.freeze([
 socketDef(['A','B'],'肩側導棧'),socketDef(['B','A'],'低楔觀路')
])
export function geometry(m){
 const nose=vector(m,tipLocal),face=coordinate(m,witnessFaceLocal)
 const fit=shelves.map(s=>({name:s.name,offset:delta(nose,s.centre),faceDot:dot(face,s.normal)}))
 const live=fit.find(s=>s.offset<.022&&s.faceDot>.999)
 return {nose,face,fit,engaged:live?.name??null}
}
// At rest, Cube orientations = 24 states. An integer key serializes actual
// geometry—not a guessed completion flag. Transition reconstructs a held
// exact pose and does not smear two rotations into one arbitrary axis.
function key(m){return m.flat().join(',')}
export const basis=(function(){
 const seen=new Map(),q=[start()]
 while(q.length){
  const m=q.shift(),k=key(m)
  if(seen.has(k))continue
  seen.set(k,m)
  for(const a of Object.keys(unit))q.push(turned(m,a))
 }
 return [...seen.values()].map(m=>Object.freeze(m.map(v=>Object.freeze(v))))
})()
export function transit(index,axis,sign=1,p=1){
 if(!Number.isInteger(index)||!basis[index])throw RangeError('bad pose')
 const m=turned(basis[index],axis,sign,p)
 const next=p===1?basis.findIndex(b=>key(b)===key(m)):null
 return {index:next,visual:m,...geometry(m)}
}
// When controls are moving, an existing passage stays on the old walkable
// route. The driver requires the station's approach chamber is unoccupied.
// The exact degree of wall-dependent overhead clearance is a later stage.
export function lane(index,{moving=false,shoulderReady=false}={}){
 const {engaged}=geometry(basis[index])
 if(moving)return null
 if(engaged==='肩側導棧'&&!shoulderReady)return null
 return engaged
}
