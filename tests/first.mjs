// 只在暫存副本提供測試入口，實際行走、碰撞和轉向都走第一章原本的計算。
import {install,ready,$,emit} from './runtime.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'eidolon-'))
try{
 fs.cpSync('src',tmp,{recursive:true})
 fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"module"}')
 const file=path.join(tmp,'game.js')
 fs.appendFileSync(file,`
export const first={begin,travel,windUp,held,hint,active,
 state:()=>({stage,finished,turns,px,pz,roll,busy:!!(auto||turn||folded||ending),k:active().map(d=>d.k)}),
 tick:()=>{dt=1/24;t+=dt;world();camera()}}
`)
 install(844,390,'#I')
 const {first:f}=await import(pathToFileURL(file))
 await ready();f.begin()
 assert.equal($('name').textContent,'日光之線')
 assert.match($('caption').textContent,/搖桿/)
 $('help').click()
 assert.match($('menu').textContent,/金線/)
 emit('keydown','Escape')
 assert.match(f.hint(),/轉動橋面/)
 let frames=0
 function wait(){
  let j=0
  do{f.tick();frames++;if(++j>1400)throw Error('超時')}while(f.state().busy)
  for(let i=0;i<42;i++){f.tick();frames++}
 }
 const go=(x,z)=>{f.travel(x,z);assert(f.state().busy,JSON.stringify(f.state())+' go '+[x,z]);wait()}
 const wind=(n,locked=false)=>{
  assert.equal(!!f.held(),locked,JSON.stringify(f.state()))
  f.windUp(n);assert(f.state().busy);wait()
 }
 const stage=i=>{let s=f.state();assert.equal(s.stage,i,JSON.stringify(s));console.log('stage',s.stage,'turns',s.turns,'roll',s.roll.toFixed(4))}
 wait();stage(0)
 wind(-1);go(14,-5);stage(1)
 go(14,-19);wind(1,true);go(14,-6);wind(1);go(0,-30);stage(2)
 go(0,-47);wind(-1,true)
 go(0,-43);wind(-1);wind(-1)
 go(14,-47);wind(-1,true);wind(-1,true)
 go(14,-43);wind(-1)
 assert.deepEqual(f.state().k,[3,0,2])
 go(0,-69);stage(3)
 go(0,-92.42);assert(f.state().finished)
 console.log('第一章完成',frames,'步')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
