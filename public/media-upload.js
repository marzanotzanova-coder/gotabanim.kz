(() => {
  'use strict';
  const logicalUrl=(bucket,path)=>SUPABASE_URL+'/storage/v1/object/public/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/');
  async function upload(bucket,path,file) {
    try {
      const token=(await sb.auth.getSession()).data?.session?.access_token;
      if(!token) throw Error('Әкімші аккаунтына қайта кіріңіз.');
      const ticket=await fetch('/api/media-upload',{
        method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({bucket,path,size:file.size}),signal:AbortSignal.timeout(10000)
      });
      if(!ticket.ok) throw Error(ticket.status===400?'Бұл файл түрі не көлемі жарамсыз.':'Backblaze-ке жүктеу әзірге қолжетімсіз.');
      const {url,type}=await ticket.json(), target=new URL(url);
      if(target.protocol!=='https:'||!/^s3\.eu-central-\d{3}\.backblazeb2\.com$/.test(target.host)||!target.pathname.startsWith('/gotab-teacher-media-eu/uploads-v1/')) throw Error('Қойма сілтемесі жарамсыз.');
      const result=await fetch(target,{method:'PUT',body:file,headers:{'Content-Type':type},redirect:'error',credentials:'omit'});
      if(!result.ok) throw Error('Backblaze файлды қабылдамады. Қайталап көріңіз.');
      return {error:null,url:logicalUrl(bucket,path)};
    } catch(error) {return {error:{message:error.message},url:null};}
  }
  window.GoTABUpload={upload,logicalUrl};
})();
