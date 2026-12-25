// Local settings are partitioned from projects and account credentials.
export const fields={
 ratio:['Aspect ratio',{'9:16':'Reels & Shorts · 9:16','16:9':'YouTube · 16:9','1:1':'Square · 1:1'}],
 mode:['Opening workspace',{'Pro Editor':'Pro Editor',Storyboard:'Storyboard'}],
 delay:['Save after typing',{550:'Immediately after editing',2000:'After 2 seconds',5000:'After 5 seconds'}],
 preview:['Preview quality',{270:'Light · 270p',450:'Standard · 450p',720:'Sharp · 720p'}],
 lyricStyle:['Lyric & caption motion',{Editorial:'Editorial',Kinetic:'Kinetic',Atmospheric:'Atmospheric'}],
 resolution:['Resolution',{360:'Draft · 360p',720:'HD · 720p',1080:'Full HD · 1080p'}],
 fps:['Frame rate',{24:'24 fps',30:'30 fps'}],
 quality:['Encoding quality',{high:'High quality',compact:'Smaller file'}]
}
const key=a=>'nexttrim.preferences.v1.'+(a?.id||'guest')
export function preferences(a){
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(key(a)))||{}}catch{}
 const defaults={ratio:'9:16',mode:'Pro Editor',delay:550,preview:450,lyricStyle:'Editorial',resolution:720,fps:30,quality:'high'}
 for(const [k,value] of Object.entries(defaults)){
  if(Object.hasOwn(fields[k][1],saved[k]))defaults[k]=typeof value==='number'?Number(saved[k]):String(saved[k])
 }
 if(a?.plan!=='creator'&&defaults.resolution>720)defaults.resolution=720
 return defaults
}
export function savePreference(a,k,v){
 localStorage.setItem(key(a),JSON.stringify({...preferences(a),[k]:v}))
}
export function projectDefaults(a){
 const {ratio,resolution,lyricStyle}=preferences(a)
 return {ratio,resolution,lyricStyle}
}
const profileKey=a=>'nexttrim.profile.v1.'+(a?.id||'guest')
export function profile(a){
 let data
 try{data=JSON.parse(localStorage.getItem(profileKey(a)))}catch{}
 return {name:typeof data?.name==='string'?data.name.slice(0,48):'',photo:/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(data?.photo)?data.photo:''}
}
export function saveProfile(a,data){localStorage.setItem(profileKey(a),JSON.stringify(data))}
export function clearProfile(a){localStorage.removeItem(profileKey(a));localStorage.removeItem(key(a))}
export function applyMotion(){
 let reduced=false
 try{reduced=localStorage.getItem('nexttrim.reduceMotion')==='1'}catch{}
 document.documentElement.classList.toggle('ntReduce',reduced)
}
if(typeof document!=='undefined')applyMotion()