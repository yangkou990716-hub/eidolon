import {area,mod,path,search} from './instrument.js'

// S = near shore, Z = far shore. One grid interval is eight metres.
// A gate is either a quarter turn (r) or one face of a tilting bridge (f).
function basin(name,points,links,voices={}){
 const poses={},controls={}
 for(const [id,[x,north,drive]] of Object.entries(points)){
  poses[id]={id,x:x*8,y:0,z:-north*8,r:0,a:0}
  if(drive)controls[id]=drive
 }
 const lanes=links.split(' ').map(([a,b,drive,stop])=>({a,b,drive,stop:Number(stop),voice:voices[a+b]}))
 return {name,poses,controls,lanes}
}

export const basins=[
 basin('一折兩面',{
  S:[0,0],A:[0,1],B:[1,1,'f'],C:[1,2],Z:[0,2]
 },'SA AB BCf1 CZ'),
 basin('借岸',{
  S:[0,0],A:[0,1,'r'],B:[-1,1,'f'],C:[1,1,'f'],D:[0,2],E:[-1,2],F:[1,2],Z:[0,3]
 },'SA ABr0 ACr1 ADr2 BEf1 CFf0 FDr1 DZf1',{AD:'E'}),
 basin('偏岸',{
  S:[0,0],A:[0,1,'r'],B:[-1,1,'f'],C:[1,1],D:[-1,2],E:[1,2,'f'],Z:[0,2]
 },'SA ACr1 ABf1 BDr2 CE AZr3',{AZ:'D'}),
 basin('岔聲',{
  S:[0,0],A:[0,1,'r'],X:[-1,1],U:[0,2,'f'],B:[-2,1,'f'],D:[-1,2,'f'],E:[-2,2],C:[1,1,'f'],Z:[1,2]
 },'SA AXr0 XBf0 BEf1 EDf1 AUr2 UDf1 ACr1 CZf1',{AC:'B',CZ:'D'}),
 basin('水背',{
  S:[0,0],A:[0,1,'f'],B:[-1,1,'r'],C:[1,1],D:[-1,2],E:[1,2,'r'],Z:[0,2]
 },'SA ABf1 ACf0 BDr2 CEr1 AZf0',{AZ:'D'}),
 basin('回汀',{
  S:[0,0],A:[0,1,'r'],B:[-1,1,'f'],C:[1,1,'f'],X:[-1,2],Y:[1,2],D:[0,2],Z:[0,3]
 },'SA ABr0 ACr1 BXf0 CYf1 ADf0 DZr3',{AD:'X',DZ:'Y'}),
 basin('倒弦',{
  S:[0,0],A:[0,1,'f'],B:[-1,1,'r'],C:[-1,2],D:[0,2,'f'],E:[1,2,'r'],Z:[1,3]
 },'SA ABf1 BCr2 CDf1 DEf0 EZr3',{DE:'C',EZ:'B'}),
 basin('應曉',{
  S:[0,0],A:[0,1,'r'],B:[-1,1,'f'],C:[0,2],D:[1,2,'r'],Q:[1,1],E:[1,3,'f'],L:[0,3],Z:[-1,3]
 },'SA ABr1 ACf1 AQr2 QDf1 CDr1 DEr3 ELf0 LZ',{DE:'B',LZ:'L'})
]

export const start={r:0,f:0,heard:0}
export const aligned=(s,lane)=>!lane.drive||s[lane.drive]===lane.stop
export const remembered=(s,index)=>!!(s.heard&(1<<index))
export const reached=(_,reach)=>reach.has('Z')
export const revealSeconds=3

// The pulse follows physically aligned sockets, including ones not heard yet.
// Only sound changes the traveller's knowledge. Visibility never enters the graph.
export function rules({controls,lanes}){
 const edges=(s,ring=false)=>lanes.flatMap((lane,i)=>
  aligned(s,lane)&&(remembered(s,i)||ring&&!lane.voice)?[[lane.a,lane.b,'span']]:[])
 const bridges=s=>edges(s)
 function sound(s,at,landed){
  // A resonant bank lets us hear the far side of a raised span. Its
  // imprint survives the mist, but it only bears weight when aligned.
  let heard=s.heard,answer
  for(const [i,lane] of lanes.entries())if(landed&&lane.voice===at){
   heard|=1<<i
   answer=lane.b
  }
  const open=edges({...s,heard},true),near=area(open,at)
  for(const [i,lane] of lanes.entries()){
   if(!lane.voice&&near.has(lane.a)&&aligned(s,lane))heard|=1<<i
  }
  // Return the bearing of the first leg, not a straight line through a wall.
  const targets=[...near].filter(id=>id!==at&&controls[id])
  const bank=lanes.find((l,i)=>l.voice&&near.has(l.voice)&&!remembered({heard},i))
  const toward=near.has('Z')?'Z':bank?.voice??targets[0]??[...near].at(-1)
  const route=path(open,at,toward)
  return {label:'敲鐘',kind:'bell',next:{...s,heard},answer,echo:route[1]??at}
 }
 function options(s,at,landed=true){
  const result=[sound(s,at,landed)]
  if(controls[at]==='r')result.push({label:'轉盤',kind:'turn',next:{...s,r:mod(s.r+1)}})
  if(controls[at]==='f')result.push({label:'翻橋',kind:'flip',next:{...s,f:1-s.f}})
  return result
 }
 const code=(s,near)=>[s.r,s.f,s.heard,[...near].sort()[0]].join('/')
 return {bridges,options,code}
}

export function solve(basin,s=start,at='S'){
 return search(s,at,reached,90000,rules(basin))
}
