// Show one observation at the relevant landing. Explicit routes and
// controls remain in the journal and in the optional guided mode.
export function openingCue(g,stage,mobile){
 const {s,at,prefs}=g
 if(!stage||s.court!==0||prefs.mode!==1||!prefs.guide||!prefs.track||
    g.rehearsal||g.survey||g.observe||g.preview||g.offer||g.route.length||
    !['a','o','w','c'].includes(at))return ''
 switch(stage){
  case 1:return mobile?'推左下搖桿，試著走幾步。':'按 WASD，試著走幾步。'
  case 2:return prefs.preview?'長按預演。橋會翻到哪裡？':'橋會翻到哪裡？'
  case 3:return s.roll===2?'這一面還有缺口。':'剛才的牆能走了。'
  case 4:return at==='w'?'圓臺旁還有一截金線。':g.result?.id==='c'?'已脫鉤。鏈子又鬆了。':'栓旁的銅鏈鬆著。'
  case 5:return at==='c'?'鏈子繃緊了。橋還沒動。':'銅鏈繃向哪個圓環？'
  case 6:return s.roll===2?'石頭落在圓板。菱座還空著。':s.channel?'配重現在會落在哪裡？':'哪條槽通往菱座？'
  case 7:return '金線接上了另一面。'
  default:return ''
 }
}
