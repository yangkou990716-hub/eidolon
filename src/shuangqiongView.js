import {names,search,options} from './instrument.js'
import {halls,activeHall} from './shuangqiong.js'

const clues=['',
 '小石枕挪一格，外梁多伸一截。',
 '側牆放平時，牆背通到鉸鏈。',
 '屏後的刻痕，和拱頂的數目相同。',
 '繩子拉緊，井底的滑輪才搆得到。',
 '水只夠托一盞。留意小盞的回水口。',
 '偏軸移一格，長臂也跟著轉一格。',
 '兩翼反向。扣住一葉，再轉另一翼。']
export function reading(s){
 if(s.mark)return '印已合。沿金線回到原座。'
 const a=s.lever,c=s.catch
 return ['', '石枕在第 '+(a+1)+' 格　'+(a===2?'長梁到岸':'長梁懸空'),
  '牆面'+['朝上','放平','朝下'][a],
  c?'背面三痕　拱門 '+(a+1)+' 道':'屏後的銅片尚未翻開',
  c===2?'吊臺已升起':c?'滑輪掛在索上':a?'繩索繃緊':'繩頭垂在井底',
  ['兩盞皆空','水在小盞','水在大盞'][a]+(c?'　回水已截':'　回水口敞開'),
  (c?'偏軸靠內':'偏軸靠外')+'　長臂第 '+(a+1)+' 格',
  ['兩葉閉合','上葉開','下葉開'][a]+'　'+['尚未扣住','已扣上葉','已扣下葉','兩葉已扣'][c]][s.hall]
}
export const hallTitle=s=>halls[s.hall]+'　'+(s.small?'模型內':'原屋')
export function feedback(s,n){
 if(!activeHall(n))return n.hall?'側廊已合。東窗仍通往東壁。':'側廊收回。再展開時從枕梁開始。'
 return s.hall!==n.hall?clues[n.hall]:reading(n)
}
export function hintHall(s,at){
 const [id,index]=search(s,at,u=>u.hall===s.hall+1).list[0]
 const action=options(s,id)[index]
 return {id,index,lines:[clues[s.hall],reading(s),
  at===id?'機關就在腳下。':'沿金線走到'+names[id]+'。','按「'+action.label+'」。']}
}
export function hallCue(g,leg,near){
 if(leg&&(leg.next||!near))return {kind:'walk',target:leg.target,label:'沿金線走到'+names[leg.target]}
 return {kind:'use',label:g.s.mark?'沿原座的圓環收合機關':clues[g.s.hall]}
}
