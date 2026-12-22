import {initial,poses} from './instrument.js'
import {inertiaGraph as graph,inertiaStages,inertiaStart,hingeReady} from './inertia.js'

export const radius=6, bank=11.5, pad=1.85, halfSpan=.85
export const angle=tick=>tick*Math.PI/6

// Reuse the moon boat's orbit at half scale, about the local origin.
export function orbitPoint(orbit){
  const {n}=poses({...initial,orbit})
  return {x:n.x/2,z:(n.z+50)/2}
}

export function sample(s,action,t){
  const trace=action?.trace
  if(!trace)return {orbit:s.tick/3,wheel:s.wheel,second:s.second}
  const i=trace.findIndex((p,j)=>j && p.time>=t)
  if(i<0)return trace.at(-1)
  const a=trace[i-1],b=trace[i],f=(t-a.time)/(b.time-a.time)
  const value=k=>a[k]+(b[k]-a[k])*f
  return {orbit:value('orbit'),wheel:value('wheel'),second:value('second')}
}

// 從實際軌跡讀累計，保留跨過零點時的正負號。第一題只看足跡。
export function readings(s,action){
  if(s.stage===1)return []
  const board=inertiaStages[s.stage-1],to=action?.next??s
  const line=action?.trace,from=line?.[0],last=line?.at(-1)
  const rows=[]
  if(line){
    const beats=Array.from({length:action.power},(_,i)=>action.power-i)
    rows.push('推力　'+beats.join(' ＋ ')+' ＝ '+(line.length-1)+' 刻')
  }
  const stop=board.teeth.includes(to.tick)||board.outer?.includes(to.tick)
  const start=from?Math.round(from.orbit*3)+' → ':''
  rows.push('轉臺　'+start+to.tick+'　對岸 '+board.exit+(stop&&line?'　停齒不計':''))
  const value=key=>{
    if(!line)return String(to[key])
    const delta=last[key]-from[key]
    return from[key]+(delta<0?'－':'＋')+Math.abs(delta)+' → '+to[key]
  }
  const mode=!to.gear?'分離':to.reverse?'逆轉':to.garden&&!board.outer?'空排':''
  const inside=to.garden?'外':'內',outside=to.garden?'內':'外'
  rows.push((board.outer?inside+'排 ':'')+'水斗　'+value('wheel')+'　目標 '+board.wheel+' '+mode)
  if(board.outer)rows.push(outside+'排 副輪　'+value('second')+'　目標 '+board.second)
  if(board.latch!==undefined)rows.push('鉸橋　水斗 '+board.latch+(board.back?'・逆轉':'')+(hingeReady(to)?'　已對齊':'　未對齊'))
  return rows
}

export class InertiaWalk {
  constructor(stage=1){
    this.history=[]
    this.enter(stage)
  }
  enter(stage){
    this.s=inertiaStart(stage)
    this.lastPush=null
    this.x=0
    this.r=radius
    this.motion=null
    this.done=false
    this.target=null
  }
  get bridge(){return graph.bridges(this.s)[0]?.[1]}
  get at(){
    if(this.r<=radius+pad-.2)return 'disc'
    if(this.r>=bank-pad+.2)return this.bridge
    return null
  }
  get actions(){
    return this.motion||this.done ? [] : graph.options(this.s,this.at)
  }
  command(index){
    const action=this.actions[index]
    if(!action)return false
    const {s,x,r}=this
    this.history.push({s,x,r,lastPush:this.lastPush})
    if(this.history.length>128)this.history.shift()
    this.motion={action,time:0,duration:action.power ? .45*action.power+.22 : .65}
    this.target=null
    return true
  }
  undo(){
    const snap=this.history.pop()
    if(snap)Object.assign(this,snap,{motion:null,target:null,done:false})
  }
  // One tap follows only the span currently open. Any manual movement takes over.
  walkTo(outward){
    if(this.motion||this.done||!this.bridge)return
    this.target=outward ? bank : radius
  }
  step(dt,dx=0,dz=0){
    if(this.done)return
    if(this.motion){
      const m=this.motion
      m.time=Math.min(1,m.time+dt/m.duration)
      if(m.time===1){
        this.s=m.action.next
        this.lastPush=m.action.power?m.action:null
        this.motion=null
      }
      return
    }
    if(dx||dz)this.target=null
    const a=angle(this.s.tick),c=Math.cos(a),s=Math.sin(a)
    let vx=dx*c-dz*s,vr=dx*s+dz*c
    if(this.target!==null){
      vx=-this.x
      vr=Math.abs(vx)>.02 ? 0 : this.target-this.r
      if(Math.hypot(vx,vr)<.01){this.target=null;return}
      const scale=Math.max(.001,dt*4.8)
      vx/=scale
      vr/=scale
    }
    // Substeps keep the player on the same connected floor even at low frame rates.
    const length=4.8*dt/Math.max(1,Math.hypot(vx,vr))
    const count=Math.max(1,Math.ceil(length/.08))
    const bridge=this.bridge
    const safe=(x,r)=>Math.hypot(x,r-radius)<=pad-.2 ||
      (bridge && (Math.hypot(x,r-bank)<=pad-.2 ||
       (Math.abs(x)<=halfSpan-.18 && r>=radius && r<=bank)))
    for(let j=0;j<count;j++){
      const x=this.x+vx*length/count,r=this.r+vr*length/count
      if(safe(x,this.r))this.x=x
      if(safe(this.x,r))this.r=r
    }
    if(bridge==='shore' && this.r>=bank-.6){
      if(this.s.stage===inertiaStages.length)this.done=true
      else this.enter(this.s.stage+1)
    }
  }
}
