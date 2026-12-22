import {ground,locate} from './support.js'
import {rules,start,revealSeconds} from './fog.js'

export class FogWalk{
 constructor(basin){
  this.basin=basin
  this.graph=rules(basin)
  this.nodes=Object.fromEntries(Object.keys(basin.poses).map(id=>[id,{userData:{solids:[]}}]))
  this.history=[]
  this.at='S'
  this.pos={x:0,y:0,z:0}
  this.remaining=0
  this.setState(start)
 }
 setState(s){
  this.s=s
  this.floors=ground(this.basin.poses,this.graph.bridges(s),this.nodes,s)
 }
 get landed(){
  const {p,rr}=this.floors[this.at]
  return (this.pos.x-p.x)**2+(this.pos.z-p.z)**2<=rr
 }
 get done(){return this.at==='Z'&&this.landed}
 get actions(){
  const actions=this.graph.options(this.s,this.at,this.landed)
  return this.landed?actions:actions.slice(0,1)
 }
 act(index){
  const action=this.actions[index]
  if(!action)return
  if(action.next.heard!==this.s.heard||action.kind!=='bell'){
   this.history.push({s:this.s,at:this.at,pos:this.pos})
   if(this.history.length>72)this.history.shift()
   this.setState(action.next)
  }
  if(action.kind==='bell')this.remaining=revealSeconds
  return action
 }
 undo(){
  const last=this.history.pop()
  if(!last)return
  this.at=last.at
  this.pos=last.pos
  this.setState(last.s)
  this.remaining=0
 }
 step(dt,x=0,z=0){
  this.remaining=Math.max(0,this.remaining-dt)
  const speed=Math.hypot(x,z)
  if(speed<.09)return
  const distance=Math.min(.2,dt)*4.56*Math.min(1,speed)
  const steps=Math.ceil(distance/.09)
  for(let j=0;j<steps;j++){
   const d=distance/steps,dx=x/speed,dz=z/speed
   const test=(u,w)=>locate(this.floors,this.at,{x:this.pos.x+d*u,y:0,z:this.pos.z+d*w})
   let hit=test(dx,dz)
   // At a bend, a held stick can leave the traveller beside the socket.
   // Slide back to the mouth, testing every substep against the same floor.
   if(!hit)for(const lane of this.floors[this.at].lanes){
    const sign=lane.a.id===this.at?1:-1,u=sign*lane.dx,w=sign*lane.dz
    const along=u*dx+w*dz
    if(Math.abs(along)<.6)continue
    hit=test(u*along,w*along)
    if(!hit&&this.landed&&along>0){
     const p=this.floors[this.at].p
     const side=Math.sign((this.pos.x-p.x)*w-(this.pos.z-p.z)*u)
     if(side)hit=test(-side*w,side*u)
    }
    if(hit)break
   }
   if(!hit)break
   ;[this.pos,this.at]=hit
  }
 }
}
