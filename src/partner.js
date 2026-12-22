import {v} from './world.js'
import {options} from './instrument.js'

const limit=10,grace=2.5
export const canRecord=g=>!g.s.home&&g.s.study&&!g.s.return&&!g.s.link&&g.at==='out'&&!g.anim&&!g.pending
export const pad=v(-40,0,-63.42)
const sample=g=>({t:g.partner.elapsed,pos:g.pos.clone()})
// Rehearsal uses the live collision solver, but never writes visited flags,
// saves, story, rewards or undo history. Only the paired fold is committed.
function restore(g,message){
 const {anchor,pos,yaw,pitch,zoom}=g.partner
 g.resetTo(anchor)
 g.pos.copy(pos);g.focus.copy(pos)
 g.cy=g.yaw=yaw;g.cp=g.pitch=pitch;g.cz=g.zoom=zoom
 g.keys={};g.stick=[0,0]
 if(message)g.say(message,3)
}
export function cancelPartner(g){
 if(!g.partner)return
 restore(g,'已回到錄製起點。')
 g.partner=null
}
export function recordPartner(g){
 if(g.partner)cancelPartner(g)
 if(!canRecord(g))return
 const {yaw,pitch,zoom}=g
 g.partner={mode:'record',elapsed:0,anchor:g.snapshot(),pos:g.pos.clone(),yaw,pitch,zoom,frames:[]}
 g.partner.frames.push(sample(g));g.say('',0)
}
export function playPartner(g){
 const p=g.partner
 if(p?.mode!=='ready')return
 restore(g);p.mode='play';p.elapsed=0;p.cursor=0
}
export function markFold(g){
 const p=g.partner
 p.frames.push(sample(g));p.duration=p.elapsed;p.mode='ready'
 restore(g,'已記下折橋。回放時，走上鉸橋另一端的雙環。')
}
export function partnerText(g){
 const p=g.partner
 if(!p)return ''
 if(p.mode==='record')return '錄製中 '+(limit-p.elapsed).toFixed(1)+' 秒　走到歸途鉸橋，稍等再折回'
 if(p.mode==='ready')return '預覽　東壁 → 歸途鉸橋　'+p.duration.toFixed(1)+' 秒折橋'
 const rest=p.duration-p.elapsed
 return (rest>0?'殘影還有 '+rest.toFixed(1)+' 秒到達':'殘影已到達，等待中')+'　站上鉸橋雙環'
}
export function tickPartner(g,dt){
 const p=g.partner
 if(!p||p.mode==='ready')return
 p.elapsed+=dt
 if(!['out','turn'].includes(g.at)){cancelPartner(g);return}
 if(p.mode==='record'){
  if(p.elapsed>=limit){cancelPartner(g);g.say('未錄到折橋。可從東壁重新錄製。',4)}
  else if(p.elapsed-p.frames.at(-1).t>=1/30)p.frames.push(sample(g))
  return
 }
 // The action time is absolute in simulation seconds. Never advance one
 // recorded frame per display frame, or consume time while paused.
 const f=p.frames
 while(p.cursor+1<f.length&&f[p.cursor+1].t<=p.elapsed)p.cursor++
 const a=f[p.cursor],b=f[p.cursor+1]
 p.ghost=a.pos.clone()
 if(b&&!g.prefs.reduce)p.ghost.lerp(b.pos,(p.elapsed-a.t)/(b.t-a.t))
 if(p.elapsed<p.duration)return
 if(g.at==='turn'&&g.pos.distanceTo(pad)<1.08){
  g.partner=null;g.keys={};g.stick=[0,0]
  g.command(options(g.s,'turn').length,'echo')
 }else if(p.elapsed>=p.duration+grace){
  p.mode='ready';restore(g,'這次沒踩到雙環。提早站好，或重新錄製。')
 }
}
