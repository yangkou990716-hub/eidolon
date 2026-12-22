import {area,mod,path,search} from './instrument.js'

// S = near shore, Z = far shore. One grid interval is eight metres.
// A gate is either a quarter turn (r) or one face of a tilting bridge (f).
function basin(name,points,links){
 const poses={},controls={}
 for(const [id,[x,north,drive]] of Object.entries(points)){
  poses[id]={id,x:x*8,y:0,z:-north*8,r:0,a:0}
  if(drive)controls[id]=drive
 }
 const lanes=links.split(' ').map(([a,b,drive,stop])=>({a,b,drive,stop:Number(stop)}))
 return {name,poses,controls,lanes}
}

export const basins=[
 basin('一折',{S:[0,0],A:[0,1],Z:[1,1]},'SA AZ'),
 basin('兩面',{S:[0,0],A:[0,1,'f'],Z:[0,2]},'SA AZf1'),
 basin('偏岸',{
  S:[0,0],A:[0,1,'r'],B:[-1,1],C:[1,1],D:[0,2],Z:[1,2]
 },'SA ABr0 ACr1 ADr2 DZ'),
 basin('岔聲',{
  S:[0,0],A:[0,1],B:[-1,1,'f'],C:[1,1,'r'],D:[1,2],Z:[0,2]
 },'SA AB ACf1 CDr1 DZ'),
 basin('水背',{
  S:[0,0],A:[0,1,'f'],B:[-1,1,'r'],C:[1,1],D:[1,2],Z:[0,2]
 },'SA ABf1 ACf0 CDr2 DZ'),
 basin('回汀',{
  S:[0,0],A:[0,1,'r'],B:[-1,1,'f'],C:[0,2],D:[0,3],Z:[1,3]
 },'SA ABr1 ACr2 CDf1 DZ'),
 basin('倒弦',{
  S:[0,0],A:[0,1,'f'],B:[-1,1,'r'],C:[-1,2],D:[0,2,'f'],E:[1,2],Z:[1,3]
 },'SA ABf1 BCr2 CD DEf0 EZ'),
 basin('應曉',{
  S:[0,0],A:[0,1,'r'],B:[-1,1,'f'],C:[0,2],D:[1,2,'r'],E:[1,3,'f'],L:[0,3],Z:[-1,3]
 },'SA ABr1 ACf1 CDr1 DEr3 ELf0 LZ')
]

export const start={r:0,f:0,heard:0}
export const aligned=(s,lane)=>!lane.drive||s[lane.drive]===lane.stop
export const remembered=(s,index)=>!!(s.heard&(1<<index))
export const reached=(_,reach)=>reach.has('Z')
export const revealSeconds=3

// The pulse follows physically aligned sockets, including ones not heard yet.
// Only sound changes the traveller's knowledge. Visibility never enters the graph.
export function rules({controls,lanes}){
 const edges=(s,all=false)=>lanes.flatMap((lane,i)=>
  aligned(s,lane)&&(all||remembered(s,i))?[[lane.a,lane.b,'span']]:[])
 const bridges=s=>edges(s)
 function sound(s,at){
  const open=edges(s,true),near=area(open,at)
  let heard=s.heard
  for(const [i,lane] of lanes.entries()){
   if(near.has(lane.a)&&aligned(s,lane))heard|=1<<i
  }
  // Return the bearing of the first leg, not a straight line through a wall.
  const targets=[...near].filter(id=>id!==at&&controls[id])
  const toward=near.has('Z')?'Z':targets[0]??[...near].at(-1)
  const route=path(open,at,toward)
  return {label:'敲鐘',kind:'bell',next:{...s,heard},echo:route[1]??at}
 }
 function options(s,at){
  const result=[sound(s,at)]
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
