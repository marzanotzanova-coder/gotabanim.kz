// Keep each teacher's last model and camera in this tab only.
(() => {
const storageKey = 'gotab:space-3d:q2:v1';
let initialView;
try { initialView = JSON.parse(sessionStorage.getItem(storageKey)); } catch {}
function saveView(view) {
  try { sessionStorage.setItem(storageKey, JSON.stringify(view)); } catch {}
}

(()=>{
 const root=document.getElementById('gt-structure'),q=k=>root.querySelector(k),space=q('.space'),canvas=q('.mesh'),sky=q('.ground'),ctx=canvas.getContext('2d'),target=q('.target'),hint=q('.status');
 const {cos,sin,PI,hypot,abs,min,max}=Math,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let W,H,midX,midY,size,dpr,n=4,opened=false,progress=0,yaw=-.49,pitch=.28,four=0,spin=false,selected=-1,hot=-1,drag=null,moved=false,pts=[],pairs=[],faces=[],screen=[],anim=0,prev=0,transition=1,old=[],origin=[],end=0;
 const types=[3,4,5,6,7,8,9],tabs=types.map(num=>{const b=document.createElement('button');b.textContent=num+'D';b.type='button';b.onclick=()=>change(num);q('.group').append(b);return b});
 root.querySelectorAll('button:not(.target)').forEach(b=>b.classList.add('cursor-interaction'));
 const fmt=i=>String(i).replace(/(\d)(?=(\d{3})+$)/g,'$1 ');
 function graph(){
  pts=[];pairs=[];faces=[];
  for(let i=0;i<2**n;i++){
   pts.push(Array.from({length:n},(_,j)=>i>>j&1?1:-1));
   for(let j=0;j<n;j++)if(!(i>>j&1)){
    pairs.push([i,i+(1<<j),j]);
    if(n<=5)for(let k=j+1;k<n;k++)if(!(i>>k&1))faces.push([i,i+(1<<j),i+(1<<j)+(1<<k),i+(1<<k)]);
   }
  }
 }
 function meta(){
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',types[i]===n));
  const title=n===3?'Куб':n===4?'Тессеракт':n+'D гиперкуб';
  q('h2').textContent=title;q('.tag').textContent=n===3?'3D  ·  ГЕОМЕТРИЯ':n+'D  →  3D ПРОЕКЦИЯ';
  q('.vertices').textContent=fmt(pts.length);q('.edges').textContent=fmt(pairs.length);
  q('.details span').textContent=opened?'Бетін көрсету':'Қаңқаны ашу';q('.details').setAttribute('aria-pressed',opened);
  q('.play span').textContent=spin?'Тоқтату':'Айналдыру';q('.play').setAttribute('aria-pressed',spin);
  hint.textContent=selected<0?'Сүйреп айналдыр  ·  Нүктені таңда':'№'+(selected+1)+' төбе  ·  '+n+' көршілес төбе';
  canvas.setAttribute('aria-label',title+' · '+pts.length+' төбе, '+pairs.length+' қыр. '+(opened?'Қаңқасы ашық.':'Мөлдір жақтар.'));
 }
 function save(){saveView({modelContent:{n,opened,selected},privateContent:{yaw,pitch,four}})}
 function restore(s){
  let a=s?.modelContent,b=s?.privateContent;if(!types.includes(a?.n))return;
  n=a.n;graph();opened=!!a.opened;progress=+opened;selected=Number.isInteger(a.selected)&&a.selected>=0&&a.selected<pts.length?a.selected:-1;
  if([b?.yaw,b?.pitch,b?.four].every(Number.isFinite)){yaw=b.yaw;pitch=b.pitch;four=b.four}
  transition=1;hot=-1;spin=false;meta();draw()
 }
 function change(num){
  if(num===n)return;
  old=screen.slice();n=num;selected=hot=-1;four=0;yaw=-.49;pitch=.28;
  graph();origin=pts.map((p,i)=>old[i%old.length]);transition=reduce?1:0;meta();draw();schedule();save()
 }
 function toggle(){opened=!opened;selected=-1;hot=-1;meta();schedule();save()}
 function schedule(){if(!anim){prev=performance.now();anim=requestAnimationFrame(frame)}}
 function frame(t){
  anim=0;let dt=min(.05,max(.001,(t-prev)/1000));prev=t;
  if(spin){yaw+=dt*.28;if(n>3)four+=dt*.36}
  transition=reduce?1:min(1,transition+dt*1.45);
  progress=reduce?+opened:progress+Math.sign(+opened-progress)*min(abs(+opened-progress),dt*1.4);
  draw();if(spin||transition<1||progress!==+opened)schedule()
 }
 function glow(b,x,y,r,color){
  let g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');b.fillStyle=g;b.fillRect(x-r,y-r,r*2,r*2)
 }
 function resize(){
  W=space.clientWidth;H=space.clientHeight;if(!W||!H)return;
  const small=W<=680;midX=W*(small?.50:.64);midY=small?(H-46)*.5:H*.435;size=small?min(W*.43,(H-278)*.46):min(W*.303,H*.347);
  dpr=min(2.5,devicePixelRatio||1);
  for(let a of [canvas,sky]){a.width=W*dpr;a.height=H*dpr;a.getContext('2d').scale(dpr,dpr)}
  const b=sky.getContext('2d');b.fillStyle='#030713';b.fillRect(0,0,W,H);
  b.globalCompositeOperation='lighter';glow(b,midX,midY,size*1.87,'#082350');glow(b,midX-size*.48,midY+size*.3,size*1.1,'#081439');
  const floor=midY+size*.83;
  b.save();b.translate(midX,floor);b.scale(1,.165);glow(b,0,0,size*.91,'#045c9a50');b.restore();
  const fade=b.createLinearGradient(0,midY,0,H);fade.addColorStop(0,'#538cee00');fade.addColorStop(.48,'#5e9cff47');fade.addColorStop(1,'#507eff00');b.strokeStyle=fade;b.lineWidth=.62;
  b.beginPath();for(let i=-25;i<=25;i++){b.moveTo(midX+i*10,midY);b.lineTo(midX+i*135,H)}
  for(let i=0;i<22;i++){let y=midY+size*.164*1.154**i;b.moveTo(0,y);b.lineTo(W,y)}b.stroke();
  let seed=917;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<390;i++){b.fillStyle='rgba(126,192,255,'+(.045+.32*rnd())+')';let r=.45+rnd()**6;b.fillRect(W*rnd(),rnd()*H,r,r)}
  b.globalCompositeOperation='source-over';transition=1;draw()
 }
 function rot(a,i,j,t){const u=a[i],v=a[j];a[i]=u*cos(t)-v*sin(t);a[j]=u*sin(t)+v*cos(t)}
 function project(p,t){
  let a=p.slice();
  if(n>3){rot(a,0,3,four);rot(a,1,3,four*.63)}
  for(let k=n-1;k>=4;k--){
   rot(a,k%3,k,.13+.045*(k-4)+.12*sin(four*.31)+t*.19);
   rot(a,3,k,.18+.09*(k-4));
  }
  for(let k=n-1;k>=3;k--){
   const dist=k===3?3.22+(n-4)*.53+t*.8:8+(n-5)*1.7+(k-4)*1.2;
   const s=1/(1-a[k]/dist);
   for(let j=0;j<k;j++)a[j]*=s
  }
  rot(a,0,2,yaw);rot(a,1,2,pitch);return a
 }
 const mix=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x);
 function draw(){
  if(!W||!H)return;
  ctx.clearRect(0,0,W,H);let t=ease(progress),k=ease(transition),xyz=pts.map(p=>project(p,t));
  let radius=0;for(let [x,y,z] of xyz)radius=max(radius,hypot(x,y,z));
  const unit=size*(.95+.045*t)/radius;
  screen=xyz.map(([x,y,z],i)=>{
   z/=radius;const s=unit/(1-z*.135);let p=[midX+x*s,midY-y*s,z];
   return k===1||!origin[i]?p:p.map((a,j)=>mix(origin[i][j],a,k))
  });
  let pick=hot>=0?hot:selected;
  const near=new Set();if(pick>=0)for(let j=0;j<n;j++)near.add(pick^(1<<j));
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  if(faces.length&&t<1){
   let polys=faces.map(face=>[face,face.reduce((sum,i)=>sum+screen[i][2],0)/4]).sort((a,b)=>a[1]-b[1]);
   for(let [face,depth] of polys){
    const p=face.map(i=>screen[i]);let inner=n>3&&face.every(i=>!(i&8)),outer=n===3||face.every(i=>i&8);
    const g=ctx.createLinearGradient(p[0][0],p[0][1],p[2][0]+.0001,p[2][1]);
    g.addColorStop(0,inner?'#a58dff':outer?'#23dfff':'#2982ff');g.addColorStop(.55,inner?'#6256ed':outer?'#177ef2':'#215de3');g.addColorStop(1,inner?'#709fff':outer?'#02badd':'#87d7ff');
    ctx.globalAlpha=(1-t)*(pick>=0?.48:1)*(n===5?.046:(inner?.21:outer?.185:.075))*(1+depth*.56);
    ctx.beginPath();p.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fillStyle=g;ctx.fill()
   }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';
  const sorted=pairs.map(([a,b,d])=>[a,b,d,(screen[a][2]+screen[b][2])*.5]).sort((a,b)=>a[3]-b[3]);
  function segment(a,b,color,width,alpha){
   let u=screen[a],v=screen[b];ctx.globalAlpha=min(1,alpha);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.stroke()
  }
  for(let [a,b,d,z] of sorted){
   if(a===pick||b===pick)continue;
   const outer=d<3&&(n===3||a&8),inner=d<3&&n>3&&!(a&8);
   const color=outer?'#66e3ff':inner?'#aea1ff':'#5bafff';
   let opacity=(pick>=0?.24:1)*(n===9?.19:n===8?.29:n>5?.42:n===5?.59:.82)*(.84+z*.48)*(d>=3?.72+t*.28:1);
   if(n<=6)segment(a,b,inner?'#725aff':'#218aff',n<5?5:3,opacity*.18);
   segment(a,b,color,n===9?.64:n>5?.84:(outer?1.52:1.12),opacity)
  }
  if(pick>=0)for(let v of near){segment(pick,v,'#ff913f',6,.16);segment(pick,v,'#ffe3a2',1.7,.95)}
  let order=screen.map((p,i)=>i).sort((a,b)=>screen[a][2]-screen[b][2]);
  if(pick>=0){order.splice(order.indexOf(pick),1);order.push(pick)}
  for(let i of order){
   const [x,y,z]=screen[i],active=pick===i||near.has(i),inner=n>3&&!(i&8);
   let r=(n===9?1.13:n===8?1.4:n===7?1.75:n>=5?2.5:min(4.35,size*.023))*(1+.29*z);
   if(active)r=i===pick?5.3:3.8;
   ctx.globalAlpha=active?1:pick>=0?.34:.84+z*.15;
   glow(ctx,x,y,r*4.6,active?'#ffa441b0':inner?'#745aff99':'#19acffa8');
   ctx.fillStyle=active?'#ffca6e':inner?'#aeacff':'#77dfff';ctx.beginPath();ctx.arc(x,y,r*1.18,0,PI*2);ctx.fill();
   ctx.fillStyle='#f2ffff';ctx.beginPath();ctx.arc(x,y,r*.76,0,PI*2);ctx.fill()
  }
  if(pick>=0){let [x,y]=screen[pick];ctx.globalAlpha=1;ctx.strokeStyle='#ffd79c';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(x,y,10,0,2*PI);ctx.stroke()}
  ctx.restore()
 }
 function closest(e){const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;let result=-1,dist=e.pointerType==='touch'?20:11;screen.forEach(([u,v],i)=>{let d=hypot(x-u,y-v);if(d<dist){dist=d;result=i}});return result}
 target.onpointerdown=e=>{target.setPointerCapture(e.pointerId);moved=false;drag=[e.clientX,e.clientY,yaw,pitch,closest(e)];hot=-1;if(spin){spin=false;meta()}};
 target.onpointermove=e=>{
  if(!drag){if(e.pointerType==='mouse'){let i=closest(e);if(i!==hot){hot=i;draw()}}return}
  let x=e.clientX-drag[0],y=e.clientY-drag[1];if(hypot(x,y)>4)moved=true;
  if(moved){yaw=drag[2]-x*.011;pitch=drag[3]+y*.011;draw()}
 };
 target.onpointerleave=()=>{hot=-1;draw()};
 target.onpointercancel=()=>{drag=null;moved=false};
 target.onpointerup=()=>{if(!drag)return;let i=drag[4];drag=null;if(moved){save();return}if(i<0){toggle();return}selected=selected===i?-1:i;hot=-1;meta();draw();save()};
 target.onclick=e=>{if(e.detail===0)toggle()};
 target.onkeydown=e=>{let k=e.key;if(!k.startsWith('Arrow'))return;e.preventDefault();if(e.shiftKey){selected=(selected+(k==='ArrowLeft'||k==='ArrowUp'?-1:1)+pts.length)%pts.length;meta()}else{yaw+=k==='ArrowLeft'?.14:k==='ArrowRight'?-.14:0;pitch+=k==='ArrowUp'?-.14:k==='ArrowDown'?.14:0}draw();save()};
 q('.details').onclick=toggle;
 q('.play').onclick=()=>{spin=!spin;hot=-1;meta();if(spin)schedule();else save()};
 q('.home').onclick=()=>{spin=opened=false;progress=four=0;yaw=-.49;pitch=.28;transition=1;hot=selected=-1;meta();draw();save()};
 graph();meta();resize();restore(initialView);new ResizeObserver(resize).observe(space);
})();


(()=>{
 const root=document.getElementById('gq-space'),q=s=>root.querySelector(s),canvas=q('.gq-canvas'),ctx=canvas.getContext('2d'),stage=q('.gq-stage'),lab=q('.gq-lab'),bg=q('.gq-bg'),hit=q('.gq-hit'),range=q('input'),memo=q('.gq-note');
 const {min,max,abs,sin,cos,sqrt,atan2,hypot,PI,round}=Math,rad=PI/180,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const data=[
 ['Көбейту','Жай бөлшектерді көбейту','5.1.2.21','Төменгі үш қатар мен таңдалған бағандардың қиылысында неше ұяшық бар?','Баған саны',1,5,3,-.27,.33],
 ['Бөлу','Жай бөлшектерді бөлу','5.1.2.23','Бүтін дөңгелек 12 тең бөлікке бөлінді. Боялған бөлікке неше ширек сыяды?','Ширек саны',1,4,3,-.25,.83],
 ['Өрнек','Жақшаны ашу','6.2.1.9','Үш қатардың әрқайсысында x көк және 2 алтын текше бар. Барлық текшені екі тәсілмен сана.','Көк текшелер саны, x',1,6,4,-.42,.34],
 ['Есеп','Периметр өрнегі','6.5.2.4','Бақшаның ені x м, ұзындығы одан 3 м артық. Оны қоршау үшін қанша метр тор керек?','Ені, x',2,8,5,-.39,.78],
 ['Алгебра','Жиілік алқабы','7.3.3.6','Оқушылардың бақылау жұмысынан алған бағалары көрсетілген. «4» алғандар санын өзгерт.','«4» алғандар саны',1,10,7,-.19,.15],
 ['Геометрия','Теңбүйірлі үшбұрыш','7.1.1.23','AB = AC, ал BC = 8. A төбесінен жүргізілген биіктік табанды қалай бөледі?','AD биіктігі',2,8,6,-.28,.16],
 ['Алгебра','Квадрат теңдеуге келтіру','8.2.2.7','Тіктөртбұрыштың ұзындығы енінен 2 см артық. Ауданы белгілі болса, ені қандай?','Ауданы, см²',1,7,4,-.32,.38],
 ['Геометрия','Тікбұрышты үшбұрыш','8.1.3.6','Гипотенуза 10-ға тең. Сүйір бұрыш өзгергенде оған қарсы жатқан катет қалай өзгереді?','Сүйір бұрыш, α',1,3,2,-.21,.18],
 ['Алгебра','Кемімелі геометриялық прогрессия','9.2.3.8','Алғашқы бөлік бүтіннің жартысына тең. Әр келесі бөлік алдыңғысынан екі есе кіші. Қанша бөлігі қалды?','Қосылғыштар саны',1,8,5,-.34,.37],
 ['Геометрия','Ұқсас үшбұрыштар','9.1.4.17','Кіші үшбұрыштың ауданы 6. Қабырғаларды k есе ұзартсақ, аудан неше есе артады?','Ұқсастық коэффициенті, k',2,5,3,-.38,.27],
 ['Алгебра','Бернулли формуласы','10.3.2.7','Әділ монетаны үш рет лақтырғанда елтаңба дәл k рет түсуі үшін 8 жолдың нешеуі қолайлы?','Елтаңба саны, k',0,3,2,-.25,.08],
 ['Геометрия','Екі жазықтықтың бұрышы','10.3.4','Екі жазықтық ортақ түзу бойымен қиылысады. Бұрышты өзгертіп, оларды перпендикуляр ет.','Екіжақты бұрыш',15,90,60,-.58,.42],
 ['Алгебра','Иррационал теңсіздік','11.2.2.5','Көк қисықтың қай бөлігі алтын түзуден жоғары жатпайды? Шешімді x осінен қара.','Оң жақтағы сан, a',0,4,3,-.22,.16],
 ['Геометрия','Түзу мен жазықтық арасындағы бұрыш','11.4.5','AB = 4, BC = 3. Биіктік өзгергенде AC₁ диагоналі мен оның AC проекциясы арасындағы бұрыш қалай өзгереді?','CC₁ биіктігі',1,8,5,-.52,.37]
 ];
 let id=13,v=5,yaw=-.52,pitch=.37,spin=false,open=false,T=0,chosen=-1,hover=-1,drag=null,w=0,h=0,ox=0,oy=0,r=0,model=null,screen=[],raf=0,prev=0;
 const groups=[...root.querySelectorAll('.gq-options button')],grades=Array.from({length:7},(_,i)=>{let b=document.createElement('button');b.textContent=i+5;b.type='button';b.setAttribute('aria-label',(i+5)+'-сынып');b.onclick=()=>choose(2*i+(i<2?0:id%2));q('.gq-grades').append(b);return b});
 groups.forEach((b,i)=>b.onclick=()=>choose((id>>1)*2+i));
 root.querySelectorAll('button:not(.gq-hit)').forEach(b=>b.classList.add('cursor-interaction'));
 const cyan='#68deff',violet='#a39bff',gold='#ffc675',ice='#cfeeff',dim='#6986c2',mint='#57f1c7';
 const nice=x=>Number(x.toFixed(2)).toString().replace('.',','),frac=(a,b)=>'<span class="frac" aria-label="'+a+' бөлінген '+b+'"><span>'+a+'</span><span>'+b+'</span></span>',gcd=(a,b)=>b?gcd(b,a%b):a,reduced=(a,b)=>a%b===0?String(a/b):frac(a/gcd(a,b),b/gcd(a,b));
 function build(){
  let nodes=[],edges=[],faces=[],texts=[],out='',detail='',value=v,unit=1,angle=0;
  function node(x,y,z,label='',color=cyan,show=false,small=false){nodes.push({p:[x,y,z],label,color,show,small});return nodes.length-1}
  function edge(a,b,col=cyan,width=1.5,dash=false,aux=false){edges.push({a,b,col,width,dash,aux})}
  function face(list,col=cyan,opacity=.22){faces.push({list,col,opacity})}
  function loop(list,col=cyan,width=1.55){list.forEach((a,i)=>edge(a,list[(i+1)%list.length],col,width))}
  function plate(L,col=cyan,opacity=.22){face(L,col,opacity);loop(L,col)}
  function text(p,s,col=ice){texts.push({p,s,col})}
  function block(x,y,z,dx,dy,dz,col=cyan,label='',opacity=.17){
   let a=[];for(let k of [0,1])for(let [i,j] of [[0,0],[1,0],[1,1],[0,1]])a.push(node(x+dx*i,y+dy*j,z+dz*k,label,col,false,true));
   for(let j=0;j<4;j++){let k=(j+1)%4;face([a[j],a[k],a[k+4],a[j+4]],col,opacity*.68);edge(a[j],a[j+4],col,.95)}
   for(let side of [a.slice(0,4),a.slice(4)]){face(side,col,opacity);loop(side,col,1.12)}
   return a
  }
  function prism(p,col=cyan,d=.32){
   const a=p.map(([x,y,s])=>node(x,y,d/2,s,col,true)),b=p.map(([x,y,s])=>node(x,y,-d/2,s+'′',violet));
   plate(a,col,.29);plate(b,violet,.1);a.forEach((u,i)=>{let j=(i+1)%a.length;edge(u,b[i],violet);face([u,a[j],b[j],b[i]],violet,.17)});return a
  }
  function arc(o,r,a,u=[1,0,0],z=[0,1,0]){
   let last=null;for(let i=0;i<=30;i++){let p=o.map((x,j)=>x+r*(u[j]*cos(i*a/30)+z[j]*sin(i*a/30)));let b=node(...p,'',gold,false,true);if(i)edge(last,b,gold,2.5);last=b}
  }
  function corner(o,x,y,s=.22){const p=(i,j)=>node(...o.map((v,k)=>v+s*(i*x[k]+j*y[k])),'',ice,false,true);let mid=p(1,1);edge(p(1,0),mid,ice);edge(mid,p(0,1),ice)}
  if(id===0){
   for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    let on=i<v&&j<3,col=on?gold:j<3?cyan:i<v?violet:dim;
    block(i-2.48,j-1.98,-.26+(on?.47*T:0),.96,.96,.52,col,'Жол '+(j+1)+' · Баған '+(i+1),on?.42:.13)
   }
   out=frac(3,4)+' × '+frac(v,5)+' = '+reduced(3*v,20);detail='Барлығы 20 ұяшық. Алтын түстісі — '+3*v+'.';
  }else if(id===1){
   for(let i=0;i<12;i++){
    let group=Math.floor(i/3),a=i*PI/6,b=(i+1)*PI/6,off=.02+.17*T,t=PI/4+group*PI/2,dx=off*cos(t),dz=off*sin(t),col=group<v?[cyan,gold,violet,mint][group]:dim;
    let layers=[];for(let y of [-.15,.15]){
     let list=[node(dx,y,dz,'Орталық',col)];for(let j=0;j<=8;j++){let phi=a+(b-a)*j/8;list.push(node(dx+cos(phi),y,dz+sin(phi),(j===0||j===8)?(i+1)+'-бөлік':'',col,false,j>0&&j<8))}
     face(list,col,group<v?.34:.05);loop(list,col,1.05);layers.push(list)
    }
    for(let j=0;j<10;j++){let k=(j+1)%10;face([layers[0][j],layers[0][k],layers[1][k],layers[1][j]],col,.16);if([0,1,9].includes(j))edge(layers[0][j],layers[1][j],col)}
   }
   out=frac(3*v,12)+' ÷ '+frac(1,4)+' = '+v;detail='Бір ширек 12 бөліктің үшеуінен тұрады.';
  }else if(id===2){
   for(let i=0;i<v+2;i++)for(let j=0;j<3;j++)block(i-(v+2)/2+(i>=v?.48*T:0),j-1.5,-.5,.92,.92,.92,i>=v?gold:cyan,(j+1)+'-қатар · '+(i+1)+'-текше',.3);
   out='3(x + 2) = 3x + 6';detail=3*v+' + 6 = '+(3*v+6)+' текше';
  }else if(id===3){
   let a=(v+3)/2,b=v/2;block(-a,-.22,-b,2*a,.22,2*b,mint,'Бақша',.1);
   const p=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z],i)=>node(x,.5,z,'ABCD'[i],ice,true));
   for(let i=0;i<4;i++){let j=(i+1)%4,u=nodes[p[i]].p,b=nodes[p[j]].p,c=i%2?gold:cyan;edge(p[i],p[j],c,3);edge(p[i],node(u[0],0,u[2],'',c),c,2);
    for(let k=1;k<(i%2?v:v+3);k++){let t=k/(i%2?v:v+3),x=u[0]+(b[0]-u[0])*t,z=u[2]+(b[2]-u[2])*t;edge(node(x,0,z,'',c,false,true),node(x,.5,z,'',c,false,true),c,1.1)}
   }
   text([0,.55,b+.5],(v+3)+' м',cyan);text([a+.6,.52,0],v+' м',gold);out='P = 4x + 6';detail='P = 2 · ('+v+' + '+(v+3)+') = '+(4*v+6)+' м';value=v+' м';
  }else if(id===4){
   let last;[2,5,v,4].forEach((f,i)=>{
    let x=(i-1.5)*2.1;block(x-.64,-3,-.64,1.28,.7*f,1.28,i===2?gold:cyan,(i+2)+' бағасы · '+f+' оқушы',.19);
    let top=node(x,-3+.7*f,.7,String(f),gold,true);if(i)edge(last,top,gold,2.7);last=top;text([x,-3.55,.74],String(i+2),ice)
   });
   out='n = '+(11+v);detail='«4» бағасының үлесі ≈ '+nice(v*100/(11+v))+'%';text([0,-4.25,.75],'Баға',ice);text([0,4.5,.68],'Оқушы саны',ice);
  }else if(id===5){
   let [a,b,c]=prism([[0,v/2,'A'],[-4,-v/2,'B'],[4,-v/2,'C']],cyan,.65);
   let d=node(0,-v/2,.325,'D',gold,true);edge(a,d,gold,2.6);face([a,d,c],gold,.25);corner([0,-v/2,.325],[1,0,0],[0,1,0],.37);
   for(let s of [-1,1]){text([s*2,-v/2-.45,.33],'4',ice);let x=2*s,y=0,L=hypot(4,v);edge(node(x-.25*v/L,y-.25*s*4/L,.34,'',ice,false,true),node(x+.25*v/L,y+.25*s*4/L,.34,'',ice,false,true),ice,2)}
   out='BD = DC = 4';detail='AB = AC '+(v===3?'= ':'≈ ')+nice(hypot(v,4));
  }else if(id===6){
   let x=v+1,A=x*(x+2);value=A;let a=(x+2)/2,b=x/2;
   block(-a,-b,-.45,x,x,.9,cyan,'Квадрат',.31);block(-a+x+.28*T,-b,-.45,2,x,.9,gold,'Қосымша жолақ',.32);
   text([-1,0,.52],'x²',ice);text([a-1+.28*T,0,.52],'2x',gold);text([0,-b-.6,.48],(x+2)+' см',ice);
   out='x² + 2x = '+A;detail='Ені '+x+' см. Теріс түбір '+('−'+(x+2))+' жарамсыз.';
  }else if(id===7){
   angle=[30,45,60][v-1];value=angle+'°';let a=10*cos(angle*rad),b=10*sin(angle*rad),[A,B,C]=prism([[-a/2,-b/2,'A'],[a/2,b/2,'B'],[a/2,-b/2,'C']],cyan,.65);
   edge(B,C,gold,3);arc([-a/2,-b/2,.34],1.45,angle*rad);corner([a/2,-b/2,.34],[-1,0,0],[0,1,0],.52);
   text([-.35,.52,.36],'10');text([-a/2+2.18*cos(angle*rad/2),-b/2+2.18*sin(angle*rad/2),.36],'α',gold);
   out='BC = 10 sin α';detail='BC = '+['5','5√2','5√3'][v-1]+'  ·  AC = '+['5√3','5√2','5'][v-1];
  }else if(id===8){
   let x=-2,y=-2,a=4,b=4;
   for(let j=1;j<=v;j++){if(j%2)a/=2;else b/=2;
    block(x+.012,y+.012,.13*T*j,a-.024,b-.024,.24,[cyan,violet,gold,mint][(j-1)%4],'1 / '+(2**j),.34);
    if(j%2)x+=a;else y+=b}
   block(x,y,0,a,b,.24,dim,'Қалдық',.04);
   out='S'+('₀₁₂₃₄₅₆₇₈'[v])+' = '+frac(2**v-1,2**v);detail='Қалдық 1/'+2**v+'  ·  Шексіз қосынды 1-ге тең.';
  }else if(id===9){
   let tri=(s,z,c,suffix)=>{let p=[[-2,-1.5],[2,-1.5],[-2,1.5]].map(([x,y],j)=>node(x*s,y*s,z,'ABC'[j]+suffix,c,true));plate(p,c,.27);return p};
   let p=tri(1,0,cyan,'′'),b=tri(1/v,.95+T*.65,gold,'');p.forEach((u,i)=>edge(u,b[i],violet,1.2,true));out='S₂ / S₁ = '+v+'² = '+v*v;detail='S₁ = 6  ·  S₂ = '+6*v*v;
  }else if(id===10){
   const path=(i,j)=>[j-1.5,((2**j-1)/2-i)*.51,(j===0?0:(i%2?1:-1)*(.18+.14*T))];
   let levels=[[node(...path(0,0),'Бастау',ice)]];
   for(let j=1;j<=3;j++){let cur=[];for(let i=0;i<2**j;i++){let s=i.toString(2).padStart(j,'0'),k=s.split('1').length-1,win=k<=v&&k+3-j>=v,col=win?gold:cyan;
    let p=node(...path(i,j),s.replaceAll('1','Е').replaceAll('0','С'),col,j===3);edge(levels[j-1][i>>1],p,col,win?2.7:1.2);cur.push(p)}levels.push(cur)}
   out='P(X = '+v+') = '+frac([1,3,3,1][v],8);detail='Е — елтаңба, С — сан. Әр жолдың ықтималдығы ⅛.';
  }else if(id===11){
   angle=v*rad;value=v+'°';let d=[cos(angle),sin(angle),0],a=node(0,0,-1.7,'A',ice,true),b=node(0,0,1.7,'B',ice,true);
   for(let [dir,col] of [[[1,0,0],cyan],[d,violet]]){
    const points=[[-2,-1.7],[2,-1.7],[2,1.7],[-2,1.7]].map(([x,z])=>node(x*dir[0],x*dir[1],z,dir===d?'β жазықтығы':'α жазықтығы',col));plate(points,col,.29);
    edge(b,node(1.65*dir[0],1.65*dir[1],1.7,dir===d?'Bβ':'Bα',gold),gold,2.2)
   }
   edge(a,b,ice,2.45);arc([0,0,1.7],.85,angle);if(v===90)corner([0,0,1.71],[1,0,0],[0,1,0],.28);
   out='φ = '+v+'°';detail=v===90?'α ⟂ β  ·  Жазықтықтар перпендикуляр.':'90°-қа дейін '+(90-v)+'° қалды.';
   text([-1.64,0,-1.15],'α',cyan);text([1.64*d[0],1.64*d[1],-1.15],'β',violet);
  }else if(id===12){
   let point=(x,y,z=0)=>[x*.32-2.56,y-2,z],p=(x,y,s,col=ice)=>node(...point(x,y),s,col,!!s&&!s.startsWith('a ='),!s);
   for(let y=0;y<=4;y++){edge(p(0,y,''),p(16,y,''),dim,.7);if(y)text(point(-.9,y),String(y))}
   for(let x of [0,4,8,12,16]){edge(p(x,0,''),p(x,4,''),dim,.7);text(point(x,-.34),String(x))}
   edge(p(0,0,''),p(17,0,'x'),ice);edge(p(0,0,''),p(0,4.6,'y'),ice);
   let last;for(let i=0;i<=80;i++){let y=i/20,x=y*y,nd=p(x,y,'',cyan);if(i){edge(last,nd,cyan,2.8);if(y<=v)face([last,nd,p(x,0,''),p(((i-1)/20)**2,0,'')],cyan,.27)}last=nd}
   edge(p(0,v,'a = '+v),p(16,v,''),gold,2.4);let u=p(v*v,v,'('+v*v+'; '+v+')',gold),l=p(v*v,0,'',mint);edge(u,l,gold,1.5,true);edge(p(0,0,''),l,mint,4);out='√x ≤ '+v;detail=v?'Шешімі  x ∈ [0; '+v*v+']':'Шешімі  x = 0';
  }else{
   let up=v/2,lo=-up;
   const points=[];for(let y of [lo,up])for(let [i,[x,z]] of [[-2,1.5],[2,1.5],[2,-1.5],[-2,-1.5]].entries())points.push(node(x,y,z,'ABCD'[i]+(y===up?'₁':''),y===up?violet:cyan,true));
   plate(points.slice(0,4),cyan,.32);plate(points.slice(4),violet,.14);
   for(let i=0;i<4;i++){let k=(i+1)%4;edge(i,i+4,i===2?gold:cyan,1.65);face([i,k,k+4,i+4],cyan,.105)}
   face([0,2,6],gold,.23+.2*T);edge(0,6,gold,3);edge(0,2,mint,2.45,true);edge(1,7,violet,1.4,true,true);edge(3,5,violet,1.4,true,true);edge(2,4,violet,1.4,true,true);
   angle=atan2(v,5);arc([-2,lo,1.5],1.2,angle,[.8,0,-.6]);corner([2,lo,-1.5],[-.8,0,.6],[0,1,0],.32);
   text([-2+1.34*cos(angle/2),lo+1.68*sin(angle/2),1.5-1.008*cos(angle/2)],'α',gold);
   out='tan α = '+v+' / 5';detail='AC = 5  ·  α '+(v===5?'= ':'≈ ')+nice(angle/rad)+'°';
  }
  let mins=[0,1,2].map(k=>min(...nodes.map(x=>x.p[k]))),maxs=[0,1,2].map(k=>max(...nodes.map(x=>x.p[k]))),center=mins.map((x,i)=>(x+maxs[i])/2);
  unit=max(...nodes.map(a=>hypot(...a.p.map((x,j)=>x-center[j]))));
  return {nodes,edges,faces,texts,center,unit,out,detail,value}
 }

 function glow(b,x,y,r,c){let g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');b.fillStyle=g;b.fillRect(x-r,y-r,2*r,2*r)}
 function resize(){
  if(!stage.clientWidth||!stage.clientHeight)return;
  w=stage.clientWidth;h=stage.clientHeight;ox=w*.5;oy=(h-34)*.5;r=min(w*.425,(h-45)*.445);
  const d=min(devicePixelRatio||1,2.5),W=lab.clientWidth,H=lab.clientHeight;
  for(let [a,x,y] of [[canvas,w,h],[bg,W,H]]){a.width=x*d;a.height=y*d;a.getContext('2d').scale(d,d)}
  const b=bg.getContext('2d'),X=stage.offsetLeft+ox,Y=stage.offsetTop+oy;
  b.fillStyle='#030713';b.fillRect(0,0,W,H);b.globalCompositeOperation='lighter';
  glow(b,X,Y,2.1*r,'#082959');glow(b,X+r*.64,Y-r*.37,r*1.3,'#231445');glow(b,X-r*.36,Y+r*.41,r*1.2,'#043147');
  let a=177;const random=()=>(a=a*16807%2147483647)/2147483647;
  for(let i=0;i<660;i++){let x=random()*W,y=random()*H,t=.37+random()**5;b.fillStyle='rgba(163,210,255,'+(.05+random()*.43)+')';b.fillRect(x,y,t,t)}
  const g=b.createLinearGradient(0,Y,0,Y+1.38*r);g.addColorStop(0,'#4d92fd00');g.addColorStop(.59,'#5a98fb4a');g.addColorStop(1,'#6080fd00');b.strokeStyle=g;b.lineWidth=.65;
  b.beginPath();for(let i=-26;i<=26;i++){b.moveTo(X+i*8,Y);b.lineTo(X+i*84,Y+1.45*r)}
  for(let i=0;i<18;i++){let y=Y+r*.125*1.156**i;b.moveTo(0,y);b.lineTo(W,y)}b.stroke();
  if(W>690){let g=b.createLinearGradient(0,0,W,0);g.addColorStop(0,'#030713e0');g.addColorStop(.32,'#030713cc');g.addColorStop(.51,'#03071300');b.globalCompositeOperation='source-over';b.fillStyle=g;b.fillRect(0,0,W,H)}
  draw()
 }
 function draw(){
  if(!model||!w)return;
  const {nodes,edges,faces,texts,center,unit}=model,t=T*T*(3-2*T),pick=hover>=0?hover:chosen;
  const cs=cos(yaw),sn=sin(yaw),cp=cos(pitch),sp=sin(pitch);
  const project=p=>{
   const x=(p[0]-center[0])/unit,y=(p[1]-center[1])/unit,z=(p[2]-center[2])/unit;
   let a=x*cs+z*sn,b=z*cs-x*sn,d=b*cp+y*sp,m=r*(1+.045*t)/(1-d*.104);
   return [ox+a*m,oy+(b*sp-y*cp)*m,d]
  };
  screen=nodes.map(a=>project(a.p));
  const related=new Set();if(pick>=0)for(let e of edges)if(e.a===pick||e.b===pick)related.add(e.a===pick?e.b:e.a);
  let c=ctx;c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round';
  c.save();let order=faces.map(a=>[a,a.list.reduce((s,k)=>s+screen[k][2],0)/a.list.length]).sort((a,b)=>a[1]-b[1]);
  for(let [face,z] of order){
   let L=face.list.map(i=>screen[i]),a=L[0],b=L[2];let g=c.createLinearGradient(a[0],a[1],b[0]+.001,b[1]);g.addColorStop(0,face.col);g.addColorStop(.61,face.col===gold?'#d9852e':'#2259d9');g.addColorStop(1,face.col);
   c.globalAlpha=min(1,(1-.94*t)*(pick>=0?.49:1)*face.opacity*(1+z*.28));c.fillStyle=g;c.beginPath();for(let p of L)c.lineTo(p[0],p[1]);c.closePath();c.fill()
  }
  let sorted=edges.map(e=>[e,(screen[e.a][2]+screen[e.b][2])*.5]).sort((a,b)=>a[1]-b[1]);
  const stroke=(e,col,wd,alpha)=>{
   let a=screen[e.a],b=screen[e.b];c.globalAlpha=min(1,alpha);c.strokeStyle=col;c.lineWidth=wd;c.setLineDash(e.dash?[5,5]:[]);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
  };
  c.globalCompositeOperation='lighter';
  for(let [e,z] of sorted){
   if(e.a===pick||e.b===pick)continue;const bright=e.col===gold||e.col===mint;
   const alpha=(e.aux?t:1)*(pick>=0?.3:1)*(bright?.99:.7+z*.28)*(e.col===dim?.55:1);
   stroke(e,e.col,e.width*3.4,alpha*.115);stroke(e,e.col,e.width,alpha)
  }
  for(let [e] of sorted)if(e.a===pick||e.b===pick){stroke(e,gold,6,.22);stroke(e,gold,2.25,1)}
  c.setLineDash([]);
  for(let i=0;i<nodes.length;i++){
   let p=nodes[i],a=screen[i],active=i===pick||related.has(i);
   if(p.small&&!p.label&&!active)continue;
   const R=active?4.5:(p.small?1.65:3.9)*(.94+.21*a[2]),color=active?gold:p.color;
   c.globalAlpha=pick!==-1&&!active?.42:.92;
   glow(c,a[0],a[1],R*4.5,color+'88');c.fillStyle=color;c.beginPath();c.arc(a[0],a[1],R*1.15,0,2*PI);c.fill();c.fillStyle=ice;c.beginPath();c.arc(a[0],a[1],R*.65,0,2*PI);c.fill()
  }
  c.restore();
  let occupied=[];
  function label(a,str,col,offset){
   const font=w<395?12:14;c.font='500 '+font+'px -apple-system,Arial,sans-serif';c.textBaseline='middle';c.textAlign='center';
   let width=c.measureText(str).width/2+3;
   const sx=a[0]>ox?1:-1,sy=a[1]>oy?1:-1;
   for(let [dx,dy] of offset?[[sx*(width+5),sy*7],[0,sy*15],[-sx*(width+5),-sy*7],[0,-sy*15]]:[[0,0],[0,-14],[0,14]]){
    let x=min(w-width-3,max(width+3,a[0]+dx)),y=min(h-42,max(10,a[1]+dy));
    if(occupied.some(p=>abs(x-p.x)<width+p.width&&abs(y-p.y)<font+2))continue;
    c.lineWidth=3.4;c.strokeStyle='#05152e';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y);occupied.push({x,y,width});break
   }
  }
  texts.forEach(a=>label(project(a.p),a.s,a.col,false));nodes.forEach((a,i)=>{if(a.show&&a.label)label(screen[i],a.label,i===pick||a.color===gold?gold:ice,true)});
  const msg=pick>=0&&nodes[pick]?nodes[pick].label:'Сүйреп айналдыр  ·  Нүктені таңда';
  if(memo.textContent!==msg)memo.textContent=msg
 }
 function update(){
  model=build();let d=data[id];
  grades.forEach((b,i)=>b.setAttribute('aria-pressed',i===(id>>1)));
  groups.forEach((b,i)=>{b.textContent=data[(id>>1)*2+i][0];b.setAttribute('aria-pressed',i===id%2)});
  q('.gq-code').textContent=((id>>1)+5)+'-сынып   ·   II тоқсан';q('.gq-head h2').textContent=d[1];q('.gq-desc').textContent=d[3];
  q('.gq-caption span').textContent=d[4];q('.gq-caption output').textContent=model.value;
  range.min=d[5];range.max=d[6];range.step=id===11?5:1;range.value=v;
  range.setAttribute('aria-valuetext',String(model.value));range.setAttribute('aria-label',d[4]);
  q('.gq-equation').innerHTML=model.out;q('.gq-detail').textContent=model.detail;
  q('.gq-index').textContent='Оқу мақсаты  ·  '+d[2]+(id>=10?'  ·  ЖМБ':'');
  canvas.setAttribute('aria-label',d[1]+'. '+model.detail);
  buttons();draw()
 }
 function buttons(){
  q('.gq-open').setAttribute('aria-pressed',open);q('.gq-open span').textContent=open?'Бетін көрсету':'Қаңқаны ашу';
  q('.gq-spin').setAttribute('aria-pressed',spin);q('.gq-spin span').textContent=spin?'Тоқтату':'Айналдыру'
 }
 function save(){saveView({modelContent:{id,v,open,grade:(id>>1)+5,topic:data[id][1]},privateContent:{yaw,pitch,chosen}})}
 function choose(i,remember=true){
  id=i;let d=data[id];v=d[7];yaw=d[8];pitch=d[9];open=spin=false;chosen=hover=-1;T=0;update();resize();if(remember)save()
 }
 function restore(s){
  let a=s?.modelContent,b=s?.privateContent;if(!Number.isInteger(a?.id)||!data[a.id])return;
  choose(a.id,false);let d=data[id];
  if(Number.isInteger(a.v)&&a.v>=d[5]&&a.v<=d[6])v=a.v;
  open=!!a.open;T=+open;
  if(Number.isFinite(b?.yaw)&&Number.isFinite(b?.pitch)){yaw=b.yaw;pitch=b.pitch}
  update();if(model.nodes[b?.chosen]?.label)chosen=b.chosen;draw()
 }
 function schedule(){if(!raf){prev=performance.now();raf=requestAnimationFrame(frame)}}
 function frame(tm){
  raf=0;let dt=min(.052,max(.001,(tm-prev)/1000));prev=tm;if(spin)yaw+=dt*.48;
  if(T!==+open){T=reduce?+open:T+Math.sign(+open-T)*min(abs(+open-T),dt*1.75);model=build()}
  draw();if(spin||T!==+open)schedule()
 }
 function toggle(){open=!open;chosen=hover=-1;buttons();schedule();save()}
 q('.gq-open').onclick=toggle;q('.gq-spin').onclick=()=>{spin=!spin;hover=-1;buttons();if(spin)schedule();else save()};
 q('.gq-reset').onclick=()=>choose(id);
 range.oninput=()=>{v=+range.value;chosen=hover=-1;update()};range.onchange=save;
 function near(e){
  let b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,dist=e.pointerType==='touch'?23:13,pick=-1;
  screen.forEach(([a,b],i)=>{let d=hypot(a-x,b-y);if(d<dist&&model.nodes[i].label){dist=d;pick=i}});return pick
 }
 hit.onpointerdown=e=>{hit.setPointerCapture(e.pointerId);spin=false;buttons();hover=-1;drag={x:e.clientX,y:e.clientY,yaw,pitch,i:near(e),moved:false}};
 hit.onpointermove=e=>{if(!drag){if(e.pointerType==='mouse'){let i=near(e);if(hover!==i){hover=i;draw()}}return}let x=e.clientX-drag.x,y=e.clientY-drag.y;if(hypot(x,y)>4)drag.moved=true;
 if(drag.moved){yaw=drag.yaw+x*.011;pitch=drag.pitch+y*.011;draw()}};
 hit.onpointerleave=()=>{hover=-1;draw()};hit.onpointercancel=()=>drag=null;
 hit.onpointerup=()=>{if(!drag)return;let {moved,i}=drag;drag=null;hover=-1;if(!moved){if(i<0){toggle();return}chosen=chosen===i?-1:i}draw();save()};
 hit.onclick=e=>{if(e.detail===0)toggle()};
 hit.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();spin=false;buttons();if(e.shiftKey){let list=model.nodes.map((a,i)=>a.label?i:-1).filter(i=>i>=0);if(list.length)chosen=list[(list.indexOf(chosen)+1)%list.length]}else{yaw+=e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0;pitch+=e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0}draw();save()};
 function bonus(){spin=false;buttons();q('.gq-main').hidden=true;q('.gq-bonus').hidden=false}q('.gq-extra').onclick=bonus;
 q('.gq-return').onclick=()=>{let b=q('.gq-bonus .play');if(b.getAttribute('aria-pressed')==='true')b.click();q('.gq-main').hidden=false;q('.gq-bonus').hidden=true;resize();save()};
 const requested = new URLSearchParams(location.search).get('lesson');
 if(requested !== null && /^(?:[0-9]|1[0-3])$/.test(requested)) {
   choose(Number(requested), false);
 } else {
   choose(13,false);restore(initialView);if(initialView?.modelContent?.n)bonus();
 }
 const obs=new ResizeObserver(resize);obs.observe(stage);obs.observe(lab);
})();

})();
