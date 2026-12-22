import * as T from './three.module.min.js';
import {darkroom} from './light.js'
export async function engine(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 const {instance:{exports:gpu}}=await WebAssembly.instantiate(await (await fetch('data:application/wasm;base64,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')).arrayBuffer(),{env:{abort(){throw Error('Raster error')}}});
 if(!['#I','#II'].includes(globalThis.location?.hash))try{gpu.memory.grow(704)}catch{}
 const bytes=gpu.memory.buffer,values=new Float32Array(bytes,65536,64),info={render:{calls:0,triangles:0}};
 let next=gpu.base.value,ratio=1,frame,W,H;
 let under,underZ;let seen=new WeakMap();const versions=new WeakMap();const vp=new T.Matrix4(),mat=new T.Matrix4(),frustum=new T.Frustum(),cone=new T.Frustum(),pos=new T.Vector3(),spots=[];
 function upload(g){
 const {position:p,normal:n,tint:c}=g.attributes;
 if(next+p.count*40+g.index.count*4>bytes.byteLength){seen=new WeakMap();next=gpu.base.value}
 const start=next;
 let all=new Float32Array(bytes,start,p.count*10);
 for(let i=0;i<p.count;i++){
 let j=i*10,k=i*3,l=i*4
 all[j]=p.array[k];all[j+1]=p.array[k+1];all[j+2]=p.array[k+2]
 all[j+3]=n.array[k];all[j+4]=n.array[k+1];all[j+5]=n.array[k+2]
 all[j+6]=c.array[l];all[j+7]=c.array[l+1];all[j+8]=c.array[l+2];all[j+9]=c.array[l+3]
 }
 next+=all.byteLength;new Uint32Array(bytes,next,g.index.count).set(g.index.array);next+=g.index.count*4;
 seen.set(g,start);if(g.userData.livePosition)versions.set(g,p.version);return start
 }
 const locationOf=g=>{
  const start=seen.get(g)
  if(start===undefined)return upload(g)
  if(g.userData.livePosition){
   const p=g.attributes.position
   if(versions.get(g)!==p.version){
    const to=new Float32Array(bytes,start,p.count*10),from=p.array
    for(let i=0,k=0,j=0;i<p.count;i++,k+=3,j+=10){
     to[j]=from[k];to[j+1]=from[k+1];to[j+2]=from[k+2]
    }
    versions.set(g,p.version)
   }
  }
  return start
 }
 const textures=new Set();
 function image(tex,start){
 if(textures.has(tex)||!tex.image?.width)return;
 const {width:w,height:h}=tex.image;
 let tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
 let c=tmp.getContext('2d');c.drawImage(tex.image,0,0);
 new Uint8Array(bytes,start,w*h*4).set(c.getImageData(0,0,w,h).data);textures.add(tex)
 }
 return {soft:true,info,clearMeshes(){seen=new WeakMap();next=gpu.base.value},setPixelRatio(r){ratio=r},setSize(w,h){
 let scale=Math.min(ratio,Math.sqrt(1330000/(w*h)));
 canvas.width=W=Math.floor(w*scale);canvas.height=H=Math.floor(h*scale);
 frame=new ImageData(new Uint8ClampedArray(bytes,131072,W*H*4),W,H)
 },draw(scene,cam,sm,t,dusk,rise,foot,sky,stone,update){
 if(next>bytes.byteLength*.91){seen=new WeakMap();next=gpu.base.value}
 image(sky,0x1020000);image(stone,0x3020000);
 scene.updateMatrixWorld();cam.updateMatrixWorld();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);cone.setFromProjectionMatrix(sm);
 gpu.init(W,H,t,dusk,rise,update);
 info.render.calls=info.render.triangles=spots.length=0;
 values.set(cam.position.toArray(),48);values.set(pos.copy(foot).sub(cam.position).toArray(),52);
 let visible=[];
 scene.traverseVisible(m=>{
 if(m.isSprite){spots.push(m);return}
 if(!m.isMesh||!m.layers.mask||!m.geometry.attributes.tint)return;
 let g=m.geometry,mw=m.matrixWorld;
 if(frustum.intersectsObject(m)){
 let d=pos.copy(g.boundingSphere.center).applyMatrix4(mw).distanceTo(foot);
 m.userData.dist=d;
 if(m.userData.landmark||!(d>49&&g.boundingSphere.radius<14 || d>84&&g.boundingSphere.radius<26 || d>22&&g.boundingSphere.radius<1.6))visible.push(m)
 }
 if(update&&m.layers.mask===1&&cone.intersectsObject(m)){
 values.set(mat.multiplyMatrices(sm,mw).elements,16);
 gpu.draw(locationOf(g),g.attributes.position.count,g.index.count,1)
 }
 });
 
 function skyFill(){
 mat.makeRotationFromQuaternion(cam.quaternion)
 let proj=cam.projectionMatrix.elements
 mat.scale(pos.set(1/proj[0],1/proj[5],1))
 for(let i=0;i<3;i++)mat.elements[12+i]=mat.elements[i]*proj[8]+mat.elements[i+4]*proj[9]-mat.elements[i+8]
 values.set(mat.elements,0);gpu.backdrop()
 }
 let corridor=cam.userData.corridor,depth=new Float32Array(bytes,0x620000,W*H)
 let pixels=new Uint32Array(bytes,131072,W*H),layer=false
 visible.sort((a,b)=>(+!!a.userData.cut-+!!b.userData.cut)||a.userData.dist-b.userData.dist)
 for(let m of visible){
 if(corridor&&m.userData.cut&&!layer){
  layer=true;skyFill()
  if(under?.length!==pixels.length){under=new Uint32Array(W*H);underZ=new Float32Array(W*H)}
  under.set(pixels);underZ.set(depth)
 }
 let g=m.geometry,mw=m.matrixWorld;
 values.set(mat.multiplyMatrices(vp,mw).elements,0);
 values.set(mat.multiplyMatrices(sm,mw).elements,16);
 mat.copy(mw);mat.elements[12]-=cam.position.x;mat.elements[13]-=cam.position.y;mat.elements[14]-=cam.position.z;
 values.set(mat.elements,32);
 gpu.draw(locationOf(g),g.attributes.position.count,g.index.count,0);
 info.render.calls++;info.render.triangles+=g.index.count/3
 }
 
 let f=cam.projectionMatrix.elements[5]
 if(!layer)skyFill()
 else{
  let {focus,target,span}=corridor
  function screen(v){
   let p=v.clone().applyMatrix4(cam.matrixWorldInverse),d=-p.z;p.applyMatrix4(cam.projectionMatrix)
   return [W*.5*(1+p.x),H*.5*(1-p.y),d]
  }
  let [X,Y,D]=screen(focus),[U,V,E]=screen(target)
  if(E<1.5){U=X;V=Y;E=D}
  let dx=U-X,dy=V-Y,sq=1/Math.max(.01,dx*dx+dy*dy),rad=H*f*.5/Math.max(3,D)
  let core=Math.max(2.51*rad,Math.min(cam.view?.enabled?cam.view.fullWidth:W,cam.view?.enabled?cam.view.fullHeight:H)*.23)
  let near=1/Math.max(1.4,D*.31),far=1/Math.max(2.1,Math.max(D,E)-1.42)
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   let z=depth[i]
   if(z<=far||z<=underZ[i])continue
   let t=Math.max(0,Math.min(1,((x-X)*dx+(y-Y)*dy)*sq)),u=x-X-t*dx,v=y-Y-t*dy
   let r=core*(1-.32*t),a=(u*u+v*v)/(r*r)
   let reach=D+t*(E-D)-1/z,front=(D-1/z)/D
   let center=((x-X)*(x-X)+(y-Y)*(y-Y))/(core*core)
   // Clamp depth and radius independently. Two negative factors must
   // never cut a hole in a distant storey outside the corridor.
   let alpha=Math.min(1,Math.max(0,Math.min(1,(reach-1.37)*.92)*Math.max(0,1.87-a*.72),
    (front-.515)*3.77,Math.min(1,(D-1/z-1.03)*1.4)*Math.max(0,2.14-center*.61)))
   alpha=alpha*alpha*(3-2*alpha)
   if(alpha<=0)continue
   if(alpha>.62)depth[i]=underZ[i]
   if(alpha>=.995){pixels[i]=under[i];continue}
   let c=pixels[i],b=under[i],k=1-alpha
   pixels[i]=0xff000000|((b&255)*alpha+(c&255)*k)|(((b>>8&255)*alpha+(c>>8&255)*k)<<8)|(((b>>16&255)*alpha+(c>>16&255)*k)<<16)
  }
 }
 for(let m of spots){
 pos.setFromMatrixPosition(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
 if(pos.z>=-.11)continue;
 let q=-1/pos.z;pos.applyMatrix4(cam.projectionMatrix);
 let {color:c,opacity:a}=m.material;
 gpu.glow(W*.5*(1+pos.x),H*.5*(1-pos.y),H*.25*q*f*m.scale.x,q*1.004,c.r*a,c.g*a,c.b*a)
 }
 if(cam.userData.light)darkroom(frame.data,new Float32Array(bytes,0x620000,W*H),W,H,cam)
 ctx.putImageData(frame,0,0)
 }}
}
