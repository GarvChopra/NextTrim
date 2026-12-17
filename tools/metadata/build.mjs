import {build} from 'esbuild'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const result=await build({stdin:{contents:"export {parseBlob} from 'music-metadata'",resolveDir:process.cwd()},bundle:true,platform:'browser',format:'esm',target:'es2022',minify:true,write:false,metafile:true})
const packages=[...new Set(Object.keys(result.metafile.inputs).map(key=>key.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]).filter(Boolean))]
const notices=packages.map(dir=>{
 const {name,version,license}=JSON.parse(readFileSync(dir+'/package.json'))
 const text=readFileSync(dir+'/'+readdirSync(dir).find(f=>/^license/i.test(f)),'utf8')
 return [name,version,license].join(' ')+'\n'+text.trim()
})
writeFileSync('../../public/metadata.bundle.js','/*!\n'+notices.join('\n\n').replaceAll('*/','* /').replace(/[ \t]+$/gm,'')+'\n*/\n'+result.outputFiles[0].text)
console.log(packages)
