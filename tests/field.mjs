import assert from 'node:assert/strict'
import {recorder,summary} from '../tools/field.js'
import {checkpoints,build} from '../tools/trial.mjs'
import {bridges,area} from '../src/instrument.js'
const stats=summary([16,16,18,24,26])
assert.deepEqual([stats.FPS,stats.P50毫秒,stats.P95毫秒],[50,18,26])
const r=recorder(1000)
const g={odometer:0,at:'a',s:{roll:0,claw:0}}
const step=(ms,scene='庭院')=>r.frame(ms,g,scene,'自動','直向','780 × 1688')
step(1000);step(1020)
g.odometer=1;step(2000)
r.visibility(true,2000);step(9000)
r.visibility(false,12000);step(12000);step(12020)
g.at='o';g.s.roll=1;step(13000,'翻橋')
r.note('提示',13100);r.note('提示',13900)
g.at='c';step(14000)
g.s.claw=1;step(14100)
g.at='o';step(14200)
g.at='n';step(15000)
const d=r.report(15000)
assert.equal(d.前景秒數,4)
assert.deepEqual(d.首次到達秒數,{移動:1,翻橋:2,提示:2.1,牽引栓:3,掛鉤:3.1,掛鉤後回橋:3.2,月舟:4})
assert.equal(d.場景[0].最慢毫秒,980)
const stops=checkpoints()
assert.equal(stops.初始鉸橋.count,0)
assert.equal(stops.月舟.at,'n')
assert.equal(stops.月舟.s.gear,1)
assert.equal(stops.月舟.s.water,0)
assert.equal(stops.懸河花園.at,'g')
assert.equal(stops.無聲歸途.at,'hub')
for(const {at,s} of Object.values(stops))assert(area(bridges(s),at).size>1)
const t=build()
for(const js of Object.values(JSON.parse(t.split('const pack=')[1].split(';\nconst links=')[0]))){
 if(js.includes('localStorage.'))assert(js.startsWith('const trialData='))
}
console.log('Study timing, pause isolation, percentiles, milestones, four reachable checkpoints and isolated storage passed')
import {summarize} from '../tools/trial-summary.mjs'
const make=t=>({類型:'試玩',版本:'trial',首次到達秒數:t})
const agg=summarize([make({移動:18}),make({移動:36,翻橋:96}),make({})])
assert.deepEqual(agg.slice(0,4).map(x=>x.完成),[2,1,0,0])
assert.equal(agg[0].時間內,1)
assert.equal(agg[0].完成者中位秒,27)
assert.equal(agg[2].完成者中位秒,null)
assert.throws(()=>summarize([make({}),{...make({}),類型:'實機'}]))
assert.throws(()=>summarize([make({}),{...make({}),版本:'other'}]))
const skip=recorder(0)
skip.note('移動',500)
skip.checkpoint(1500)
skip.frame(1600,g,'花園','自動','直向','390 × 844')
skip.frame(1650,g,'花園','自動','直向','390 × 844')
const after=skip.report(1650)
assert.equal(after.首次切換場景秒數,1.5)
assert.deepEqual(after.首次到達秒數,{移動:.5})
assert.equal(after.場景[0].FPS,20)
import {observations} from '../tools/trial-summary.mjs'
const survey=recorder(0)
const room={at:'w',s:{claw:0},odometer:1,speed:0}
const frame=(t,size='390 × 844')=>survey.frame(t,room,'庭院','流暢','直向',size)
frame(1000);frame(1100)
room.speed=1;frame(2700)
room.at='c';frame(3000)
survey.opened('地圖',3000);survey.opened('提示',3400);survey.opened('提示',3500)
survey.opened('預演',3600);survey.opened('回看',3700)
frame(3800,'320 × 690');frame(3900,'320 × 690')
survey.checkpoint(4000);survey.opened('提示',4500)
const result=survey.report(5000)
assert.equal(result.首次側廊停步秒數,1.7)
assert.equal(result.首次側廊出口,'往牽引栓')
assert.deepEqual(result.主動查看次數,{地圖:1,提示:2,圖鑑:0,預演:1,回看:1})
assert.equal(result.首次到達秒數.提示,3.4)
assert.equal(result.場景.length,2)
assert.deepEqual(observations([{...make({}),觀察紀錄:{首次卡點:'找不到路',首次迷路:'私密備註'}}]),[{項目:'首次卡點',結果:'找不到路',人數:1}])
console.log('Corner, distinct help/preview/history events, resolution groups, and anonymous observation totals passed')

g.s.gear=0
step(16000)
assert(!('理解連動' in r.report(16000).首次到達秒數))
r.event('理解連動',16500,'月舟')
r.event('提示',17000,'月舟')
r.event('找不到路',17500,'離合臺')
r.event('不懂機關',18000,'水斗輪')
g.s.water=1
g.anim={}
step(19000)
g.anim=null
step(20000)
const observed=r.report(20000)
assert.deepEqual(observed.事件紀錄.map(e=>e.秒數),[5.5,6,6.5,7])
assert.equal(observed.首次到達秒數.提示,2.1)
const rows=summarize([make(observed.首次到達秒數),make({})])
for(const [name,seconds] of Object.entries({分離輪軸:5,理解連動:5.5,成功取水:9})){
 const row=rows.find(r=>r.里程碑===name)
 assert.deepEqual([row.完成,row.完成者中位秒,row.時間內],[1,seconds,null])
}
skip.event('提示',2000,'水斗輪')
assert.deepEqual(skip.report(2100).事件紀錄,[])

const motion=recorder(0)
const phase=(t,speed,anim=false,area='庭院')=>motion.frame(t,{...g,speed,anim},area,'自動','橫向','844 × 390')
phase(0,1);phase(1200,0,true);phase(3500,0)
motion.interrupt();phase(5000,0);phase(5600,1,false,'花園')
phase(6000,0,false,'花園');motion.checkpoint(6000);phase(7000,1);phase(8000,1)
assert.deepEqual(motion.report(8500).分區秒數,[
 {區域:'庭院',走路:1.2,機關演出:2.3,停留:.6},
 {區域:'花園',走路:.4,機關演出:0,停留:0}
])
assert(!readFileSync('dist/index.html','utf8').includes('onFieldCommand'))
import {readFileSync} from 'node:fs'
console.log('Per-region timing excludes pauses and jumps. Production has no recording hooks.')
