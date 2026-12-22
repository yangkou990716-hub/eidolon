import {lanes as coupledLanes} from './wedge-optical-coupler.js'
import {lane} from './wedge-crossed-leaves.js'
import {viewPose} from './wedge-vantage.js'
import {fit,belt} from './wedge-relay-physics.js'

// Local detents, forces in kN and distances in metres.
export const wedgeFields={wedgeVane:0,wedgeReins:0,wedgeStage:0,wedgeSocket:0,wedgeBrace:0,wedgeWedge:0,wedgeKeel:0,wedgeLoop:0,wedgeYoke:0,wedgeStepBrace:0,wedgeKeyQuarter:1,wedgeKeyDone:0,wedgeReeve:0,wedgeTakeup:0,wedgeRelayLatch:0,wedgeRelayAnchored:0,wedgeRelayService:0,wedgeView:1,wedgeCrossLeaf:0,wedgeRayHeight:0,wedgeRayTilt:0,wedgeRayCoupled:0}
export const wedgeLimits={wedgeVane:23,wedgeReins:4,wedgeStage:10,wedgeSocket:4,wedgeBrace:2,wedgeWedge:2,wedgeKeel:2,wedgeLoop:3,wedgeYoke:1,wedgeStepBrace:1,wedgeKeyQuarter:3,wedgeKeyDone:1,wedgeReeve:1,wedgeTakeup:2,wedgeRelayLatch:2,wedgeRelayAnchored:1,wedgeRelayService:1,wedgeView:2,wedgeCrossLeaf:23,wedgeRayHeight:1,wedgeRayTilt:2,wedgeRayCoupled:1}
export const wedgeNames={
 wedgeSill:'楔岩地門',wedgeLoad:'承重庭',wedgeJaw:'落架低嘴',wedgeLower:'底榫落腳',
 wedgeWall:'張索外壁',wedgeAnchor:'雙支高錨',wedgeUpper:'上楔落腳',wedgeCurl:'回索鉸座',wedgePocket:'穿榫架肩',wedgeSight:'繞肋觀臺',wedgeNorth:'北肩折廊',wedgeSaddle:'剪過石肋'
}
export const isWedge=id=>Object.hasOwn(wedgeNames,id)
export const wedgeRadii={wedgeLoad:6.8,wedgeAnchor:5.0,wedgeLower:4.4,wedgeUpper:4.1,wedgeCurl:3.6,wedgePocket:3.81,wedgeSight:1.89,wedgeNorth:2.96,wedgeSaddle:2.51}
export function wedgeYokePose(s){
 const f=Math.max(0,Math.min(1,s.wedgeYoke||0)),m=Math.max(0,1-Math.abs((s.wedgeLoop||0)-2))
 const r=17+7*m,a=f*Math.PI/2
 return [128+r*Math.cos(a),22+r*Math.sin(a),-137,f]
}
// The return dock is inverted. Keep the quarry's original local frame for
// the scenery, rotating every socket and its gravity together about Z.
export const quarryOrigin=[66,22,89]
export function wedgePoses(s,place){
 const [X,Y,Z]=quarryOrigin
 const put=(id,x,y,z,r=0)=>place(id,X-x,Y-y,Z+z,2+r)
 put('wedgeSill',162,22,-119)
 put('wedgeLoad',181,22,-114)
 put('wedgeJaw',197,22,-132)
 put('wedgeLower',217,22,-146)
 put('wedgeWall',128,54,-124,1)
 put('wedgeAnchor',128,72,-139,1)
 put('wedgeUpper',128,72,-159,1)
 put('wedgeCurl',...wedgeYokePose(s))
 put('wedgePocket',207,28,-116)
 put('wedgeNorth',178,26,-104)
 put('wedgeSaddle',184,22,-125)
 put('wedgeSight',...viewPose(s.wedgeView??1))
}
// This is the solid crown of the entering fork, not avatar head-height.
export const wedgeKeelFork={crown:2.58,parkZ:-.81,dockZ:-1.60,side:.89,span:.26,lipZ:-1.63,lipDepth:.51,nose:.145}
const clamp01=x=>Math.min(1,Math.max(0,x))
export function wedgeForkOffer(kind,age){
 const K=wedgeKeelFork,aperture=K.lipZ+K.lipDepth*.5+K.nose+.003
 const progress=clamp01((age-.13)/.108)*(1-clamp01((age-.98)/.38))
 return kind==='clearance'?(aperture-K.parkZ)*progress:kind==='loads'?-.115*progress:0
}
const middleFrame={origin:[181,22,-119],left:-5.4,right:5.4}
const load={deck:5.1,carriage:3.7,counterweight:1.58}
export function bearingForces(s){
 const slot=Math.min(4,Math.max(0,s.wedgeSocket||0)),beam=middleFrame,cargo=-3.6+1.8*slot
 const {left,right}=beam,width=right-left
 // The wall side of the short arm tensions the upper shoe.
 const preload=s.wedgeYoke===1?.94-.18*Math.abs((s.wedgeReins||0)-1):.71
 const weight=load.deck+load.carriage+load.counterweight
 const brace=Math.min(2,Math.max(0,s.wedgeBrace||0))
 const lowBrace=Math.max(0,1-Math.abs(brace-1)),highBrace=Math.max(0,brace-1)
 const counter=2.95*lowBrace+2.60*highBrace
 const torque=load.carriage*cargo+load.counterweight*counter
 const rightLoad=((0-left)*weight+torque)/width,leftLoad=weight-rightLoad
 // A wound spring moves only the lip; it neither reallocates the lever
 // reactions nor changes the wall shoe. Run this alongside the same loads.
 const springTravel=(s.wedgeStepBrace||0)*.094
 const clearance=2.81-.15*Math.abs(leftLoad-rightLoad)-.16*lowBrace+springTravel,clearanceMin=wedgeKeelFork.crown
 const wedgeAngle=12+15*Math.min(2,Math.max(0,s.wedgeWedge||0)),a=wedgeAngle*Math.PI/180
 const wallGap=2.46+.97*Math.sin(a)-.07*Math.max(0,leftLoad-5.19),wallGapMin=2.76
 const wallGrip=rightLoad*(.55+.25*preload)*Math.cos(a),wallGripMin=3.12
 const preloadOK=preload>=.80,loads=leftLoad>=4.4&&leftLoad<=5.55&&rightLoad<=5.65
 const lowIssue=!loads?'loads':clearance<clearanceMin?'clearance':null
 const highIssue=!preloadOK?'preload':brace!==2?'wedge':wallGap<wallGapMin?'gap':wallGrip<wallGripMin?'grip':null
 return {left:leftLoad,right:rightLoad,total:weight,torque,clearance,cargo,counter,springTravel,
  wallGap,wallGrip,wedgeAngle,clearanceMin,wallGapMin,wallGripMin,preloadOK,lowIssue,highIssue,
  flat:!lowIssue,wall:!highIssue}
}
const relayKeys=Array.from({length:4},(_,q)=>fit('floor',q))
const cords=['apron','wall'].map(path=>[.80,.90,.999].map(spool=>belt(path,spool)))
export function wedgeRelayCheck(s){
 const key=relayKeys[s.wedgeKeyQuarter??1],cord=cords[s.wedgeReeve||0]?.[s.wedgeTakeup||0]
 const entered=!!s.wedgeKeyDone&&key?.fits
 const path=entered&&cord?.aligned&&s.wedgeRelayLatch===(s.wedgeReeve?2:1)?s.wedgeRelayLatch:0
 return {key,cord,entered,path,tension:path===1&&s.wedgeRelayAnchored===1&&!s.wedgeRelayService}
}
export function optical(s){
 const selected=lane(s.wedgeCrossLeaf??0,{shoulderReady:!!s.wedgeKeyDone})
 return {leaf:selected==='低楔觀路'?'low':selected==='肩側導棧'?'high':null,
  keyDone:!!s.wedgeKeyDone,height:s.wedgeRayHeight??0,tilt:s.wedgeRayTilt??0,couple:!!s.wedgeRayCoupled}
}
export const wedgeCrossedSupport=s=>coupledLanes(optical(s))
export const wedgeFootZones=[{x:-2.83,z:-2.24,braced:1},{x:2.83,z:-2.24,braced:0}]
