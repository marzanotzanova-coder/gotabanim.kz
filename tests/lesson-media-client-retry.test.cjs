
const {test}=require('node:test');
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../public/lesson-media-client.js'),'utf8');
function run(responses,jwt='qa'){
 const base='https://project.supabase.co';
 let requests=0,auth=[];
 const window={};
 const ctx={window, location:{href:'https://gotab.example/content.html'},SUPABASE_URL:base,
  sb:{auth:{getSession:async()=>({data:{session:jwt?{access_token:jwt}:null}})}},
  URL,AbortSignal,setTimeout(fn){fn()},fetch:async(_,init)=>{
    auth.push(init.headers.Authorization);
    const reply=responses[requests++]; if(reply instanceof Error)throw reply;
    return {status:reply,ok:reply===200,json:async()=>({url:'/api/lesson-media?ticket=test.abc'})};
  }};
 vm.runInNewContext(source,ctx);
 const raw=base+'/storage/v1/object/public/lesson-videos/grade11/lesson16/video.mp4';
 return {ticket:(src=raw)=>window.GoTABMedia.ticket(src),count:()=>requests,auth};
}
test('successful first response does not retry',async()=>{const r=run([200]);assert.ok(await r.ticket());assert.equal(r.count(),1)});
test('recovers from temporary proxy failure',async()=>{const r=run([503,200]); assert.ok(await r.ticket());assert.equal(r.count(),2);assert.deepEqual(r.auth,['Bearer qa','Bearer qa'])});
test('recovers from a network error or a temporary limit',async()=>{for(const bad of [new Error('network'),429]){const r=run([bad,200]);assert.ok(await r.ticket());assert.equal(r.count(),2)}});
test('denied files and missing auth do not retry or change access',async()=>{const r=run([403,200]);assert.equal(await r.ticket(),null);assert.equal(r.count(),1);const no=run([200],null);assert.equal(await no.ticket(),null);assert.equal(no.count(),0)});
test('shared ticket requests do not multiply retries',async()=>{const r=run([503,200]); const all=await Promise.all(Array.from({length:15},()=>r.ticket()));assert.ok(all.every(Boolean));assert.equal(r.count(),2)});
test('continued failures allow the existing Supabase fallback',async()=>{const r=run([503,503]); assert.equal(await r.ticket(),null); assert.equal(r.count(),2)});
test('non-GoTAB media stays untouched',async()=>{const r=run([200]);assert.equal(await r.ticket('https://example.org/video.mp4'),null);assert.equal(r.count(),0)});
