// Ordered shot IDs, beat counts, framing per shot, transition and typeface.
// Creator edit decisions are returned only after checking membership.
const edits=[
 ['1017 215 1034 469','4 2 6 4','scope ticket rails open','slide','bebasneue'], // Last Platform
 ['116 68 115 50','6 4 4 8','open horizon twin scope','wash','bodonimoda'], // Between Tides
 ['952 1018 427 1003','4 4 2 6','scope map inset open','shutter','barlowcondensed'], // The Long Way
 ['187 749 387 815','8 4 6 2','open mirror pier dip','fade','caveat'], // Blue Distance
 ['541 17 490 798 170','4 2 2 3 5','blind scope slats window open','split','kaushanscript'], // After Midnight
 ['472 427 249 304','4 3 4 5','inset tear open twin','wipe','bodonimoda'], // Paper Mountains
 ['651 304 1015 512 521','6 2 4 2 4','frame window gate open oval','wash','caveat'], // False Spring
 ['285 383 604 249','3 3 2 4','scope bars blind map','flash','anton'], // Storm Warning
 ['30 486 490 1034 32','4 2 3 2 5','twin rails twin pier open','slide','spacemono'], // Two Departures
 ['219 801 815 187 805','4 4 4 2 6','oval open orbit mirror scope','iris','bodonimoda'], // Out of Orbit
 ['30 215 32 250','4 2 4 6','panel speed scope open','slide','kaushanscript'], // Summer Line
 ['252 1015 250 219','6 4 4 6','open pier panel oval','wash','caveat'], // Sky Letters
 ['687 120 50 113','2 4 6 2','comic open horizon panel','flash','barlowcondensed'], // August Ending
 ['1034 30 215 798 541','2 3 1 2 4','speed slats comic rails open','split','bebasneue'], // Rush Hour Hearts
 ['604 383 324 252','4 4 2 6','window panel blind open','wipe','bodonimoda'], // Rain at Five
 ['524 521 512 519 1015','3 2 2 3 6','oval panel gate comic open','iris','kaushanscript'], // Wild Garden
 ['651 1017 815 801','6 2 3 5','panel scope speed open','shutter','spacemono'], // Northbound
 ['170 541 687 219 250','2 2 4 2 6','comic rails orbit oval open','flash','anton'], // Signal Flare
 ['486 490 215 1025','2 2 1 3','rails open bars twin','split','anton'], // Third Rail
 ['798 469 324 541','4 2 2 4','map scope slats open','shutter','bebasneue'], // Concrete Type
 ['17 541 1017 490','3 1 2 2','window blind scope ticket','flash','spacemono'], // Night Bus
 ['1034 486 1025 490 215','1 2 1 2 2','speed gate tear bars open','slide','anton'], // Underpass
 ['327 324 798 469','2 3 1 2','tear inset crop slats','wipe','anton'], // Flypost
 ['541 170 17 798','2 1 3 2','mirror pier window twin','split','kaushanscript'], // Chrome Taxi
 ['324 604 798 490 17','4 2 1 1 4','frame map rails tear scope','flash','barlowcondensed'], // Corner Store
 ['469 798 1034 486','1 1 2 4','slats crop comic gate','shutter','bebasneue'], // Block Print
 ['116 50 120 122','6 6 4 4','horizon open oval scope','wash','bodonimoda'], // Saltwater Promise
 ['519 524 512 521','4 6 2 4','frame inset oval open','fade','caveat'], // In Your Hand
 ['250 50 187 219','6 4 4 8','open horizon dip oval','iris','kaushanscript'], // Before Daybreak
 ['115 120 32 116','4 4 6 4','card frame card open','wipe','caveat'], // Unsent Postcard
 ['68 604 1017 187 541','4 3 4 2 5','twin blind window twin scope','split','bodonimoda'], // Rooms Apart
 ['524 519 1015 521','6 2 4 6','inset tear oval card','shutter','bodonimoda'], // Pressed Flowers
 ['651 749 304 472','8 4 4 4','window frame mirror open','fade','spacemono'], // Snow Letter
 ['120 687 113 50 116','2 3 3 4 6','open orbit frame card horizon','wash','kaushanscript'], // Our Last Summer
 ['327 32 1019 1021','4 3 2 5','film frame film open','flash','caveat'], // Found Reel
 ['122 115 68 120','4 4 2 6','tv open tv twin','split','spacemono'], // Sea Cassette
 ['1015 1018 1019 952','3 3 4 4','frame film inset frame','wash','barlowcondensed'], // Super Eight
 ['116 1003 120 187','6 4 2 4','card crop twin card','slide','kaushanscript'], // Wish You Were
 ['215 1025 1017 1034 486','2 2 2 3 3','film slats contact gate film','shutter','bebasneue'], // Lab Index
 ['604 651 524 519','5 3 2 6','tv window tear tv','fade','caveat'], // Home Tapes
 ['427 815 472 475','4 4 2 4','crop pier gate open','wipe','bodonimoda'], // Negative Space
 ['512 519 524 521','2 2 4 4','contact crop contact oval','shutter','spacemono'], // Proof Sheet
 ['469 798 541 170','3 1 4 4','inset slats map crop','slide','anton'], // Front Matter
 ['215 490 1025 486','2 1 2 3','tear rails gate comic','flash','bebasneue'], // Cutout Club
 ['749 1015 472 387','4 6 2 6','pier dip crop inset','iris','barlowcondensed'], // Margin Study
 ['170 687 541 798','2 2 3 1','mirror contact bars mirror','split','bodonimoda'], // Runway Glass
 ['68 113 187 219','8 2 6 4','blind scope horizon oval','fade','spacemono'], // Dead Air
 ['249 285 383 472','4 2 4 6','open gate window dip','shutter','bodonimoda'], // Last Light
 ['541 17 1017 486 490','3 1 1 3 4','tv blind map gate scope','flash','barlowcondensed'], // Static Witness
 ['801 805 219 815','6 2 3 5','scope slats orbit mirror','split','bebasneue'], // Cold Signal
 ['304 68 576 113','2 4 3 5','open mirror blind twin','iris','anton'], // Undertow
 ['472 749 372 383 249','6 4 4 2 6','oval frame pier window scope','wipe','bodonimoda'], // Fog Archive
 ['250 116 120 687','2 4 2 4','open oval twin orbit','flash','anton'], // Peach Soda
 ['1015 521 524 563','4 2 4 4','card open frame panel','slide','caveat'], // Field Notes
 ['1021 1018 952 1003','3 3 2 4','window rails scope open','wipe','barlowcondensed'], // Open Windows
 ['170 187 113 687','4 2 2 6','horizon tv mirror open','wash','kaushanscript'], // Night Swim
 ['519 512 521 524 1015','1 2 1 4 4','crop oval bars contact open','iris','bebasneue'], // Pocket Radio
 ['324 327 30 1034 215','4 2 2 1 3','film card speed tear twin','shutter','caveat'], // Side B
 ['687 170 798 541','2 3 2 5','orbit comic mirror slats','split','anton'], // Cherry Stereo
 ['387 50 122 120 250','4 2 4 2 6','dip inset horizon card open','wash','bodonimoda'], // See You Sunday
]
export const scores=new Map(edits.map(([ids,durations,frames,cut,font],index)=>{
 const beats=durations.split(' ').map(Number),masks=frames.split(' ')
 const shots=ids.split(' ').map((id,j)=>({id:+id,beats:beats[j],mask:masks[j]}))
 return ['nt-'+index,{shots,cut,font}]
}))

