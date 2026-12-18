'use strict';
const {createHmac, timingSafeEqual} = require('node:crypto');
const {Readable} = require('node:stream');
const {pipeline} = require('node:stream/promises');
const SB = 'https://eknjslyvcwtusbqvygxx.supabase.co';
const BUCKET = 'gotab-teacher-media-eu';
const BUCKETS = new Set(['lesson-videos', 'slide-previews', 'animation-library', 'animation-previews']);
const TYPES = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',m4v:'video/mp4',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pdf:'application/pdf'};
const enc = value => encodeURIComponent(value).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
function asset(bucket, path) {
  if (!BUCKETS.has(bucket) || typeof path !== 'string' || path.length > 950 || /[\\\x00-\x1f\x7f]/.test(path)) return null;
  if (path.split('/').some(p => !p || p === '.' || p === '..')) return null;
  const type = TYPES[path.split('.').pop()?.toLowerCase()];
  return type ? {bucket,path,type} : null;
}
function hmac(key,message) { return createHmac('sha256',key).update(message).digest(); }
function makeTicket(a,secret,expires) {
  const body = Buffer.from(JSON.stringify({b:a.bucket,p:a.path,e:expires})).toString('base64url');
  return body+'.'+hmac(secret,body).toString('base64url');
}
function checkTicket(value,secret,now) {
  if(typeof value !== 'string' || value.length > 5300) return null;
  const [body,sig,extra] = value.split('.');
  if (!body || !sig || extra !== undefined) return null;
  try {
    const s = Buffer.from(sig,'base64url'), exp = hmac(secret,body);
    if (s.length !== exp.length || !timingSafeEqual(s,exp)) return null;
    const {b,p,e} = JSON.parse(Buffer.from(body,'base64url').toString('utf8'));
    if (!Number.isSafeInteger(e) || e <= now || e > now+900) return null;
    return asset(b,p);
  } catch { return null; }
}
let auth;
async function authorizeB2(id,key) {
  if (auth?.until > Date.now() && auth.id===id && auth.key===key) return auth.data;
  const request = fetch('https://api.backblazeb2.com/b2api/v4/b2_authorize_account',{
    headers:{Authorization:'Basic '+Buffer.from(id+':'+key).toString('base64')},
    redirect:'error',signal:AbortSignal.timeout(7000)
  }).then(async r=>{
    if(!r.ok) throw Error('B2 authorization failed');
    const j=await r.json();
    const origin = new URL(j.apiInfo?.storageApi?.downloadUrl);
    if(origin.protocol!=='https:' || !/^f[0-9]+\.backblazeb2\.com$/.test(origin.hostname) || origin.port) throw Error('Unexpected B2 endpoint');
    return {origin:origin.origin,token:j.authorizationToken};
  });
  auth={until:Date.now()+45*60*1000,id,key,data:request};
  request.catch(()=>{if(auth?.data===request)auth=null});
  return request;
}
function reply(res, status, data) {res.status(status).json(data);}
async function lessonMedia(req,res) {
  const {GOTAB_B2_KEY_ID:id,GOTAB_B2_READ_KEY:key,GOTAB_MEDIA_SIGNING_SECRET:secret,GOTAB_SUPABASE_PUBLIC_KEY:anon} = process.env;
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if (!id || !key || !anon || !secret || secret.length<32) return reply(res,503,{error:'Media not configured'});
  const now = Math.floor(Date.now()/1000);
  if (req.method==='POST') {
    const bearer=req.headers.authorization;
    if (typeof bearer!=='string' || !/^Bearer [A-Za-z0-9._-]{20,3000}$/.test(bearer)) return reply(res,401,{error:'Sign in required'});
    const a=asset(req.body?.bucket,req.body?.path);
    if(!a) return reply(res,400,{error:'Invalid file'});
    try {
      if(a.bucket==='animation-library'||a.bucket==='animation-previews'){
        const preview=a.bucket==='animation-previews';
        const endpoint=preview?'/rest/v1/rpc/list_animation_titles':'/rest/v1/animation_library?'+new URLSearchParams({select:'id',storage_path:'eq.'+a.path,limit:'1'});
        const r=await fetch(SB+endpoint,{headers:{apikey:anon,Authorization:bearer},redirect:'error',signal:AbortSignal.timeout(5500)});
        if(!r.ok)return reply(res,r.status>=500?503:403,{error:'Cannot read file'});
        const rows=await r.json();
        const known=Array.isArray(rows)&&(preview?rows.some(row=>{
          try{const url=new URL(row.preview_url);return url.origin===SB&&decodeURIComponent(url.pathname)==='/storage/v1/object/public/animation-previews/'+a.path;}
          catch{return false;}
        }):rows.length>0);
        if(!known)return reply(res,403,{error:'Cannot read file'});
        return reply(res,200,{url:'/api/lesson-media?ticket='+makeTicket(a,secret,now+600)});
      }
      // Reuse the existing authority. For the large lesson bucket, its
      // policy function can authorize directly without an object still in Storage.
      const lesson=a.bucket==='lesson-videos';
      const target=lesson ? '/rest/v1/rpc/can_read_lesson_file' :
        '/storage/v1/object/sign/'+a.bucket+'/'+a.path.split('/').map(enc).join('/');
      const check=await fetch(SB+target,{
        method:'POST',headers:{apikey:anon,Authorization:bearer,'Content-Type':'application/json'},
        body:JSON.stringify(lesson?{p_name:a.path}:{expiresIn:30}),
        redirect:'error',signal:AbortSignal.timeout(5500)
      });
      if(!check.ok) return reply(res,check.status>=500?503:403,{error:'Cannot read file'});
      const known=await check.json();
      if (lesson ? known!==true : typeof known.signedURL!=='string' && typeof known.signedUrl!=='string')
        return reply(res,403,{error:'Cannot read file'});
      return reply(res,200,{url:'/api/lesson-media?ticket='+makeTicket(a,secret,now+600)});
    } catch { return reply(res,503,{error:'Media authorization unavailable'}); }
  }
  if (!['GET','HEAD'].includes(req.method)) return reply(res,405,{error:'Method not allowed'});
  const a=checkTicket(req.query.ticket,secret,now);
  if(!a) return reply(res,403,{error:'Ticket expired or invalid'});
  const range=req.headers.range;
  if(range && (typeof range!=='string'||!/^bytes=(?:\d{1,15}-\d{0,15}|-\d{1,15})$/.test(range))) return reply(res,416,{error:'Invalid range'});
  try {
    const b2=await authorizeB2(id,key);
    const request=prefix=>fetch(b2.origin+'/file/'+BUCKET+'/'+prefix+a.bucket+'/'+a.path.split('/').map(enc).join('/'),{
      method:req.method, headers:{Authorization:b2.token,...(range?{Range:range}:{})},redirect:'error',signal:AbortSignal.timeout(30000)
    });
    let upstream=await request('');
    if(upstream.status===404){await upstream.body?.cancel();upstream=await request('uploads-v1/');}
    if(upstream.status===404) return reply(res,404,{error:'Media not copied'});
    if(upstream.status===416) {
      const c=upstream.headers.get('content-range'); if(c)res.setHeader('Content-Range',c);
      return res.status(416).end();
    }
    if(![200,206].includes(upstream.status)) return reply(res,503,{error:'Storage unavailable'});
    res.status(upstream.status);
    res.setHeader('X-GoTAB-Media-Source','backblaze');
    res.setHeader('Content-Type',a.type);
    for(const h of ['content-length','content-range','accept-ranges']) {
      const v=upstream.headers.get(h);
      if(v)res.setHeader(h,v);
    }
    if(req.method==='HEAD'||!upstream.body) return res.end();
    await pipeline(Readable.fromWeb(upstream.body),res);
  }catch{
    if(!res.headersSent) return reply(res,503,{error:'Storage unavailable'});
    if(!res.writableEnded)res.destroy();
  }
}
module.exports = {lessonMedia,asset,makeTicket,checkTicket};
