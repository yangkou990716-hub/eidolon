// 同一根軸的三個讀數。交接不搬人。齒、支點和臂向留在原位，除非該動作本身帶動它們。
const step=(x,n=1)=>(x+n+3)%3
export function drive(s,id,cmd){
 const {hall:h,lever:a,catch:b,mark:c,small}=s
 const act=(label,patch,blocked='')=>cmd(label,patch,'switch',blocked)
 const join=(label,patch={})=>act(label,{hall:h+1,...patch})
 const inside=station=>small&&station===id
 const outside=station=>!small&&station===id
 const home=id==='room'
 if(home){
  cmd(small?'回到房間':'進入模型',{small:1-small},'model')
 }
 if(h===1){
  if(outside('room'))act('轉梁座',{catch:step(b)})
  if(inside('leaf'))act('推石枕',{lever:step(a,b===2?-1:1)})
  if(inside('rim'))act('挪石楔',{mark:step(c)})
  if(outside('leaf'))join('放下梁頭')
 }
 if(h===2){
  if(outside('leaf'))act('扳動側牆',{lever:step(a,-1)})
  if(inside('room'))act('移開墊楔',{mark:step(c,-1)})
  if(inside('spur'))act('反轉梁座',{catch:step(b)})
  if(inside('rim'))join('扣住鉸鏈')
 }
 if(h===3){
  if(inside('rim'))act('轉動背屏',{catch:step(b)})
  if(inside('spur'))act('移動照窗',{mark:step(c)})
  if(outside('room'))act('轉動拱門',{lever:step(a)})
  if(!small&&!home){
   if(id==='leaf'&&b===0&&c===2)join('穿索過拱')
   else act('穿索過拱',{},b||c!==2?'照窗沒有透光。':'背面和正面左右相反。')
  }
 }
 if(h===4){
  if(outside('leaf'))act('捲索',{lever:step(a)})
  if(inside('spur'))act('移動滑輪',{catch:step(b)})
  if(inside('rim'))act('改掛繩頭',{mark:step(c)})
  if(outside('room')&&a){
   if(a===1&&b===2&&c===1)join('放索',{lever:0})
   else act('放索',{lever:0})
  }
 }
 if(h===5){
  if(outside('room'))act('轉動分水口',{lever:step(a)})
  if(inside('leaf'))act('調整浮閥',{catch:step(b,-1)})
  if(inside('rim'))act('轉回水閘',{mark:step(c)})
  if(outside('seal'))join('拔起浮軸')
 }
 if(h===6){
  if(outside('seal'))act('收短臂',{mark:step(c,-1),lever:step(a)})
  if(inside('leaf'))act('轉長臂',{lever:step(a)})
  if(inside('spur'))act('移動偏軸',{catch:step(b),lever:step(a,-1)})
  if(outside('rim'))act('翻轉軸臂',{mark:c===3?1:3})
  if(outside('leaf'))join('接合翼軸',{catch:0,mark:2,lever:0})
 }
 if(h===7){
  if(!small&&!home){
   const wing=id==='spur'?1:2
   act(wing===1?'轉左翼':'轉右翼',{lever:a===wing?0:wing})
  }
  if(inside('room'))act('轉止齒',{mark:step(c)})
  if(small&&!home){
   const bit=id==='spur'?1:2
   if(!(b&bit))act(bit===1?'扣上葉':'扣下葉',{catch:b|bit},c===bit?'':'止齒的刻度和葉片不同。')
  }
  if(outside('room')&&b===3)join('收攏雙穹',{lever:0,catch:0,mark:0})
 }
 if(outside('room')&&!(h===7&&b===3))act('收回並重置',{hall:0,lever:0,catch:0,mark:0})
}
