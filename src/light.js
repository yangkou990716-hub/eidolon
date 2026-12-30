// Exposure and aerial perspective, blended in time at the connecting sockets.
// Both paths use the same regional settings. The software path has a depth buffer
// after geometry and uses a short screen-space contact filter.
const keys=[
 [1.13,1.01,.91, 1,.79,.56,.022,.09],
 [1.13,.98,.865, .079,.124,.143,.031,.16],
 [.978,1.09,.942, .49,.85,.74,.032,.11],
 [1.09,.899,1.135, .19,.106,.34,.044,.21],
 [1.24,.863,.835, .46,.191,.31,.035,.17],
 [1.11,1.04,.982, .989,.786,.638,.012,.138]
]
keys[6]=keys[4].slice()
keys[6][6]=.016
const northShoulder=keys[6].slice()
northShoulder[6]=.008
export function exposure(cam,zone,dt,at){
 const b=zone===6&&at==='wedgeNorth'?northShoulder:keys[zone]
 let a=cam.userData.light??=b.slice(),blend=1-Math.exp(-dt*1.43)
 for(let j=0;j<a.length;j++)a[j]+=(b[j]-a[j])*blend
}
const table=new Float32Array(4096),ramp=new Float32Array(6144)
export function darkroom(rgba,z,W,H,cam){
 let [r,g,b,R,G,B,k,s]=cam.userData.light
 if(cam.userData.corridor?.span>29)k*=.37
 let vw=cam.view,ox=vw?.enabled?vw.offsetX:0,oy=vw?.enabled?vw.offsetY:0,FW=vw?.enabled?vw.fullWidth:W,FH=vw?.enabled?vw.fullHeight:H
 for(let i=0;i<1024;i++){
  let dist=i?2048/i:500,fade=Math.exp(-k*Math.max(dist-10,0)),t=4*i
  table[t]=fade;table[t+1]=R*(1-fade)*255;table[t+2]=G*(1-fade)*255;table[t+3]=B*(1-fade)*255
 }
 let stride=Math.max(1,Math.round(FH/250))
 for(let j=0;j<3072;j++){
  let v=j/1536-.3
  
  ramp[j*2]=s*(.25+.75*Math.exp(-90*(v-.67)**2))*(.81+.19*Math.cos(v*59))
  ramp[j*2+1]=1-.245*(v-.5)**2
 }
 for(let y=0;y<H;y++){
  let Y=(oy+y)/FH,dy=stride*W,ac=y>stride&&y<H-stride,fade=1-.23*(Y-.48)**2
  for(let i=y*W,stop=i+W,x=0;i<stop;i++,x++){
   let q=z[i],d=Math.min(1023,(q*2048)|0)*4,j=i*4
   let a=ramp[2*((((x+ox)/FW+.3-.18*Y)*1536)|0)]
   let ao=1
   if(ac&&x>stride&&x<W-stride&&q>.03){
    let dz=q*q*.07,u=q+dz,v=q+dz*18
    ao-=.053*((z[i+stride]>u&&z[i+stride]<v)+(z[i-stride]>u&&z[i-stride]<v)+(z[i-dy]>u&&z[i-dy]<v)+(z[i+dy]>u&&z[i+dy]<v))
   }
   let h=table[d],l=(1-h*.89)*a*244,f=fade*ramp[2*((((x+ox)/FW+.3)*1536)|0)+1]
   let rr=rgba[j],gg=rgba[j+1],bb=rgba[j+2],bright=rr>164&&rr>gg*1.53
   if(bright&&q>.025)h=Math.max(h,.85)
   let m=ao*h*1.07
   rgba[j]=((rr-8)*m*r+table[d+1]+l+(bright?16:0))*f
   rgba[j+1]=((gg-6)*m*g+table[d+2]+l*.67)*f
   rgba[j+2]=((bb-4)*m*b+table[d+3]+l*.34)*f
  }
 }
}
