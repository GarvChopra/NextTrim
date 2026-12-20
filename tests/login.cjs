const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'nt-test-'))
Object.assign(process.env,{NEXTTRIM_DATA_DIR:dir,NEXTTRIM_LOCAL_MAIL:'1',NODE_ENV:'test',SUPABASE_DB_URL:'',RENDER_EXTERNAL_HOSTNAME:'',NEXTTRIM_ORIGIN:'',NEXTTRIM_ADMIN_EMAIL:'qa@example.org'})
const mail=(email,subject)=>{
 const folder=path.join(dir,'mail')
 const link=fs.readdirSync(folder).map(f=>JSON.parse(fs.readFileSync(path.join(folder,f)))).find(v=>v.email===email&&v.subject.includes(subject))
 assert.ok(link,'local verification link')
 return link.url
}
async function login(p,email=crypto.randomUUID()+'@example.org',check=false){
 const password=crypto.randomUUID(),box=p.locator('#accountPanel')
 await p.click('header [data-account=home]')
 await box.locator('[data-account=signup]').click()
 const submit=async pass=>{
  await box.locator('[name=email]').fill(email)
  await box.locator('[name=password]').fill(pass)
  await box.locator('[type=submit]').click()
 }
 await submit(password)
 await box.getByText(/If eligible/).waitFor()
 if(check){await submit(password);await box.getByText(/Verify your email/).waitFor()}
 const verify=await p.context().browser().newPage()
 await verify.goto(mail(email,'Verify'))
 await verify.close()
 await submit(password)
 await box.waitFor({state:'hidden',timeout:4500}).catch(async()=>{throw Error(await box.locator('[role=status]').innerText())})
 console.log('Login verified')
 assert.equal((await (await p.request.get(new URL('/account',p.url()).href)).json()).account.remaining,10)
 return {password,submit}
}
async function openSongEditor(p){
 if(!await p.inputValue('#title'))await p.fill('#title','Test track')
 if(!await p.inputValue('#artist'))await p.fill('#artist','Studio Test')
 await p.click('#quick')
 await p.click('[data-tool=text]')
 await p.click('#browserTools button:has-text("Edit song & lyrics")')
 await p.waitForSelector('#lyrics')
}
module.exports={dir,mail,login,openSongEditor}
