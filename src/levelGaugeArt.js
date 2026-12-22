/* Three cast-and-enamel sight gauges. All nonmoving features merge into the
   station's previous static batch. Existing liquid node owns the packed float
   instead of regenerating geometry on each pour. Units: metres. */
import {shadeGauge} from './foundryProbe.js'
export const gaugeParts=['cast-foot','anchor-boss','drain-gallery','bottom-seat','packing-cup','slotted-body','side-pilasters','ceramic-back','reading-channel','opposed-face-ribs','scale-bed','graduated-notches','full-half-witness','mounted-screw','corner-legend','glass-edge','basket-latch','inspection-hatch','bleed-elbow','stopcock','collar-crown','vent-throat','rain-hood','hood-pin','moving-water','float-collar','pointer-tip','float-seam'];
const P={black:0x101b28,gun:0x253646,teal:0x296165,tan:0xb7a58a,iv:0xe0d6b8,brass:0xd49742,pb:0xa67846,rose:0xb17756,cer:0xdddac3,light:0xcad1bc,blue:0x60e7ed,glass:0x84c8c2,agate:0x58655c,grease:0x51473b};
const tau=Math.PI*2;export function gaugeBody(b,cap,live=true,report=null,baked=true){
 const first=b.p.length/3;
 const part=(n,fn)=>{let i=b.i.length;fn();if(report)report.push({id:n,range:[i,b.i.length]})};
 const cyl=(c,x,y,z,r,h,n,t=r)=>b.cyl(c,x,y,z,r,h,n,t),box=(c,x,y,z,w,h,d,rot=0)=>b.box(c,x,y,z,w,h,d,rot);
 part('cast-foot',()=>cyl(P.gun,0,.12,0,.296,.23,12,.268));
 part('anchor-boss',()=>{for(let s of [-1,1]){cyl(P.teal,s*.226,.133,.14,.091,.111,9);cyl(P.pb,s*.226,.219,.14,.06,.061,6);}});
 part('drain-gallery',()=>{box(P.pb,-.16,.239,-.102,.26,.12,.14);box(P.black,-.27,.224,-.073,.055,.066,.1);});
 part('bottom-seat',()=>cyl(P.tan,0,.302,0,.259,.102,18,.224));
 part('packing-cup',()=>{cyl(P.brass,0,.375,0,.237,.082,16,.21);cyl(P.grease,0,.428,0,.208,.04,14)});
 part('slotted-body',()=>b.rim(P.teal,0,1.337,0,.25,.073,1.91,16,.78,tau-1.56));
 part('side-pilasters',()=>{for(let s of [-1,1])box(P.agate,s*.202,1.35,.079,.069,1.93,.094);});
 part('ceramic-back',()=>box(P.cer,0,1.333,-.132,.317,1.88,.069));
 part('reading-channel',()=>{box(P.black,0,1.348,-.084,.175,1.856,.035);box(P.teal,0,1.35,-.067,.094,1.81,.024);});
 part('opposed-face-ribs',()=>{for(let s of [-1,1])box(P.pb,s*.191,1.34,.179,.042,1.94,.054);});
 part('scale-bed',()=>box(P.gun,-.096,1.373,.224,.12,1.936,.040));
 part('graduated-notches',()=>{for(let i=0;i<=cap;i++){const y=.467+i*1.77/cap;box(i===cap?P.brass:P.iv,-.104,y,.252,.104,.034,.024);if(i<cap)box(P.tan,-.109,y+.5*1.77/cap,.251,.05,.022,.023)}});
 part('full-half-witness',()=>{for(let y of [.492,1.35,2.235])box(P.rose,-.154,y,.247,.043,.102,.027);});
 part('mounted-screw',()=>{for(let s of [-1,1])b.save(-.098,1.359+s*.953,.263,Math.PI/2).cyl(P.brass,0,0,0,.042,.024,8).box(P.grease,0,.015,0,.043,.01,.011).restore();});
 part('corner-legend',()=>{box(P.rose,.157,.65,.203,.076,.203,.05);for(let k=0;k<({8:3,5:2,3:1}[cap]);k++)box(P.iv,.157,.602+k*.041,.236,.048,.017,.017);});
 part('glass-edge',()=>{if(live)for(let s of [-1,1])box(P.glass,s*.104,1.343,.115,.021,1.80,.055);else b.rim(P.pb,0,1.343,0,.173,.021,1.80,8,.68,tau-1.36);});
 part('basket-latch',()=>{box(P.pb,.249,1.316,.029,.083,.27,.097);box(P.black,.269,1.391,.082,.031,.09,.038);});
 part('inspection-hatch',()=>{b.save(.247,.812,-.019,0,Math.PI/2).box(P.rose,0,0,0,.19,.27,.044).box(P.black,0,.002,.031,.096,.169,.018).restore()});
 part('bleed-elbow',()=>{box(P.pb,.138,2.28,-.064,.21,.068,.077);cyl(P.pb,.234,2.33,-.064,.043,.114,8);});
 part('stopcock',()=>{box(P.teal,.234,2.39,-.064,.15,.037,.063);cyl(P.brass,.234,2.4,-.064,.031,.053,8);});
 part('collar-crown',()=>{cyl(P.gun,0,2.318,0,.257,.13,18);b.rim(P.brass,0,2.388,0,.283,.063,.057,18);});
 part('vent-throat',()=>{cyl(P.teal,0,2.46,0,.148,.143,14);for(let s of [-1,1])box(P.black,s*.11,2.47,.087,.093,.063,.046);});
 part('rain-hood',()=>{cyl(P.pb,0,2.545,0,.293,.083,16,.17);cyl(P.iv,0,2.604,0,.174,.035,16,.138)});
 part('hood-pin',()=>{cyl(P.rose,0,2.661,0,.055,.09,8,.031);});
 if(baked)shadeGauge(b,first);
}
export function gaugeWater(b,report=null){let i=b.i.length;b.cyl(P.blue,0,.50,0,.115,1,16);if(report)report.push({id:'moving-water',range:[i,b.i.length]})}
export function gaugeFloat(b,report=null){
 const part=(id,draw)=>{let i=b.i.length;draw();if(report)report.push({id,range:[i,b.i.length]})};
 part('float-collar',()=>b.cyl(P.pb,0,0,0,.128,.116,14,.117).cyl(P.iv,0,.058,0,.127,.039,14,.106));
 part('pointer-tip',()=>b.box(P.brass,-.061,.047,.17,.198,.039,.109).box(P.rose,-.119,.043,.231,.065,.024,.065,Math.PI/4));
 part('float-seam',()=>b.rim(P.grease,0,-.021,0,.131,.016,.026,14));
}