// [source, beats, source in/out, horizontal focus, movement, cut into shot, caption anchor]
// Source in/out describe an action, so its endpoint lands on a beat at any tempo.
const sequences={
 express:['bebasneue',[
  [215,3,1,3.85,.50,'brake','cut',.66],[30,2,2.4,5.5,.55,'launch','whip',.35],
  [1034,4,.05,2.9,.50,'rush','push',.65],[32,1,2.6,3.55,.64,'launch','cut',.68],
  [215,2,4,5.88,.75,'brake','whip',.36],[1021,5,.4,4.7,.5,'coast','sun',.41],
  [1034,3,1.2,3.9,.48,'launch','cut',.38],[30,3,3.5,5.8,.68,'rush','whip',.33]
 ]],
 shore:['bodonimoda',[
  [120,5,.75,2.23,.42,'brake','cut',.69],[116,4,.3,3.9,.55,'coast','blend',.36],
  [122,3,.1,2.8,.4,'coast','blend',.64],[50,6,.3,4.9,.59,'coast','sun',.32],
  [116,3,3.6,5.9,.73,'coast','blend',.66],[120,4,3.5,5.96,.48,'coast','blend',.32]
 ]],
 ridge:['barlowcondensed',[
  [427,4,0,5.65,.42,'coast','cut',.31],[472,3,.35,5.5,.5,'rush','blend',.53],
  [304,1,.3,3.7,.48,'launch','push',.58],[749,5,.4,5.2,.46,'brake','fog',.63],
  [801,6,0,5.85,.49,'coast','blend',.43]
 ]],
 city:['anton',[
  [17,2,.1,3.9,.41,'rush','cut',.42],[541,3,2.25,5.65,.53,'brake','impact',.34],
  [170,1,.2,1.65,.35,'launch','cut',.61],[17,1,4.3,5.6,.5,'coast','cut',.38],
  [170,3,2,5.6,.55,'rush','whip',.67],[687,2,3.36,4.74,.42,'brake','impact',.64],
  [541,4,2.6,5.85,.51,'coast','cut',.44],[687,2,1,2.44,.56,'coast','cut',.40]
 ]]
}
for(const [direction,[font,rows]] of Object.entries(sequences)){
 const shots=rows.map(([id,beats,from,to,focus,ramp,join,anchor])=>({id,beats,from,to,focus,ramp,join,anchor,mask:({rush:'Push in',coast:'Hold',brake:'Slow down',launch:'Accelerate'})[ramp]}))
 scores.set('edit-'+direction,{direction,font,shots})
}
