'use strict';
const {createHash,createHmac}=require('node:crypto');
const SB='https://eknjslyvcwtusbqvygxx.supabase.co';
const BUCKET='gotab-teacher-media-eu';
const ADMIN='admingotab.kz@gmail.com';
const IMAGE={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif'};
const VIDEO={mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',m4v:'video/mp4'};
const enc=s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
const hmac=(k,s)=>createHmac('sha256',k).update(s).digest();
function descriptor({bucket,path,size}={}) {
  if(typeof path!=='string'||path.length>240||!Number.isSafeInteger(size)||size<1) return null;
  const ext=path.split('.').pop().toLowerCase();
  const ceiling=VIDEO[ext]?500*1024*1024:15*1024*1024;
  if(size>ceiling) return null;
  const uuid='[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
  let type;
  if(bucket==='lesson-videos'){
    if(/^grade(?:[5-9]|10|11)\/(?:[a-z0-9_-]+\/)?lesson[1-9]\d{0,3}\/video_[\da-f_-]+\.[a-z0-9]+$/i.test(path)) type=VIDEO[ext];
    else if(/^grade(?:[5-9]|10|11)\/[a-z0-9_-]+\/lesson[1-9]\d{0,3}\/(?:slides\/[a-z0-9_-]+|qmj_thumb_[a-z0-9_-]+)\.[a-z0-9]+$/i.test(path)) type=IMAGE[ext];
  }else if(bucket==='animation-library'&&new RegExp('^(?:9x16|16x9)/'+uuid+'\\.[a-z0-9]+$','i').test(path)) type=VIDEO[ext];
  else if(bucket==='animation-previews'&&size<=15*1024*1024&&/^[\da-f-]+_[\da-f-]+\.(?:mp4|webm)$/i.test(path)) type=VIDEO[ext];
  return type?{bucket,path,type}:null;
}
function presign({region,id,key},a,now=new Date()){
  if(!/^eu-central-\d{3}$/.test(region)||!id||!key) throw Error('Missing upload configuration');
  const host='s3.'+region+'.backblazeb2.com';
  const uri='/'+[BUCKET,'uploads-v1',a.bucket,...a.path.split('/')].map(enc).join('/');
  const stamp=now.toISOString().replace(/[:-]|\.\d{3}/g,'');
  const day=stamp.slice(0,8), scope=[day,region,'s3','aws4_request'].join('/');
  const query={
    'X-Amz-Algorithm':'AWS4-HMAC-SHA256','X-Amz-Credential':id+'/'+scope,'X-Amz-Date':stamp,
    'X-Amz-Expires':'300','X-Amz-SignedHeaders':'content-type;host'
  };
  const qs=Object.keys(query).sort().map(k=>enc(k)+'='+enc(query[k])).join('&');
  const canonical=['PUT',uri,qs,'content-type:'+a.type+'\nhost:'+host+'\n','content-type;host','UNSIGNED-PAYLOAD'].join('\n');
  const toSign=['AWS4-HMAC-SHA256',stamp,scope,createHash('sha256').update(canonical).digest('hex')].join('\n');
  const signing=['s3','aws4_request'].reduce((k,v)=>hmac(k,v),hmac(hmac('AWS4'+key,day),region));
  return 'https://'+host+uri+'?'+qs+'&X-Amz-Signature='+hmac(signing,toSign).toString('hex');
}
async function uploadTicket(req,res){
  res.setHeader('Cache-Control','private, no-store');
  const bearer=req.headers.authorization;
  const {GOTAB_B2_UPLOAD_KEY_ID:id,GOTAB_B2_UPLOAD_KEY:key,GOTAB_B2_S3_REGION:region,GOTAB_SUPABASE_PUBLIC_KEY:anon}=process.env;
  if(typeof bearer!=='string'||!/^Bearer [\w.-]{20,3000}$/.test(bearer))return res.status(401).json({error:'Sign in required'});
  if(!id||!key||!anon||!region)return res.status(503).json({error:'Backblaze upload is not configured'});
  const a=descriptor(req.body||{});
  if(!a)return res.status(400).json({error:'Unsupported file'});
  try{
    const check=await fetch(SB+'/auth/v1/user',{headers:{apikey:anon,Authorization:bearer},redirect:'error',signal:AbortSignal.timeout(5500)});
    if(!check.ok)return res.status(check.status>=500?503:403).json({error:'Upload access denied'});
    const user=await check.json();
    if(user.email!==ADMIN||!user.email_confirmed_at)return res.status(403).json({error:'Upload access denied'});
    return res.status(200).json({url:presign({region,id,key},a),type:a.type});
  }catch{return res.status(503).json({error:'Backblaze upload unavailable'});}
}
module.exports={descriptor,presign,uploadTicket};
