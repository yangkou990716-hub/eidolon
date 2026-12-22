// 量的是連續可操作的畫面回呼，不把查地圖、暫停或切頁列入畫質取樣。
export function framePulse(windowMs=1900){
 let last=null,start=null,frames=0
 function reset(){last=start=null;frames=0}
 function take(now){
  if(!Number.isFinite(now))return null
  if(last===null||now<last||now-last>=1800){last=start=now;frames=0;return null}
  if(now===last)return null
  const elapsed=now-last
  last=now
  frames++
  let fps=null
  if(now-start>=windowMs){fps=frames*1000/(now-start);frames=0;start=now}
  return {elapsed,fps}
 }
 return {take,reset}
}

// Asking for WebGL can succeed before construction or driver initialization
// fails. A WebGL canvas cannot then be reused as a 2D canvas.
export async function bootRenderer(canvas,WebGLRenderer,software){
 const config={antialias:true,alpha:false,powerPreference:'high-performance'}
 let context
 try{
  context=canvas.getContext('webgl2',config)
  if(context)return new WebGLRenderer({...config,canvas,context})
 }catch(error){
  console.warn('WebGL 初始化未完成，改用內建軟體繪圖。',error)
 }
 if(context){
  const replacement=canvas.cloneNode(false)
  canvas.replaceWith(replacement)
  canvas=replacement
 }
 return software(canvas)
}

// A single bad frame should not strand a traveller. Stop retrying a
// persistent fault before it can churn the renderer or the save stack.
export function runFrames(draw,{onLoss=()=>{},onRestore=()=>{}}={}){
 let failures=0,lost=false,previous=null
 const canvas=document.getElementById('view')
 canvas?.addEventListener?.('webglcontextlost',event=>{
  event.preventDefault()
  if(lost)return
  lost=true
  onLoss()
  const button=document.getElementById('msg')
  previous={hidden:button.hidden,label:button.textContent}
  button.textContent='顯示暫時中斷，正在等候恢復。也可點此從上次成功儲存處重新載入。'
  button.hidden=false
 })
 canvas?.addEventListener?.('webglcontextrestored',()=>{
  if(!lost)return
  lost=false
  failures=0
  const button=document.getElementById('msg')
  if(previous){button.hidden=previous.hidden;button.textContent=previous.label}
  previous=null
  onRestore()
 })
 function tick(now){
  if(!lost)try{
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
