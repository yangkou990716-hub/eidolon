import {search,names} from './instrument.js'
import {wedgeGraph} from './wedge.js'
import {wedgeFields} from './wedge-zone-rules.js'
import {wedgeRead} from './wedgeGuide.js'

const questions=[
 ['看看白銷落在哪一面','白銷旁還有一道青痕。','同樣轉兩根軸，先後對調，青痕會朝向另一邊。'],
 ['讓光越過石肋','低處有一小圈銅。','入光口決定高度，鏡面決定落點。'],
 ['讓穿榫滑進對岸的槽','梁底有一道擦痕。柱縫裡也有一道。','橫梁下要讓出上緣，柱縫只容側面。到了槽前才把榫肩轉正。'],
 ['去北肩看另一道抱閂','第一道光正好照在低處。','低路有光可以托，換岩葉去上面。'],
 ['讓兩端同時承重','先看看腳下的路靠什麼托住。','一束光不能照兩個地方。要換高光，先讓岩葉回低處。'],
 ['把吊舌送到低嘴','一股繩垂向底榫。','兩柱先回中線。折返要吃掉一段索，留意吊舌的高度。'],
 ['從梁底托住叉尖','梁下只差一道細縫。','試著讓左柱多吃一點重量。叉尖需要簧舌，也得留住半道楔口。'],
 ['借底榫拉來觀臺','底榫比折返的末端近。','少繞一輪，繩尾反而多出一截。看低嘴制輪上的亮痕。'],
 ['讓觀臺背榫入槽','只有一邊能靠岸，另一邊有什麼？','右臂能轉直軸。背榫要用地門第一次的相反次序。'],
 ['從壁面牽回短索','貼壁後，輪上亮痕換邊了。','鬆索到繩痕相合。楔口開得愈大，壁面握力愈小。'],
 ['沿回索回長橋','回索那頭有兩下輕響。','短臂回到地門，金線通往迴流臺。']
]
// Only the last hint gives an operation. Search again after any detour,
// including docking on the wrong side or revisiting a solved mechanism.
const cache=new WeakMap()
export function wedgeHint(s,at){
 const old=cache.get(s)
 if(old?.at===at)return old
 const n=s.wedgeStage||0,[title,look,relation]=questions[n]
 const goal=(u,a)=>n<10?u.wedgeStage>n:a.has('hub')
 const [id,index]=search({...wedgeFields,...s},at,goal,1000,wedgeGraph).list[0]||['hub']
 const action=index==null?'沿金線走回迴流臺。':
  '在'+names[id]+'按「'+wedgeGraph.options(s,id)[index].label+'」。'
 const lines=[look,relation,id==='hub'?'沿著西橋走回長橋。':'看看'+names[id]+'。'+wedgeRead(s,id),action]
 const hint={at,title,id,index,lines}
 cache.set(s,hint)
 return hint
}
