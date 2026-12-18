'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {descriptor,presign,uploadTicket}=require('../media-upload');
test('validates distinct media types and ignores document uploads',()=>{
 const paths=[
 ['lesson-videos','grade7/lesson19/video_123_123abc.mp4','video/mp4'],
 ['lesson-videos','grade11/algebra_emn/lesson16/slides/123_slide_01.png','image/png'],
 ['lesson-videos','grade11/algebra_emn/lesson16/qmj_thumb_123.jpg','image/jpeg'],
 ['animation-library','9x16/ab345678-1111-2222-3333-a123456789ed.mp4','video/mp4'],
 ['animation-previews','ab345678-1111-2222-3333-a123456789ed_ab345678-1111-2222-3333-a123456789ed.webm','video/webm']];
 for(const [bucket,path,type] of paths)assert.equal(descriptor({bucket,path,size:2000})?.type,type);
 for(const path of ['../evil.mp4','grade7/algebra/lesson19/../video_123.mp4','grade7/algebra/lesson19/slides/html.png.html','grade7/algebra/lesson19/qmj_234.docx','grade7/algebra/lesson19/ppt_234.pptx'])assert.equal(descriptor({bucket:'lesson-videos',path,size:345}),null);
 assert.equal(descriptor({bucket:paths[0][0],path:paths[0][1],size:600*1024**2}),null);
});
test('places presigned PUTs under the isolated prefix and expires them',()=>{
 const d=descriptor({bucket:'lesson-videos',path:'grade7/lesson19/video_123.mp4',size:1024});
 const u=new URL(presign({id:'fake',key:'nonsecret-test',region:'eu-central-003'},d,new Date('2026-12-18T13:00:00Z')));
 assert.equal(u.host,'s3.eu-central-003.backblazeb2.com');
 assert.ok(u.pathname.startsWith('/gotab-teacher-media-eu/uploads-v1/lesson-videos/'));
 assert.equal(u.searchParams.get('X-Amz-Expires'),'300');
 assert.equal(u.searchParams.get('X-Amz-Date'),'20261218T130000Z');
 assert.match(u.searchParams.get('X-Amz-Signature'),/^[0-9a-f]{64}$/);
});
test('only the authenticated admin receives a signed PUT',async()=>{
 const res=()=>({setHeader(){},status(code){this.code=code;return this;},json(data){this.data=data;return this;}});
 let r=res(); await uploadTicket({headers:{},body:{}},r); assert.equal(r.code,401);
 Object.assign(process.env,{GOTAB_B2_UPLOAD_KEY_ID:'fake',GOTAB_B2_UPLOAD_KEY:'fake',GOTAB_B2_S3_REGION:'eu-central-003',GOTAB_SUPABASE_PUBLIC_KEY:'fake'});
 const original=global.fetch;
 try {
  for(const [email,confirmed,status] of [['other@example.com',true,403],['admingotab.kz@gmail.com',false,403],['admingotab.kz@gmail.com',true,200]]){
   global.fetch=async()=>new Response(JSON.stringify({email,email_confirmed_at:confirmed?'2026-12-18':null}));
   r=res();await uploadTicket({headers:{authorization:'Bearer 1234567890123456789012345'},body:{bucket:'lesson-videos',path:'grade7/lesson19/video_123.mp4',size:5000}},r);assert.equal(r.code,status);
  }
 }finally{global.fetch=original;}
});
