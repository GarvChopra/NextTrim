import {promos} from './promos.js'
import {edits,listedEdits} from './music-edits.js'
import {collection} from './collection.js'
// These keys match the marketplace catalogue and saved projects.
export const creatorTemplates=[...edits.filter(a=>a.premium).map(a=>a.id),...promos.filter(a=>a.premium).map(a=>a.id),...collection.filter(a=>a.premium).map(a=>a.id),'t-art-Tide','t-art-Type','t-art-Press','t-7','t-8','t-9','t-10','t-12','t-13','t-15','t-16']
export const listedCreatorCount=creatorTemplates.filter(id=>!id.startsWith('t-promo-')&&(!id.startsWith('edit-')||listedEdits.some(entry=>entry.id===id))).length
export const creatorSongs=['song1035128','song1057411','song1069008','song1143112','song1150739','song1627102','rush','paper','veil','sable','arc','tide']
export const creatorAsset=id=>id==='voice-cut'||creatorTemplates.includes(id)||creatorSongs.includes(id)
