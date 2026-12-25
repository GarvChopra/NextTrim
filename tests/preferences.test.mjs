import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences,projectDefaults,savePreference,profile,saveProfile,clearProfile} from '../public/preferences.js'

test('Device preferences preserve account boundaries and plan limits',t=>{
 const data=new Map()
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
 }})
 t.after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 })
 const creator={id:'owner',plan:'creator'},free={...creator,plan:'free'}
 assert.equal(preferences().fps,30)
 savePreference(creator,'resolution',1080)
 savePreference(creator,'ratio','16:9')
 savePreference(creator,'lyricStyle','Kinetic')
 savePreference(creator,'fps','24')
 assert.deepEqual(projectDefaults(creator),{ratio:'16:9',resolution:1080,lyricStyle:'Kinetic'})
 assert.equal(preferences(creator).fps,24)
 assert.equal(preferences(free).resolution,720)
 assert.equal(preferences().ratio,'9:16')
 savePreference(creator,'fps','120')
 assert.equal(preferences(creator).fps,30)
 saveProfile(creator,{name:'Editor',photo:'https://example.org/avatar'})
 assert.deepEqual(profile(creator),{name:'Editor',photo:''})
 assert.equal(profile({id:'other'}).name,'')
 clearProfile(creator)
 assert.equal(profile(creator).name,'')
 assert.equal(preferences(creator).resolution,720)
})