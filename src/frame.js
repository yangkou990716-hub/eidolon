// A single bad frame should not strand a traveller. Stop retrying a
// persistent fault before it can churn the renderer or the save stack.
export function runFrames(draw){
 let failures=0
 function tick(now){
  try{
   draw(now)
   failures=0
  }catch(error){
   console.error('畫面更新失敗',error)
   if(++failures>=3){
    const button=document.getElementById('msg')
    button.hidden=false
    button.focus()
    return
   }
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
