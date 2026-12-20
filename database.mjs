import {DatabaseSync} from 'node:sqlite'
import {AsyncLocalStorage} from 'node:async_hooks'
import {readFileSync} from 'node:fs'
import {rootCertificates} from 'node:tls'
import pg from 'pg'

// Trust Supabase's public CA only for its database endpoints.
export function databaseTLS(hostname,certificateFile){
 const ssl={rejectUnauthorized:true,servername:hostname}
 if(certificateFile){
  ssl.ca=readFileSync(certificateFile,'utf8')
 }else if(hostname.endsWith('.pooler.supabase.com') || hostname.endsWith('.supabase.co')){
  const ca=readFileSync(new URL('./supabase-root-2021.crt',import.meta.url),'utf8')
  ssl.ca=[...rootCertificates,ca]
 }
 return ssl
}

export async function openDatabase(file) {
 const url=process.env.SUPABASE_DB_URL
 if(!url){
  const db=new DatabaseSync(file)
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON')
  return sqliteStore(db)
 }
 const endpoint=new URL(url)
 const local=process.env.NODE_ENV==='test' && !process.env.RENDER_EXTERNAL_HOSTNAME && endpoint.hostname==='127.0.0.1'
 if(!['postgresql:','postgres:'].includes(endpoint.protocol)||endpoint.search||endpoint.hash||(!local && endpoint.port && endpoint.port!=='5432'))
  throw Error('Use a Supabase session connection URI on port 5432 without query parameters.')
 const ssl=local ? false : databaseTLS(endpoint.hostname,process.env.SUPABASE_CA_FILE)
 const pool=new pg.Pool({
  connectionString:url,ssl,max:5,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,
  onConnect:client=>client.query('SET search_path TO nexttrim'),
  types:{getTypeParser(oid,format){
   if((oid===20||oid===1700)&&format!=='binary')return Number
   return pg.types.getTypeParser(oid,format)
  }}
 })
 pool.on('error',()=>console.error('PostgreSQL idle connection lost'))
 await pool.query('CREATE SCHEMA IF NOT EXISTS nexttrim; REVOKE ALL ON SCHEMA nexttrim FROM PUBLIC')
 const context=new AsyncLocalStorage()
 async function query(sql,args){
  let index=0
  return (context.getStore()||pool).query(sql.replaceAll('?',()=>'$'+(++index)),args)
 }
 async function transaction(fn){
  const client=await pool.connect()
  try{
   await client.query('BEGIN')
   // Serialize ledger mutations across instances, including duplicate submissions.
   await client.query('SELECT pg_advisory_xact_lock(82731091)')
   const result=await context.run(client,fn)
   await client.query('COMMIT')
   return result
  }catch(error){
   await client.query('ROLLBACK').catch(()=>{})
   throw error
  }finally{client.release()}
 }
 return {
  db:pool,postgres:true,transaction,
  exec:sql=>pool.query(sql),
  one:async(sql,...args)=>(await query(sql,args)).rows[0],
  all:async(sql,...args)=>(await query(sql,args)).rows,
  run:async(sql,...args)=>({changes:(await query(sql,args)).rowCount}),
  close:()=>pool.end()
 }
}

export function sqliteStore(db){
 let queue=Promise.resolve()
 return {
  db,postgres:false,
  exec:sql=>db.exec(sql),
  one:(sql,...args)=>db.prepare(sql).get(...args),
  all:(sql,...args)=>db.prepare(sql).all(...args),
  run:(sql,...args)=>db.prepare(sql).run(...args),
  close:()=>db.close(),
  async transaction(fn){
   const previous=queue
   let release
   queue=new Promise(resolve=>{release=resolve})
   await previous
   try{
   db.exec('BEGIN IMMEDIATE')
   try{
    const result=await fn()
    db.exec('COMMIT')
    return result
   }catch(error){db.exec('ROLLBACK');throw error}
   }finally{release()}
  }
 }
}
