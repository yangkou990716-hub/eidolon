// 只提供繪圖與輸入所需的介面。場景、鏡頭、碰撞、光柵化與導覽皆由遊戲程式執行。
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const req=createRequire(import.meta.url)
export const lib=req('@napi-rs/canvas'), sharp=req('sharp')
const {createCanvas,Image,ImageData}=lib
const save=new Map(),events={},imgs=[]
export const nodes={}
class Node{
 constructor(tag,id=''){this.tagName=tag.toUpperCase();this.id=id;this.style={};this.children=[];this.dataset={};this.text='';this.classList={add:()=>{},remove:()=>{},toggle:()=>{}};this.hidden=false}
 get firstChild(){return this.children[0]}
 append(...a){for(let c of a){this.children.push(c);c.parentNode=this}}
 appendChild(c){this.append(c);return c}
 set textContent(t){this.text=t;this.children=[]}
 get textContent(){return this.text+this.children.map(v=>v.textContent??'').join('')}
 set innerHTML(t){this.html=t;this.children=[]}
 get innerHTML(){return this.html||''}
 replaceChildren(...a){this.text='';this.children=a}
 setAttribute(n,v){this[n]=v}
 addEventListener(n,f){this['on'+n]=f}
 removeEventListener(){}
 click(){this.onclick?.({target:this,preventDefault(){}})}
 focus(){} blur(){} select(){}
 setPointerCapture(id){this.ptr=id} hasPointerCapture(id){return id===this.ptr}
 getBoundingClientRect(){return {x:10,y:innerHeight-108,width:88,height:88}}
}
export function $(id){return nodes[id]??=new Node('div',id)}
export function menuButton(label){
 const find=node=>node.tagName==='BUTTON'&&node.textContent===label?node:node.children.map(find).find(Boolean)
 const button=find($('menu'))
 if(!button)throw Error('找不到選單按鈕 '+label)
 return button
}
export function install(W=390,H=844,hash=''){
 const view=nodes.view=createCanvas(W,H),ctx=view.getContext.bind(view)
 const native=ctx('2d'); view.getContext=k=>k==='webgl2'?null:{getImageData:(...a)=>native.getImageData(...a),putImageData:(im,x,y)=>native.putImageData(new ImageData(im.data.slice(),im.width,im.height),x,y)};view.classList={toggle:()=>{}};view.style={};view.setPointerCapture=()=>{}
 $('stick').append(new Node('i'))
 Object.assign(globalThis,{innerWidth:W,innerHeight:H,devicePixelRatio:1,ImageData:class{constructor(data,width,height){Object.assign(this,{data,width,height})}},
  matchMedia:q=>({matches:q.includes('coarse')&&innerWidth<900}),location:{hash,reload(){}},localStorage:{getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v),removeItem:k=>save.delete(k)},
  requestAnimationFrame:fn=>{events.frame=fn},cancelAnimationFrame:()=>{},addEventListener:(n,f)=>{events[n]=f},getComputedStyle:()=>({}),
  document:{getElementById:$,activeElement:null,body:$('body'),documentElement:$('html'),hidden:false,createTextNode:t=>({textContent:t}),addEventListener:(n,f)=>{events[n]=f},
   createElement:k=>k==='canvas'?createCanvas(64,64):new Node(k),createElementNS:(ns,n)=>{
    if(n!=='img')return new Node(n)
    let im=new Image(),cb={}
    im.addEventListener=(k,f)=>cb[k]=f;im.removeEventListener=()=>{}
    imgs.push(new Promise((ok,err)=>{im.onload=()=>{cb.load?.call(im);ok()};im.onerror=err}))
    return im
   }}})
 globalThis.window=globalThis
}
export async function load(file){return import(pathToFileURL(resolve(process.env.SRC||'src',file)))}
export async function ready(){await Promise.all(imgs)}
export function emit(n,code,more={}){events[n]?.({code,preventDefault(){},target:$('body'),...more})}
export function tick(t){events.frame(t)}
export function resize(W,H){Object.assign(globalThis,{innerWidth:W,innerHeight:H});emit('resize')}
export async function compose(svg=$('glass').innerHTML,w=innerWidth,h=innerHeight,filter=false){
 let pic=sharp($('view').toBuffer('image/png')).resize(w,h,{fit:'fill'})
 if(filter)pic=pic.modulate({brightness:.67,saturation:.47})
 let base=await pic.png().toBuffer()
 return svg?sharp(base).composite([{input:Buffer.from(svg)}]):sharp(base)
}

// Scripted traversal is confined to the offline test harness.
export function follow(g,id,plan){
 const target=plan(g,id)
 if(!target.ok)throw Error('Unreachable '+id)
 g.route=target.route
 g.offer=false;g.pending=null
 if(!g.manual)g.faceTo(g.route.find(i=>i!==g.at)||id)
}
