import './server.mjs'
import {spawn} from 'node:child_process'
const address='http://127.0.0.1:'+Number(process.env.PROMOCUT_PORT||4180)+'/'
if(process.platform==='win32' && (await fetch(address)).ok){
  spawn('explorer.exe',[address],{windowsHide:true}).on('error',()=>console.log('Open '+address))
}
