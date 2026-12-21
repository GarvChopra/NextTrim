// Only approved trailers are listed. Old projects keep their original renderer.
const cuts=[
 ['express','Window Seat','Rail / velocity','ffb15e',false,'This Is Everything (Instrumental Version)','Josh Woodward','jamendo-117652'],
 ['shore','The Last Swim','Coastal / vocal','ffc098',false,'Auld Lang Syne','Bautsch',null],
 ['ridge','Thin Air','Alpine / cinematic','ffdaa0',true,'Lafayette (Instrumental Version)','Josh Woodward','jamendo-117652'],
 ['city','After Hours','Night / release','ff4231',true,'3 for 3 (Prod. By Joe Playo','Joe Playo','jamendo-215949']
]
export const edits=cuts.map(([key,title,mood,color,premium,track,by,source])=>{
 const id='edit-'+key
 return {id,title,mood,premium,genre:'Music promos',track,by,archive:source,tags:'Music promos footage lyric film '+mood,
  options:{design:id,marketTemplate:id,timeline:null,format:key==='city'?'Release':'Lyric',style:'Cinematic',
   arrangement:null,color:'#'+color,artScale:100,tempoScale:100,textScale:100,intensity:68,font:'Auto',
   setting:'automatic',fixBackdrop:false}}
})
export const listedEdits=edits
