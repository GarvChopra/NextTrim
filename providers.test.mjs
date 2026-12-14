import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,prepareBrief,validateResponse} from './providers.mjs'

test('Audio summaries retain real candidate times and strip media',()=>{
  const input={start:18.4,duration:60,length:15,candidates:[-1,18.4,36.01,49,NaN],energy:[0.14,0.8],
    sections:[{start:14,end:24,vocalLikelihood:0.7,type:'lift',audio:'private'}],
    assets:'cover, logo',lyrics:'मेरी धूप',audio:'private',artwork:'private'}
  const result=prepareBrief(input)
  assert.deepEqual(result.candidates,[18.4,36.01])
  assert.deepEqual(result.energy,input.energy)
  assert.deepEqual(result.sections,[{start:14,end:24,vocalLikelihood:0.7,type:'lift'}])
  assert.equal(result.lyrics,input.lyrics)
  assert.ok(!JSON.stringify(result).includes('private'))
  assert.deepEqual(prepareBrief({duration:5,length:15,start:20}).candidates,[0])
})

test('Strict storyboard schema accepts renderer controls only',()=>{
  // Contract test values only. No provider or app receives these values.
  const text='concept tone direction typography animation highlight hook composition transitions progression segmentReason description hashtags caption'
  const valid={...Object.fromEntries(text.split(' ').map(k=>[k,k])),color:'#dca398',style:'Anime Cinematic',
    titles:['1','2','3','4','5'],candidateIndex:0,
    scenes:['city','ocean','sky','orbit'].map(environment=>({environment,camera:'rise',type:'mono',
      transition:'wipe',theme:'theme',emotion:'emotion',action:'action',intensity:20,color:'#123456'}))}
  assert.equal(validateResponse(valid),valid)
  for(const change of [{bpm:80},{titles:['1']},{candidateIndex:-1},{scenes:valid.scenes.slice(1)},{progression:''}]){
    assert.throws(()=>validateResponse({...valid,...change}))
  }
  for(const change of [{time:0},{intensity:101},{camera:'unknown'},{transition:'invalid'},{color:'bad'},{type:'missing'}]){
    const copy=structuredClone(valid)
    Object.assign(copy.scenes[0],change)
    assert.throws(()=>validateResponse(copy))
  }
})

test('Offline guard and quota exhaustion never produce a substitute AI plan',async t=>{
  const original={...process.env}
  t.after(()=>{process.env=original})
  const request=t.mock.method(globalThis,'fetch',async ()=>new Response('',{status:429}))
  process.env.FREE_ONLY='true'
  process.env.FREE_ACCOUNT_CONFIRMED='false'
  await assert.rejects(campaign({title:'demo'}),{status:503})
  assert.equal(request.mock.callCount(),0)
  process.env.FREE_ACCOUNT_CONFIRMED='true'
  for(const name of ['GEMINI','GROQ','OPENROUTER']){
    process.env[name+'_API_KEY']='fixture'
    delete process.env[name+'_MODEL']
  }
  const input={duration:60,start:0,candidates:[0,20],length:15,title:'demo'}
  const outcomes=await Promise.allSettled([campaign(input),campaign(input)])
  assert.ok(outcomes.every(x=>x.status==='rejected'&&x.reason.status===503))
  assert.deepEqual(request.mock.calls.map(c=>new URL(c.arguments[0]).hostname),
    ['generativelanguage.googleapis.com','api.groq.com','openrouter.ai'])
  for(const {arguments:[url,opts]} of request.mock.calls){
    const json=JSON.parse(opts.body)
    const schema=json.generationConfig?.responseJsonSchema||json.response_format.json_schema.schema
    assert.ok(schema.required.includes('scenes'))
    assert.ok(schema.required.includes('candidateIndex'))
    assert.equal(schema.properties.scenes.items.additionalProperties,false)
    if(url.includes('openrouter'))assert.equal(json.model,'openrouter/free')
  }
  await assert.rejects(campaign(input),{status:503})
  assert.equal(request.mock.callCount(),3)
})
