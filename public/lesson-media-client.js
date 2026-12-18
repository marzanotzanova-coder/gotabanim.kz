/* The existing Supabase URL stays available until each Backblaze asset is verified. */
(function () {
  'use strict';
  const p = /^\/storage\/v1\/object\/(?:public\/|sign\/|authenticated\/)?(lesson-videos|slide-previews|animation-library|animation-previews)\/(.+)$/;
  const recent = new Map();
  function parse(raw) {
    try {
      const url = new URL(raw, location.href);
      if (url.origin !== new URL(SUPABASE_URL).origin) return null;
      const m = url.pathname.match(p);
      return m ? {bucket:m[1], path:decodeURIComponent(m[2])} : null;
    } catch { return null; }
  }
  async function ticket(raw) {
    const a = parse(raw);
    if (!a) return null;
    const id = a.bucket + '/' + a.path;
    const existing = recent.get(id);
    if (existing?.until > Date.now()) return existing.result;
    if(recent.size>500) recent.clear();
    const result = (async () => {
      try {
        const jwt=(await sb.auth.getSession()).data?.session?.access_token;
        if(!jwt) return null;
        for (let attempt=0; attempt<2; attempt++) {
          try {
            const r=await fetch('/api/lesson-media',{method:'POST',headers:{
              Authorization:'Bearer '+jwt,'Content-Type':'application/json'
            },body:JSON.stringify(a),signal:AbortSignal.timeout(attempt===0?6500:3500)});
            if (r.ok) {
              const j=await r.json();
              return typeof j?.url==='string' && /^\/api\/lesson-media\?ticket=[A-Za-z0-9_.-]+$/.test(j.url)?j.url:null;
            }
            // Denied or absent files are not transient. Supabase remains the safe fallback.
            if (r.status!==429 && r.status<500) return null;
          } catch (_) {}
          if (attempt===0) await new Promise(resolve=>setTimeout(resolve,250));
        }
        return null;
      } catch {return null}
    })();
    recent.set(id,{until:Date.now()+7*60*1000,result});
    if(!await result)recent.delete(id);
    return result;
  }
  async function assignImage(img) {
    const raw=img.dataset.b2Source;
    if(!raw || img.dataset.b2Started) return;
    img.dataset.b2Started='1';
    const source=await ticket(raw);
    if (!img.isConnected) return;
    if(source) img.addEventListener('error',()=>{img.src=raw;},{once:true});
    img.src=source || raw;
  }
  let observer;
  function watchImages(root) {
    if(!root)return;
    if(!observer && 'IntersectionObserver' in window) observer=new IntersectionObserver(entries=>{
      for(const e of entries) if(e.isIntersecting) {observer.unobserve(e.target); assignImage(e.target);}
    },{rootMargin:'240px',threshold:0});
    root.querySelectorAll('img[data-b2-source]').forEach(img=>{
      if(observer)observer.observe(img);else assignImage(img);
    });
  }
  const objectUrl=(bucket,path) => SUPABASE_URL+'/storage/v1/object/public/'+bucket+'/'+String(path).split('/').map(encodeURIComponent).join('/');
  window.GoTABMedia={parse,ticket,watchImages,objectUrl};
})();
