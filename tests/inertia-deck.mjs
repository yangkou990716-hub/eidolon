// 橋與外排銅齒共用一個刻度時，玩家肩寬內不能留下凸齒。
import assert from 'node:assert/strict'
import {Group,Raycaster,Vector3} from '../src/three.module.min.js'
import {inertiaModel} from '../src/inertiaModel.js'
import {InertiaWalk,angle} from '../src/inertiaWalk.js'
import {search} from '../src/instrument.js'
import {inertiaGraph as graph} from '../src/inertia.js'
let spans=0
for(let h=1;h<=8;h++){
  const game=new InertiaWalk(h)
  const {root,draw}=inertiaModel(new Group(),h)
  function check(){
    if(!game.bridge)return
    draw(game)
    root.updateMatrixWorld(true)
    const meshes=[]
    root.traverseVisible(m=>{if(m.isMesh)meshes.push(m)})
    const a=angle(game.s.tick),down=new Vector3(0,-1,0)
    for(const x of [-.62,-.31,0,.31,.62])for(let i=0;i<=24;i++){
      const point=new Vector3(x,1.9,7.6+i*.1).applyAxisAngle(down,-a)
      const ray=new Raycaster(point,down,0,1.73)
      assert(!ray.intersectObjects(meshes,false).length,'第 '+h+' 題橋面被擋住 '+x+' / '+i)
    }
    spans++
  }
  const {list}=search(game.s,'disc',graph.goal,90000,graph)
  for(const [id,k] of list){
    game.s=graph.options(game.s,id)[k].next
    check()
  }
}
console.log('白模橋面淨空',spans,'次')
