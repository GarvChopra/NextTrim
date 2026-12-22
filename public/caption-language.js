// The selector controls transcription, never translation. Keep Latin words,
// timestamps and punctuation intact when romanizing the Hindi portions.
export const captionOptions = `<option value="auto">Auto · English / Hinglish</option>
<option value="hinglish">Hinglish · Roman Hindi</option>
<option value="en">English</option>
<option value="hi">Hindi · हिन्दी</option>`

export function speechCode(mode){
 return mode==='hinglish'?'hi':mode==='en'||mode==='hi'?mode:'auto'
}

export function captionMode(mode,detected,text){
 if(mode&&mode!=='auto')return mode
 return detected==='hi'||/[\u0900-\u097f]/u.test(text)?'hinglish':'en'
}

// Common conversational spellings and loanwords are less ambiguous than
// character-by-character transliteration, e.g. "main" vs "mein".
const familiar={
 हम:'hum',तुम:'tum',तुम्हारी:'tumhari',हमें:'humein',
 मैं:'main',में:'mein',है:'hai',हैं:'hain',हूँ:'hoon',हूं:'hoon',हाँ:'haan',हां:'haan',नहीं:'nahi',नही:'nahi',
 इस:'is',उस:'us',और:'aur',यह:'yeh',वह:'woh',ये:'ye',वो:'wo',हुआ:'hua',हुई:'hui',हुए:'hue',
 की:'ki',भी:'bhi',ही:'hi',कि:'ki',क्यों:'kyun',क्यूं:'kyun',क्या:'kya',कैसे:'kaise',
 कहाँ:'kahaan',कहां:'kahaan',कौन:'kaun',जहाँ:'jahaan',यहाँ:'yahaan',यहां:'yahaan',कोई:'koi',कुछ:'kuch',
 बहुत:'bahut',कभी:'kabhi',अभी:'abhi',सभी:'sabhi',फिर:'phir',सिर्फ:'sirf',लिए:'liye',चाहिए:'chahiye',
 अपना:'apna',अपने:'apne',अपनी:'apni',आपको:'aapko',मुझे:'mujhe',तुम्हें:'tumhe',मेरा:'mera',मेरी:'meri',
 करेंगे:'karenge',करना:'karna',करते:'karte',करती:'karti',करें:'karein',करके:'karke',सकते:'sakte',
 सकता:'sakta',सकती:'sakti',होता:'hota',रही:'rahi',गई:'gayi',अच्छा:'achha',अच्छी:'achhi',
 दोस्तों:'doston',दुस्तों:'doston',अडिट:'edit',मोबाल:'mobile',दोस्तो:'dosto',दुनिया:'duniya',ज़िंदगी:'zindagi',जिंदगी:'zindagi',प्यार:'pyaar',
 नमस्ते:'namaste',हेलो:'hello',हैलो:'hello',वीडियो:'video',विडियो:'video',फोन:'phone',फ़ोन:'phone',
 मोबाइल:'mobile',रील:'reel',रील्स:'reels',एडिट:'edit',एडिटिंग:'editing',कैप्शन:'caption',क्लिप:'clip',
 वॉइस:'voice',वॉइसओवर:'voiceover',लाइक:'like',फॉलो:'follow',शेयर:'share',कमेंट:'comment',चैनल:'channel',
 म्यूजिक:'music',म्यूज़िक:'music',ऑडियो:'audio',यूट्यूब:'YouTube',इंस्टाग्राम:'Instagram',टाइम:'time'
}
const consonants={
 क:'k',ख:'kh',ग:'g',घ:'gh',ङ:'ng',च:'ch',छ:'chh',ज:'j',झ:'jh',ञ:'ny',
 ट:'t',ठ:'th',ड:'d',ढ:'dh',ण:'n',त:'t',थ:'th',द:'d',ध:'dh',न:'n',
 प:'p',फ:'ph',ब:'b',भ:'bh',म:'m',य:'y',र:'r',ल:'l',व:'v',श:'sh',ष:'sh',स:'s',ह:'h',ळ:'l',
 क़:'q',ख़:'kh',ग़:'gh',ज़:'z',ड़:'d',ढ़:'dh',फ़:'f',य़:'y'
}
const vowels={अ:'a',आ:'aa',इ:'i',ई:'ee',उ:'u',ऊ:'oo',ऋ:'ri',ए:'e',ऐ:'ai',ओ:'o',औ:'au',ऑ:'o',ऍ:'e'}
const signs={'ा':'aa','ि':'i','ी':'ee','ु':'u','ू':'oo','ृ':'ri','े':'e','ै':'ai','ो':'o','ौ':'au','ॉ':'o','ॅ':'e','्':''}

function romanWord(word){
 if(familiar[word])return familiar[word]
 let out=''
 for(let i=0;i<word.length;i++){
  const letter=word[i]
  if(letter==='ं'||letter==='ँ'){out+=/[पफबभम]/.test(word[i+1])?'m':'n';continue}
  if(letter==='ः'){out+='h';continue}
  if(vowels[letter]){out+=vowels[letter];continue}
  if(!consonants[letter]){out+=signs[letter]??letter;continue}
  const key=word[i+1]==='़'?letter+word[++i]:letter
  const afterVowel=/[aeiou]$/.test(out)
  out+=consonants[key]||consonants[letter]
  const next=word[i+1]
  if(next in signs){
   i++
   out+=i===word.length-1&&next==='ा'?'a':i===word.length-1&&next==='ी'?'i':signs[next]
  }else if(next){
   // Suppress the unstressed internal vowel in words like "sapna".
   const drop=afterVowel&&consonants[next]&&word[i+2] in signs&&word[i+2]!=='्'
   if(!drop)out+='a'
  }
 }
 return out
}
export function captionText(text,mode){
 if(mode!=='hinglish')return text
 return text.normalize('NFC').replace(/([्])[\u200c\u200d]/gu,'$1')
  .replace(/[\u0900-\u0963\u0971-\u097f]+/gu,romanWord)
  .replace(/[०-९]/gu,n=>String(n.charCodeAt(0)-0x966)).replace(/[।॥]/gu,'.')
}

export const isTranscript=source=>source==='Local transcript'||source==='Groq transcript'
