import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,prepareBrief,validateResponse} from '../providers.mjs'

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

async function freeFixture(t,suffix){
  const original={...process.env}
  t.after(()=>{process.env=original})
  process.env.FREE_ONLY='true'
  process.env.FREE_ACCOUNT_CONFIRMED='true'
  for(const name of ['GEMINI','GROQ','OPENROUTER']){
    process.env[name+'_API_KEY']='unit-test-private-key'
    delete process.env[name+'_MODEL']
  }
  return import('../providers.mjs?test='+suffix)
}

test('Quick film idea respects provider Retry-After, tracks reported tokens and reuses copy',async t=>{
  const {idea,health}=await freeFixture(t,'quick')
  const fixture={titles:['a','b','c','d','e'],description:'description',hashtags:'#film'}
  const request=t.mock.method(globalThis,'fetch',async (url,opts)=>{
    if(url.includes('googleapis'))return new Response('',{status:429,headers:{'Retry-After':'120'}})
    const body=JSON.parse(opts.body)
    assert.deepEqual(JSON.parse(body.messages[1].content),{topic:'night train',kind:'film'})
    assert.equal(body.response_format.json_schema.name,'idea')
    return Response.json({usage:{total_tokens:120},choices:[{message:{content:JSON.stringify(fixture)}}]})
  })
  assert.equal(health().providers[0].status,'Not tested')
  await assert.rejects(idea({topic:' ',kind:'song'}),{status:400})
  assert.equal(request.mock.callCount(),0)
  const args={topic:' night  train ',kind:'Film',audio:'ignored'}
  const before=Date.now()
  assert.deepEqual(await idea(args),{...fixture,provider:'Groq'})
  await idea({...args,topic:'night train'})
  const h=health()
  assert.ok(Date.parse(h.providers[0].retryAt)>=before+120000)
  assert.equal(h.providers[0].rateLimits,1)
  assert.equal(h.providers[0].tokens,null)
  assert.equal(h.providers[1].tokens,120)
  assert.ok(Date.parse(h.providers[1].lastSuccess)>=before)
  assert.equal(h.fallback,true)
  assert.equal(h.active,'Groq')
  assert.equal(h.cacheHits,1)
  assert.equal(request.mock.callCount(),2)
  assert.ok(!JSON.stringify(h).includes('unit-test-private-key'))
})

test('Unsafe model overrides, disabled billing guard and HTTP date cooldown',async t=>{
  const {idea,health}=await freeFixture(t,'guard')
  process.env.GEMINI_MODEL='unrecognized'
  process.env.GROQ_MODEL='unrecognized'
  process.env.FREE_ONLY='false'
  const retry=new Date(Date.now()+90000).toUTCString()
  const request=t.mock.method(globalThis,'fetch',async ()=>new Response('',{status:503,headers:{'Retry-After':retry}}))
  assert.equal(health().offline,true)
  const args={topic:'rain',kind:'song'}
  await assert.rejects(idea(args),{status:503})
  assert.equal(request.mock.callCount(),0)
  process.env.FREE_ONLY='true'
  assert.equal(health().active,'OpenRouter')
  await assert.rejects(idea(args),{status:503})
  assert.equal(Date.parse(health().providers[2].retryAt),Date.parse(retry))
  await assert.rejects(idea({...args,topic:'other'}),{status:503})
  assert.equal(request.mock.callCount(),1)
})

test('Global AI budget is charged per outbound attempt, never on cache hits or invalid requests',async t=>{
  const {campaign,idea,health}=await freeFixture(t,'budget')
  let spent=0
  const spend=()=>{
    if(spent>=2)throw Object.assign(Error('Busy'),{status:429})
    spent++
  }
  const fixture={titles:['a','b','c','d','e'],description:'description',hashtags:'#music'}
  const request=t.mock.method(globalThis,'fetch',async url=>{
    if(url.includes('googleapis'))return new Response('',{status:429})
    return Response.json({choices:[{message:{content:JSON.stringify(fixture)}}]})
  })
  for(const input of [{},{title:'',length:10,duration:15},{title:'demo',duration:'bad',length:10},{title:'demo',duration:15,length:10,start:{}}]){
    await assert.rejects(campaign(input,spend),{status:400})
  }
  await assert.rejects(idea({kind:['song'],topic:'test'},spend),{status:400})
  assert.equal(spent,0)
  const args={kind:'song',topic:'First light'}
  const [a,b]=await Promise.all([idea(args,spend),idea(args,spend)])
  assert.equal(a,b)
  assert.equal(spent,2)
  await assert.rejects(campaign({title:'valid',duration:30,length:15},spend),{status:429})
  assert.equal(await idea(args,spend),a)
  assert.equal(request.mock.callCount(),2)
  assert.equal(health().providers[1].status,'Connected')
})

test('A local budget refusal during a transient retry never triggers another fallback',async t=>{
  const {idea,health}=await freeFixture(t,'retry-budget')
  const request=t.mock.method(globalThis,'fetch',async()=>new Response('',{status:502}))
  let calls=0
  await assert.rejects(idea({kind:'film',topic:'Thunder'},()=>{
    if(++calls>1)throw Object.assign(Error('Busy'),{status:429})
  }),{status:429})
  assert.equal(request.mock.callCount(),1)
  assert.equal(calls,2)
  assert.equal(health().providers[0].available,true)
})
