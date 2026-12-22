// The two hinge stations have fixed guide columns and counterweights. Shorten
// the real look-at segment in front of them; never hide geometry or rotate yaw.
export function keepGuideView(){
 let trim=0;
 // Broad proximity may anticipate a thumb moving toward this tall, narrow post;
 // the physical stop itself still follows its true radius and height.
 const clear=.25,soft=4.3,horizons=[.08,.16,.25,.36,.50,.68,.86];
 function cylinder(s,dx,dy,dz,length,x,z,lo,hi,r,out){
  let t0=0,t1=1;if(Math.abs(dy)<1e-8){if(s.y<lo||s.y>hi)return}else{let a=(lo-s.y)/dy,b=(hi-s.y)/dy;t0=Math.max(0,Math.min(a,b));t1=Math.min(1,Math.max(a,b));if(t1<=t0)return}
  const rx=s.x-x,rz=s.z-z,dd=dx*dx+dz*dz;
  const a=dd>1e-9?-(rx*dx+rz*dz)/dd:0,nearest=Math.max(t0,Math.min(t1,a)),rad=Math.hypot(rx+nearest*dx,rz+nearest*dz);
  if(rad>=r+clear+soft)return;
  function entry(radius){if(dd<1e-9)return t0;const px=rx+a*dx,pz=rz+a*dz,span=Math.sqrt(Math.max(0,radius*radius-px*px-pz*pz)/dd);return Math.max(t0,a-span)}
  const w=Math.max(0,Math.min(1,(r+clear+soft-rad)/soft)), eased=w*w*(3-2*w);
  const hard=rad<r+clear?length*(1-entry(r+clear)):0,preferred=length*(1-entry(r+clear+.85))*eased;
  out.hard=Math.max(out.hard,hard);out.soft=Math.max(out.soft,preferred,hard)
 }
 const cap={hard:0,soft:0},future={hard:0,soft:0},ps={x:0,y:0,z:0},pe={x:0,y:0,z:0};
 let lastAim=null,lastView=null,swipeRate=0;
 function sample(s,eye,hinges,out){
  const dx=eye.x-s.x,dy=eye.y-s.y,dz=eye.z-s.z,L=Math.hypot(dx,dy,dz);out.hard=out.soft=0;
  for(const h of hinges){
   if(Math.max(s.z,eye.z)<h.z-(2.22+soft)||Math.min(s.z,eye.z)>h.z+(2.22+soft))continue;
   for(const w of h.weights){const x=w.position.x,z=h.z;if(Math.max(s.x,eye.x)<x-(2.22+soft)||Math.min(s.x,eye.x)>x+(2.22+soft))continue;
    cylinder(s,dx,dy,dz,L,x,z,-9.3-clear,9.3+clear,1.15,out);
    cylinder(s,dx,dy,dz,L,x,z,8.46-clear,11.32+clear,1.58,out);
    cylinder(s,dx,dy,dz,L,x,z,11.32,13.76+clear,.54,out);
    cylinder(s,dx,dy,dz,L,x,w.position.z,w.position.y-3.08-clear,w.position.y+3.08+clear,1.92,out)
   }
  }
 }
 const diff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function ahead(point,foot,ux,uy,c,t,out){let x=point.x-foot.x,y=point.y-foot.y,z=point.z-foot.z,k=(ux*x+uy*y)*(1-c);out.x=foot.x+x*c+uy*z*t+ux*k;out.y=foot.y+y*c-ux*z*t+uy*k;out.z=foot.z+z*c+(ux*y-uy*x)*t}
 return function fit(s,eye,hinges,dt,roll=0,foot=null,view=0,aim=view,manual=true){
  const dx=eye.x-s.x,dy=eye.y-s.y,dz=eye.z-s.z,L=Math.hypot(dx,dy,dz);if(L<1e-5)return;
  sample(s,eye,hinges,cap);let inwardSpeed=7;
  if(foot&&manual&&lastAim!==null&&dt>0){
   const requested=diff(lastAim,aim)/dt,actual=diff(lastView,view)/dt;
   swipeRate+=(requested-swipeRate)*(1-Math.exp(-dt*42));
   const rate=Math.min(8,Math.max(-8,Math.abs(swipeRate)>Math.abs(actual)&&swipeRate*actual>=0?swipeRate:actual));
   inwardSpeed=Math.min(14.4,Math.max(7.5,4.6+5.3*Math.abs(rate)));
   if(Math.abs(rate)>.07){const ux=-Math.sin(roll),uy=Math.cos(roll);
    for(const sec of horizons){
     const r=Math.min(1.9,Math.max(-1.9,rate*sec)),cs=Math.cos(r),sn=Math.sin(r);ahead(s,foot,ux,uy,cs,sn,ps);ahead(eye,foot,ux,uy,cs,sn,pe);sample(ps,pe,hinges,future);
     // Safety budget anticipates a moving thumb; hard enforcement is based on
     // the current eye alone, avoiding sticky look-ahead after reversing.
     cap.soft=Math.max(cap.soft,future.soft-2.2*sec)
    }
   }
  }else swipeRate=0;
  lastAim=aim;lastView=view;
  // A soft radial margin takes up slack before contact. Hard cap handles a long
  // frame; release is damped and speed-limited so a clearing edge cannot pop.
  if(cap.soft>trim)trim+=Math.min(inwardSpeed*dt,(cap.soft-trim)*(1-Math.exp(-25*dt)));
  else trim-=Math.min(trim-cap.soft,Math.min((trim-cap.soft)*(1-Math.exp(-5*dt)),3.8*dt));
  trim=Math.max(cap.hard,trim);if(trim<.001){trim=0;return}
  let f=Math.max(1.3/L,1-trim/L);if(f>=1)return;eye.set(s.x+dx*f,s.y+dy*f,s.z+dz*f)
 }
}
