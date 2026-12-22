// Shared by the three editions. Each physical contact has one owner until lift or system cancellation.
export function bindView(el,o){
 const fingers=new Map();let previousSpan=0
 const span=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 const clean=()=>{fingers.clear();previousSpan=0}
 const down=e=>{
  if(!o.enabled()||e.button>0||fingers.size>=2||fingers.has(e.pointerId))return
  o.begin?.()
  const p={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,drag:false,tap:!fingers.size}
  fingers.set(e.pointerId,p);el.setPointerCapture(e.pointerId)
  if(fingers.size===2){for(const f of fingers.values())f.tap=false;previousSpan=span()}
 }
 const move=e=>{
  const p=fingers.get(e.pointerId);if(!p||!o.enabled())return
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY
  if(fingers.size===2){const d=span();if(previousSpan>=3&&d>=3)o.pinch(previousSpan/d);previousSpan=d;return}
  if(!p.drag&&Math.hypot(p.x-p.ox,p.y-p.oy)>=7){p.drag=true;p.tap=false;o.orbit(p.x-p.ox,p.y-p.oy)}
  else if(p.drag)o.orbit(dx,dy)
 }
 const end=(e,cancel=false)=>{
  const p=fingers.get(e.pointerId);if(!p)return
  const tap=!cancel&&o.enabled()&&p.tap&&!p.drag&&Math.hypot(e.clientX-p.ox,e.clientY-p.oy)<7
  fingers.delete(e.pointerId);previousSpan=0
  // Rebase the surviving thumb instead of jumping, freezing or walking when it lifts.
  for(const q of fingers.values()){q.ox=q.x;q.oy=q.y;q.drag=false;q.tap=false}
  if(tap)o.tap(e)
 }
 el.onpointerdown=down;el.onpointermove=move;el.onpointerup=e=>end(e)
 el.onpointercancel=el.onlostpointercapture=e=>end(e,true)
 return {reset:clean,down,move,end}
}
export function bindStick(el,enabled,apply){
 let id=null
 const reset=()=>{id=null;apply(0,0);el.firstChild.style.transform=''}
 const steer=e=>{
  if(id!==e.pointerId||!enabled())return
  const b=el.getBoundingClientRect(),r=Math.max(1,Math.min(b.width,b.height)*.34)
  const dx=e.clientX-b.x-b.width*.5,dy=e.clientY-b.y-b.height*.5,d=Math.hypot(dx,dy),dead=Math.max(4,r*.12)
  const force=Math.max(0,Math.min(1,(d-dead)/(r-dead))),x=d?dx/d*force:0,y=d?dy/d*force:0
  apply(x,y);const travel=r*.86;el.firstChild.style.transform='translate('+x*travel+'px,'+y*travel+'px)'
 }
 el.onpointerdown=e=>{if(id===e.pointerId){steer(e);return}if(id!==null||e.button>0||!enabled())return;id=e.pointerId;el.setPointerCapture(id);steer(e)}
 el.onpointermove=steer
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(!e||e.pointerId===id)reset()}
 return {get active(){return id!==null},reset}
}
export function onScreenTurn(reset){
 let wide=innerWidth>innerHeight
 const check=()=>{const w=innerWidth>innerHeight;if(w!==wide){wide=w;reset()}}
 addEventListener('resize',check);addEventListener('orientationchange',reset);addEventListener('pagehide',reset)
}
// iOS may omit the native click for the second finger (e.g. left thumb still steering).
// Commit one valid touch release; ignore its compatibility click, never keyboard activation.
export function bindTouchKey(el,fire,enabled){
 let owned=null,noClickUntil=-1
 const inside=e=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
 el.onpointerdown=e=>{if(e.pointerType!=='touch'||owned!==null||!enabled())return;owned=e.pointerId;el.setPointerCapture(owned)}
 el.onpointermove=e=>{if(owned===e.pointerId&&!inside(e))el.onpointercancel(e)}
 el.onpointerup=e=>{if(owned!==e.pointerId)return;owned=null;noClickUntil=e.timeStamp+700;if(enabled()&&inside(e))fire()}
 el.onlostpointercapture=el.onpointercancel=e=>{if(owned===e.pointerId){owned=null;noClickUntil=e.timeStamp+700}}
 el.onclick=e=>{if(enabled()&&(!e?.detail||e.timeStamp>noClickUntil))fire()}
 return ()=>{if(owned!=null)noClickUntil=performance.now()+700;owned=null}
}

// In hold-to-observe, the inspecting thumb is a secondary touch. Mobile
// browsers need not synthesize a click for it. Keep primary taps, mouse and
// keyboard on the original native button path.
export function bindHeldObservationPin(el,held,pick){
 const nativeClick=el.onclick;let arm=null,ignoreUntil=-1
 const inside=(e,r)=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
 const cancel=e=>{if(arm&&e.pointerId===arm.id){arm=null;ignoreUntil=e.timeStamp+700}}
 el.onpointerdown=e=>{
  if(arm)return
  ignoreUntil=-1
  if(e.pointerType!=='touch'||e.isPrimary!==false||e.button>0||!held()||!inside(e,el.getBoundingClientRect()))return
  arm={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{if(arm&&e.pointerId===arm.id&&(!held()||Math.hypot(e.clientX-arm.x,e.clientY-arm.y)>=8||!inside(e,el.getBoundingClientRect())))cancel(e)}
 el.onpointerup=e=>{if(!arm||e.pointerId!==arm.id)return
  const ok=held()&&Math.hypot(e.clientX-arm.x,e.clientY-arm.y)<8&&inside(e,el.getBoundingClientRect())
  cancel(e);if(ok)pick()
 }
 el.onlostpointercapture=el.onpointercancel=cancel
 el.onclick=e=>{if(e?.detail>0&&e.timeStamp<=ignoreUntil){e.preventDefault?.();return}nativeClick?.call(el,e)}
}

// A native button still owns the primary click and accessible detail=0
// activation. A second touch can miss that click while another finger owns the
// stick; accept only its own acknowledged, stationary release exactly once.
export function bindSecondaryButton(el,allowed,key){
 const click=el.onclick
 let held=null,ignore=-Infinity
 const inside=e=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
 const valid=e=>inside(e)&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<8&&allowed()&&held.key===key()
 el.onpointerdown=e=>{
  if(e.pointerType!=='touch'||e.isPrimary!==false){if(!held)ignore=-Infinity;return}
  if(held||e.button>0)return
  held={id:e.pointerId,x:e.clientX,y:e.clientY,key:key(),valid:allowed()&&inside(e)}
  if(held.valid)el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{if(held?.id===e.pointerId&&!valid(e))held.valid=false}
 const finish=(e,cancelled)=>{
  if(!held||held.id!==e.pointerId)return
  const fire=!cancelled&&held.valid&&valid(e)
  held=null;ignore=e.timeStamp+700
  if(fire){e.preventDefault();click?.call(el,e)}
 }
 el.onpointerup=e=>finish(e,false)
 el.onpointercancel=el.onlostpointercapture=e=>finish(e,true)
 el.onclick=e=>{
  if(e.detail>0&&e.timeStamp<=ignore){e.preventDefault();return}
  click?.call(el,e)
 }
}
