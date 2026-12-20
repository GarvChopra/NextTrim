// Regression runs that previously accepted every native confirmation.
function accept(){
 new MutationObserver(()=>{
  const ok=document.querySelector('.ntDecision[open] [type=submit]')
  if(ok && ok.textContent!=='Delete scene')ok.click()
 }).observe(document,{subtree:true,attributes:true,attributeFilter:['open']})
}
module.exports=async p=>{await p.addInitScript(accept);await p.evaluate(accept)}
