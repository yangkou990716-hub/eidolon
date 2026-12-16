// The same continuous pose is used by the visible solids, collisions, rider and planner.
export const unit=7.4,floor=3.55,turn=(q,n)=>(q%n+n)%n;
export function pose(n,p=0){
 let {x,z,y=0,kind:k}=n,a=0;
 if(k==='slide')x+=p;
 if(k==='wheel'){x+=Math.sin(p*Math.PI/2);y-=2*Math.cos(p*Math.PI/2)}
 if(k==='lift'||k==='screw')y+=p;
 if(k==='orbit'){a=p*Math.PI*2/n.div;x+=n.r*Math.sin(a);z+=n.r*Math.cos(a)}
 if(k==='leaf')a=-p*Math.PI/2;
 if(k==='screw')a=p*Math.PI*2/3;
 return {x:x*unit,z:z*unit,y:y*floor,a}
}
export function change(l,s,i,dir){
 if(!l.nodes[i]?.drive)return;
 const next=s.slice();
 for(let [target,step] of l.nodes[i].drive){
 let m=l.nodes[target];next[target]+=dir*step;
 if(m.cycle)next[target]=turn(next[target],m.cycle);
 else if(next[target]<m.lo||next[target]>m.hi)return
 }
 return next
}
function port(n,p,dx,dz){
 return !n.ports||n.ports.includes(turn(Math.round(Math.atan2(dx,-dz)*2/Math.PI)-p,4))
}
export function connections(l,s){
 let p=l.nodes.map((n,i)=>pose(n,s[i])),edges=[];
 for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
 let a=p[i],b=p[j],dx=b.x-a.x,dz=b.z-a.z;
 if(Math.abs(a.y-b.y)>.01||Math.abs(Math.hypot(dx,dz)-unit)>.02)continue;
 if(port(l.nodes[i],s[i],dx,dz)&&port(l.nodes[j],s[j],-dx,-dz))edges.push([i,j])
 }
 return edges
}
export function walkable(e,i){
 let seen=new Set([i]);for(let u of seen)for(let [a,b] of e){if(u===a)seen.add(b);if(u===b)seen.add(a)}
 return seen
}
export function open(l,edges,at){
 let reach=walkable(edges,at);return reach.has(l.goal)&&(!l.water||reach.has(0))
}
export function solve(l,phases,at,target=l.goal,all=false){
 let nodes=[{s:phases,at,path:[]}],seen=new Set(),answer=null,max=0;
 for(let h=0;h<nodes.length;h++){
 let {s,at:a,path}=nodes[h],e=connections(l,s),reach=walkable(e,a),key=s.join(',')+'/'+Math.min(...reach);
 if(seen.has(key))continue;
 seen.add(key);max=Math.max(max,path.length);
 if(reach.has(target)&&(target!==l.goal||!l.water||reach.has(0))){
 if(!answer)answer=path;if(!all)break
 }
 for(let i of reach)for(let d of [-1,1]){
 let next=change(l,s,i,d);
 if(next)nodes.push({s:next,at:i,path:[...path,[i,d]]})
 }
 }
 return all?{answer,count:seen.size,max}:answer
}
export function build(region,name,legend,clue,items,links,opts={}){
 let nodes=items.map(([kind,x,z,y=0,init=0,lo=0,hi=0,extra={}],i)=>({kind,x,z,y,init,lo,hi,drive:hi>lo?[[i,1],...(links[i]||[])]:null,...extra}));
 return {region,name,legend,clue,nodes,goal:nodes.findIndex(n=>n.kind==='goal'),secret:nodes.findIndex(n=>n.kind==='echo'),initial:nodes.map(n=>n.init),...opts}
}
