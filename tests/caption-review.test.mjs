import test from 'node:test'
import assert from 'node:assert/strict'
import {replaceWord,suggestions} from '../public/caption-review.js'
test('project vocabulary suggests an alternate spelling',()=>{
 assert.deepEqual(suggestions('avangers','Avengers, Strange'),['Avengers'])
})
test('splitting a caption preserves adjacent word boundaries',()=>{
 const line={start:1,end:5,text:'one dr three',wordTimes:[1,2,4]}
 const edit=replaceWord(line,1,'Doctor Doom')
 assert.deepEqual(edit.wordTimes,[1,2,3,4])
 assert.equal(edit.text,'one Doctor Doom three')
 assert.equal(line.text,'one dr three')
})
test('uses nearby name spellings only as optional suggestions',async()=>{
 const {contextSuggestions}=await import('../public/caption-review.js')
 const lines=[{text:'Avengers return'},{text:'avangers arrive'}]
 assert.deepEqual(contextSuggestions('avangers','',lines,1),['Avengers'])
 assert.equal(lines[1].text,'avangers arrive')
})
