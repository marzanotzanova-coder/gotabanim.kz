// Immersive views for 3D Кеңістік. Positions are in world space, Y points up.
(() => {
'use strict';
const modal=document.getElementById('math-world');
const find=s=>modal.querySelector(s),key=k=>find('[data-action="'+k+'"]');
const canvas=find('canvas'),ctx=canvas.getContext('2d'),map=find('.mw-list');
const {PI,sin,cos,sqrt,hypot,abs,min,max,atan2}=Math,tau=2*PI;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((n,i)=>mix(n,b[i],t));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const angle=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t;
const diff=(p,q)=>p.map((v,i)=>v-q[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

const origin=[0,0,0],gold='#ffc773',white='#eaffff',mint='#61ffcb';
const worlds={
 cube:['Куб','#70eeff','d = a√3'],
 pyramid:['Пирамида','#ffcc84','V = Sₜ · h / 3'],
 sphere:['Шар','#71fbd6','V = 4πR³ / 3'],
 hyper:['Гиперкуб','#baacff','4D → 3D   ·   16 төбе, 32 қыр'],
 infinity:['Шексіздік','#87baff','1/2 + 1/4 + 1/8 + … = 1'],
 parabola:['Парабола','#ffacd9','y = x²'],
 fractions:['Бөлшектер','#ffcf83','1/8 × 8 = 1'],
 waves:['Тригонометрия','#6ff6ef','y = sin x'],
 cone:['Конус','#9cadff','V = πr²h / 3']
};
const order=Object.keys(worlds);
let lesson,world,scene,width,height,focal,view,clock,elapsed,frame,last,entry;
let moving,journey,selected,film,drag,gyro,gyrotimer,baseline,audio,restoreFocus;
let hits=[],visiblePortal,aim,side,up,fade=0;
const stars=[];
let seed=7452;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
for(let i=0;i<1660;i++){
 const a=tau*random(),b=2*random()-1,k=sqrt(1-b*b);
 stars.push({p:[k*cos(a),b,k*sin(a)],r:.4+random()**7*1.55});
}
const inks=['#ff799e','#ffc358','#61ffc3','#ba96ff','#82acff','#fc99fb','#fff174','#41e1ff','#ff9552','#e7a5ff','#32ffa2','#a09fff','#ffaece','#9aef66','#ff8775','#6fceff'];
let building=null,traceStart=0,labels=[],tour=null;
function makeScene(name){
 const points=[],lines=[],panes=[],stops=[];
 let phase=0;
 const stage=n=>{phase=n};
 const site=(id,label,coords)=>stops.push({id,label,coords:coords||points[id],phase});
 let [title,color,formula]=worlds[name]||[lesson.title,'#88ebff',''];
 let gate=[0,0,-3],home=[.38,.22,1.45],eye=[6,4.8,12];
 function point(p){return points.push(p)-1}
 function stop(p,label,coords){
  const id=point(p);site(id,label,coords);return id;
 }
 function line(a,b,c=color,w=1,lit=false){lines.push({a,b,c,w,lit,phase})}
 function segment(p,q,...style){line(point(p),point(q),...style)}
 function face(ids,c=color,alpha=.065){panes.push({ids,c,alpha,phase})}
 function closed(ids,...style){ids.forEach((a,i)=>line(a,ids[(i+1)%ids.length],...style))}
 function chain(n,fn,...style){
  let prev=point(fn(0));for(let i=1;i<=n;i++){const next=point(fn(i/n));line(prev,next,...style);prev=next}
 }
 function grid(p,q,s,n=8){
  const t=s.map((x,i)=>x+q[i]-p[i]);
  for(let i=1;i<n;i++){
   segment(blend(p,q,i/n),blend(s,t,i/n),color,.25);
   segment(blend(p,s,i/n),blend(q,t,i/n),color,.25);
  }
 }
 if(name==='cube'||name==='box'||name==='pyramid'||name==='hyper'){
  const hyper=name==='hyper',pyramid=name==='pyramid',box=name==='box';
  const size=box?[4,lesson.v,3]:name==='cube'?[2,2,2]:[6,6,6],scale=6/max(...size);
  const [x,y,z]=size.map(n=>n*scale*.5);
  if(box){title='Параллелепипед';formula='AC₁ = √(4² + 3² + '+lesson.v+'²)'}
  const base=[[-x,-y,z],[x,-y,z],[x,-y,-z],[-x,-y,-z]];
  gate=[0,-y*.15,pyramid?-z*.56:-z];home=[x*.08,-y*.13,z*.47];
  const floor=base.map((p,i)=>stop(p,'ABCD'[i],[i===1||i===2?size[0]:0,0,i>=2?size[2]:0]));
  closed(floor,color,2,true);grid(base[0],base[1],base[3]);face(floor,color,.13);
  stage(1);
  if(pyramid){
   const top=stop([0,y,0],'S',[3,6,3]);
   floor.forEach((a,i)=>{
    const b=floor[(i+1)%4];line(a,top,color,2,true);face([a,b,top],i%2?mint:color);
    for(let j=1;j<=7;j++)segment(blend(points[a],points[top],j/8),blend(points[b],points[top],j/8),color,.39);
   });
   stage(2);segment([0,-y,0],points[top],gold,1.7,true);
   line(floor[0],floor[2],mint);line(floor[1],floor[3],mint);
  }else{
   const roof=base.map(([u,,w],i)=>stop([u,y,w],'ABCD'[i]+'₁',[i===1||i===2?size[0]:0,size[1],i>=2?size[2]:0]));
   floor.forEach((a,i)=>line(a,roof[i],color,2,true));
   if(!hyper)stage(2);
   closed(roof,color,2,true);face(roof);grid(points[roof[0]],points[roof[1]],points[roof[3]]);
   floor.forEach((a,i)=>{
    const next=(i+1)%4;
    face([a,floor[next],roof[next],roof[i]],i%2?color:'#8598ff');
    grid(points[a],points[floor[next]],points[roof[i]]);
    if(!hyper)line(a,roof[(i+2)%4],i===0?gold:'#abafff',i===0?1.8:.92,true);
   });
   if(hyper){
    const outer=[...floor,...roof],inside=outer.map(a=>point(points[a].map(x=>x*.52)));
    stage(2);
    outer.forEach((a,i)=>{line(a,inside[i],gold,1.2,true);site(inside[i],stops[i].label+'′')});
    for(let i=0;i<8;i++){
     line(inside[i],inside[(i&4)+(i+1)%4],mint,1.8,true);
     if(i<4)line(inside[i],inside[i+4],mint,1.8,true);
    }
    // Project two parallel cubes joined in the fourth dimension.
    home=[.2,-.1,1.16];gate=[0,0,-1.6];
   }
  }
 }else if(name==='sphere'||name==='cone'){
  const cone=name==='cone',r=cone?4:5;
  stage(0);
  const baseY=cone?-4:0;
  chain(64,t=>[r*cos(t*tau),baseY,r*sin(t*tau)],gold,1.8,true);
  stage(1);
  for(let j=0;j<24;j++){
   const a=tau*j/24;
   if(cone)segment([0,4,0],[r*cos(a),-4,r*sin(a)],color,j%3?.65:1.6,j%3===0);
   else chain(36,t=>[r*sin(PI*t)*cos(a),r*cos(PI*t),r*sin(PI*t)*sin(a)],color,j%3?.48:1.2,j%4===0);
  }
  stage(2);
  for(let j=-8;j<=8;j++){
   if(j===(cone?-8:0))continue;
   const a=j*PI/18,R=cone?r*(8-j)/16:r*cos(a),Y=cone?4-(8-j)/2:r*sin(a);
   chain(64,t=>[R*cos(t*tau),Y,R*sin(t*tau)],j===0?gold:color,j===0?2:.62,j===0);
  }
  if(cone){
   stage(1);stop([0,4,0],'A',[0,8,0]);stage(0);stop([0,-4,0],'O',origin);stop([r,-4,0],'B',[r,0,0]);
   stage(1);segment([0,4,0],[0,-4,0],gold,1.9,true);segment([r,-4,0],[0,-4,0],mint,2);
  }else{
   stage(0);stop(origin,'O');
   [[0,r,0],[r,0,0],[0,-r,0],[-r,0,0]].forEach((p,i)=>{
    stage(i%2?0:1);stop(p,'NESW'[i]);segment(origin,p,mint,1.25,true);
   });

  }
  stage(2);
  if(lesson.id===(cone?26:27)){
   const h=lesson.v,y=cone?h-4:h,R=cone?(8-h)/2:sqrt(25-h*h);
   formula=lesson.formula;
   const center=stop([0,y,0],'H',[0,h,0]);
   if(R){
    const section=Array.from({length:64},(_,i)=>point([R*cos(i*tau/64),y,R*sin(i*tau/64)]));
    closed(section,gold,2.3,true);face(section,gold,.15);line(center,section[0],gold,2);
   }
  }
  gate=[0,0,cone?-2:-4.9];
 }else if(name==='infinity'){
  for(let i=0;i<28;i++){
   stage(i===0?0:i<5?1:2);
   const r=4.6*.91**i,z=3-8*(1-.89**i),a=i*.19;
   const ring=Array.from({length:8},(_,j)=>point([r*sin(a+j*PI/4),r*cos(a+j*PI/4),z]));
   if(i<7)site(ring[i%8],String(i+1));
   closed(ring,i%3?color:gold,1.5,i%4===0);
   if(i>0)ring.forEach(k=>line(k-8,k,color,.45));
  }
  gate=[0,0,-5];home=[0,0,1.2];
 }else if(name==='fractions'){
  if(lesson.id===15)formula=lesson.formula;
  for(let i=0;i<8;i++){
   stage(i===0?0:i<4?1:2);
   const c=lesson.id===15&&i>=lesson.v?'#657ba9':[color,mint,'#75aaff','#ba8dff'][i%4],y=-1.4+.21*i;
   const p=(t,r,h)=>[r*cos((i+.05+.9*t)*PI/4),y+h,r*sin((i+.05+.9*t)*PI/4)];
   const ring=[];
   for(let j=0;j<=12;j++)ring.push(point(p(j/12,4,0)));
   for(let j=12;j>=0;j--)ring.push(point(p(j/12,1.14,0)));
   closed(ring,c,1.35,true);face(ring,c,.27);stop(p(.5,3,0),String(i+1));stops[i].rim=ring;
   for(let j of [0,1])segment(p(j,4,0),p(j,4,-.5),c,1.6);
   chain(16,t=>p(t,4,-.5),c,1.2);
  }
  home=[0,1,1];gate=[0,.7,-4.5];
 }else if(name==='waves'||name==='parabola'){
  const wave=name==='waves',c=wave?0:lesson.id===21?lesson.v:0;
  if(c)formula+=' '+(c<0?'−':'+')+' '+abs(c);
  for(let j=0;j<18;j++){
   stage(j===0?0:j<5?1:2);
   const z=-j*1.55;
   chain(84,t=>{
    const x=(t-.5)*(wave?18:5);
    return [x*(wave?1:1.8),wave?1.55*sin(x+j*.45):(x*x+c)*.65-1.4,z];
   },j%4?color:gold,j%4?.98:2.2,j%4===0);
  }
  stage(0);
  const xs=wave?[-PI,-PI/2,0,PI/2,PI]:[-2,-1,0,1,2];
  xs.forEach((x,i)=>{
   const id=Math.round((x/(wave?18:5)+.5)*84);
   points[id][0]=x*(wave?1:1.8);
   points[id][1]=wave?1.55*sin(x):(x*x+c)*.65-1.4;
   site(id,'ABCDE'[i],[x,wave?sin(x):x*x+c,0]);
  });
  gate=[0,0,-8];home=[0,.45,5.8];
 }else if(lesson.id===9){
  // Place the two similar triangles on parallel planes about a common centroid.
  // Only their separation is illustrative. The corresponding edges keep ratio k.
  const k=lesson.v,depth=4.2;
  formula=lesson.formula;
  function triangle(offset,scale,z,c){
   const nodes=lesson.model.nodes.slice(offset,offset+3);
   const center=[0,1].map(j=>nodes.reduce((sum,n)=>sum+n.p[j],0)/3);
   const ids=nodes.map(({p,label})=>stop([(p[0]-center[0])*scale,(p[1]-center[1])*scale,z],label,p));
   closed(ids,c,2.2,true);face(ids,c,.14);
   return ids;
  }
  const far=triangle(0,1.5,-depth,color);
  stage(1);
  const nearEnd=triangle(3,1.5,depth,gold);
  stage(2);
  far.forEach((a,i)=>{
   const j=(i+1)%3;
   line(a,nearEnd[i],'#bca4ff',1.8,true);
   face([a,far[j],nearEnd[j],nearEnd[i]],i===1?'#a78aff':color,.065);
   for(let n=1;n<6;n++){
    const along=ids=>blend(points[ids[i]],points[ids[j]],n/6);
    segment(along(far),along(nearEnd),color,.3);
   }
  });
  for(let n=1;n<16;n++){
   const section=far.map((a,i)=>point(blend(points[a],points[nearEnd[i]],n/16)));
   closed(section,n%4?color:mint,n%4?.45:1);
  }
  home=[0,0,depth-5.5/k];
  gate=[3.2,2.4,-depth];
 }else{
  const m=lesson.model;
  formula=lesson.formula;
  m.nodes.forEach(n=>point(n.p.map((x,j)=>(x-m.center[j])*4.2/m.unit)));
  m.edges.forEach((e,i)=>{
   stage(lessonPhase(lesson.id,m,e,i));
   line(e.a,e.b,e.col,e.width*.85,i%11===0);
  });
  const latest=new Map();
  lines.forEach(l=>[l.a,l.b].forEach(v=>latest.set(v,max(l.phase,latest.get(v)||0))));
  m.faces.forEach(f=>{
   stage(max(...f.list.map(id=>latest.get(id)||0)));face(f.list,f.col,f.opacity*.68);
  });
  m.nodes.forEach((n,id)=>{
   if(n.show&&n.label&&n.label.length<=3&&stops.length<10){
    const label=lesson.id===4?String(stops.length+2):n.label;
    if(!stops.some(s=>s.label===label))site(id,label,n.p);
   }
  });
  if(lesson.id===20){site(0,'O');site(1,'A')}
  if(lesson.id===16){
   for(const label of ['Сол жақ','Оң жақ'])site(m.nodes.findIndex(n=>n.label===label),label==='Сол жақ'?'L':'R');
  }
  if(!stops.length){
   const pool=[...new Set(lines.flatMap(l=>[l.a,l.b]))];
   for(let i=0;i<min(6,pool.length);i++)site(pool[Math.floor(i*pool.length/6)],'ABCDEF'[i]);
  }
  home=[.3,.52,5.1];gate=[4.85,.6,-4.6];
 }
 // Time each stroke within its own construction step. Decorative grids follow the edges.
 const groups=[[],[],[]],first=new Map();
 lines.forEach(l=>groups[l.phase].push(l));
 groups.forEach((group,k)=>{
  group.sort((a,b)=>Number(a.w<.5)-Number(b.w<.5));
  group.forEach((l,i)=>{
   const sequential=['waves','parabola','sphere','infinity','fractions'].includes(name)||k===0&&name==='cone';
   l.duration=sequential?max(.024,1/group.length):max(.23,1/group.length);
   l.at=k+(1-l.duration)*i/max(1,group.length-1);
   if(k===0&&['cube','box','pyramid','hyper'].includes(name)){
    if(i<4){l.at=i*.18;l.duration=.18}
    else{l.at=.72+(i-4)*.012;l.duration=.12}
   }
   if(!first.has(l.a))first.set(l.a,l.at);
   if(!first.has(l.b))first.set(l.b,l.at+l.duration*.75);
  });
 });
 const hash=p=>p.map(x=>Math.round(x*10000)).join(',');
 stops.forEach((s,i)=>{
  s.at=first.get(s.id)??s.phase;s.ink=inks[i%inks.length];
  const target=hash(points[s.id]);
  s.rays=[];
  for(const l of lines){
   const a=hash(points[l.a])===target,b=hash(points[l.b])===target;
   if(a===b||l.w<.45)continue;
   if((name==='cube'||name==='box')&&l.w<2)continue;
   const end=a?l.b:l.a;
   if(!s.rays.some(ray=>hash(points[ray[1]])===hash(points[end])))s.rays.push([s.id,end]);
  }
  if(s.rim)s.rays=s.rim.map((v,i)=>[v,s.rim[(i+1)%s.rim.length]]);
  if(name==='waves'||name==='parabola'){
   s.rays=[];
   for(let j=0;j<8;j++)for(const d of [-1,1])s.rays.push([s.id+d*j,s.id+d*(j+1)]);
  }
  if(!s.rays.length){
   const nearest=points.map((p,id)=>({id,d:hypot(...diff(p,points[s.id]))})).filter(p=>p.d>.01).sort((a,b)=>a.d-b.d)[0];
   if(nearest)s.rays.push([s.id,nearest.id]);
  }
 });
 return {points,lines,panes,stops,title,color,formula,gate,eye,home};
}
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight;
 const d=min(2,window.devicePixelRatio||1,2100/max(1,width,height));
 canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0);
 focal=min(width*.51,height*.43);
}
function camera(){
 const {yaw:y,pitch:p}=view;
 aim=[sin(y)*cos(p),sin(p),-cos(y)*cos(p)];side=[cos(y),0,sin(y)];up=[-sin(p)*sin(y),cos(p),sin(p)*cos(y)];
}
function relative(q){return [dot(q,side),dot(q,up),dot(q,aim)]}
function project(q){const k=focal/q[2];return [width/2+q[0]*k,height*.48-q[1]*k]}
function litSpot(x,y,r,color,strength){
 if(r<=0||x+r<0||y+r<0||x-r>width||y-r>height)return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'transparent');
 ctx.fillStyle=g;ctx.globalAlpha=strength;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function dotLight(x,y,r,color){
 litSpot(x,y,r*7,color,.34);litSpot(x,y,r*2.7,color,.65);
 ctx.globalAlpha=.97;ctx.fillStyle=white;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
}
function sky(){
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle='#020615';ctx.fillRect(0,0,width,height);
 ctx.globalCompositeOperation='lighter';
 litSpot(width*.27,height*.5,width*.76,'#07316d',.56);
 litSpot(width*.82,height*.34,max(width,height)*.55,'#361872',.47);
 litSpot(width*.51,height*.64,focal*1.1,scene.color,.11);
 for(let i=0;i<stars.length;i++){
  const s=stars[i],a=relative(s.p);
  if(a[2]<.04)continue;
  const [x,y]=project(a);if(x<0||y<0||x>width||y>height)continue;
  ctx.globalAlpha=.42+.32*sin(clock*.84+i);ctx.fillStyle=i%4?white:scene.color;
  ctx.fillRect(x,y,s.r,s.r);if(s.r>1.7)litSpot(x,y,5,s.r>1.83?gold:white,.34);
 }
}
const near=.085;
function across(a,b){return blend(a,b,(near-a[2])/(b[2]-a[2]))}
function beam(a,b,c,w,lit=false,phase=0){
 if(a[2]<near&&b[2]<near)return;
 const [x,y]=project(a[2]<near?across(a,b):a),[X,Y]=project(b[2]<near?across(b,a):b);
 if(max(x,X)<-20||min(x,X)>width+20||max(y,Y)<-20||min(y,Y)>height+20)return;
 const strength=clamp(9/(a[2]+b[2]),.21,1);
 ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
 if(w>=.95){ctx.globalAlpha=.105*strength;ctx.lineWidth=5*w;ctx.stroke();ctx.globalAlpha=.18*strength;ctx.lineWidth=2.15*w;ctx.stroke()}
 ctx.globalAlpha=min(.97,(w<.5?.36:.86)*(.53+.47*strength));ctx.lineWidth=max(.52,w);ctx.stroke();
 if(lit){
  const p=blend(a,b,(clock*.168+phase*.618034)%1);
  if(p[2]>near){const q=project(p);dotLight(...q,w>1.3?2.3:1.1,c)}
 }
}
function pane({ids,c,alpha},positions){
 const poly=[];
 let a=positions[ids[ids.length-1]];
 for(const i of ids){
  const b=positions[i];
  if((a[2]<near)!==(b[2]<near))poly.push(project(across(a,b)));
  if(b[2]>=near)poly.push(project(b));a=b;
 }
 if(poly.length<3)return;
 ctx.globalAlpha=alpha;ctx.fillStyle=c;ctx.beginPath();poly.forEach(q=>ctx.lineTo(...q));ctx.closePath();ctx.fill();
}
function nextWorld(){return order[(order.indexOf(world)+1)%order.length]}
function portal(){
 visiblePortal=null;
 const cam=relative(diff(scene.gate,view.pos));if(cam[2]<near)return;
 const [x,y]=project(cam),r=min(max(width,height)*2,1.07*focal/cam[2]);
 if(x<-r||y<-r||x>width+r||y>height+r)return;
 const [title,color]=worlds[nextWorld()];
 visiblePortal={x,y,r};
 ctx.save();ctx.translate(x,y);
 litSpot(0,0,r*1.77,color,.24);
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.86;
 const g=ctx.createRadialGradient(0,0,0,0,0,r);
 g.addColorStop(0,'#10234e');g.addColorStop(.74,'#040822');g.addColorStop(1,color+'aa');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
 ctx.globalCompositeOperation='lighter';
 for(let j=0;j<8;j++){
  ctx.strokeStyle=j%2?scene.color:color;ctx.lineWidth=j===0?2:1;ctx.globalAlpha=.95-j*.095;
  ctx.beginPath();const a=clock*(j%2?1:-1)*.26+j*3.82;
  ctx.arc(0,0,r*(.99+j*.034),a,a+(j?2.46:tau));ctx.stroke();
 }
 for(let j=0;j<136;j++){
  const a=j*2.37-clock*.21,dist=r*(.19+.83*((j*.618-clock*.075+100)%1));
  ctx.fillStyle=j%2?white:color;ctx.globalAlpha=.72;
  ctx.fillRect(dist*sin(a),dist*cos(a),1.2,1.2);
 }
 if(r>23){
  // Miniature wire silhouette at the mouth of the portal.
  const s=r*.46,shapes={pyramid:4,sphere:24,cone:24,hyper:4,cube:4},n=shapes[nextWorld()]||6;
  const ring=(i,h,k=1)=>[s*k*cos(i*tau/n+clock*.38),s*(h+.31*k*sin(i*tau/n+clock*.38))];
  ctx.lineWidth=1.3;ctx.strokeStyle=color;ctx.globalAlpha=.91;ctx.beginPath();
  const path=(p,q)=>{ctx.moveTo(...p);ctx.lineTo(...q)};
  if(nextWorld()==='sphere'){
   for(let i=0;i<5;i++){ctx.moveTo(s,0);ctx.ellipse(0,0,s,s*(.2+i*.18),0,0,tau)}
  }else for(let i=0;i<n;i++){
   path(ring(i,.43),ring(i+1,.43));
   if(['pyramid','cone'].includes(nextWorld()))path(ring(i,.43),[0,-s]);
   else{path(ring(i,-.53),ring(i+1,-.53));path(ring(i,.43),ring(i,-.53))}
  }
  ctx.stroke();
 }
 ctx.restore();
 const captionY=y+r*1.31+15;
 if(!moving?.through&&r>=38&&r<height*.25&&captionY<height-170){
  ctx.globalAlpha=1;ctx.font='500 13px "Arial Unicode MS", Arial, sans-serif';ctx.textAlign='center';ctx.fillStyle=white;
  ctx.fillText(title+'  ↗',x,captionY);
 }
}
function displayPoint(stop,p){
 if(p[2]<near)return;
 const [x,y]=project(p),active=selected===stop,previous=journey?.[0]===stop,marked=active||previous;
 if(x<10||x>width-10||y<26||y>height-25)return;
 const hit={x,y,stop};hits.push(hit);
 const color=marked?stop.ink:scene.color;
 ctx.globalCompositeOperation='lighter';dotLight(x,y,marked?6:3.4,color);
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.strokeStyle=color;
 if(marked){
  const r=15+3*sin(clock*4);
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,8,0,tau);ctx.fill();
  ctx.fillStyle=white;ctx.beginPath();ctx.arc(x,y,3.2,0,tau);ctx.fill();
  ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.stroke();
 }else{
  ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,8,0,tau);ctx.stroke();
 }
 const coords=!building&&['cube','box','sphere','cone','pyramid'].includes(world)&&(marked||(!selected&&width>620&&(world==='cube'||world==='box')));
 const label=stop.label+(coords?'  ('+stop.coords.map(n=>+n.toFixed(2)).join('; ')+')':'');
 ctx.font=(width<560?'12':'14')+'px "Arial Unicode MS", Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const w=ctx.measureText(label).width+15,gap=marked?21:12,sign=x<width/2?-1:1;
 const choices=[1,-1].map(k=>[clamp(x+sign*k*(w/2+gap),w/2+5,width-w/2-5),y]);
 choices.push([x,y-29],[x,y+29]);
 const slot=choices.find(([a,b])=>a>=w/2&&a<=width-w/2&&!labels.some(([u,v,l])=>abs(a-u)<(l+w)/2+3&&abs(b-v)<26));
 if(!slot&&!marked)return;
 const [u,v]=slot||choices[0];labels.push([u,v,w]);hit.badge=[u,v,w];
 ctx.fillStyle=marked?color:'#07132de6';ctx.beginPath();ctx.roundRect(u-w/2,v-12,w,24,9);ctx.fill();
 ctx.fillStyle=marked?'#041029':white;ctx.fillText(label,u,v);
}
function draw(){
 camera();sky();ctx.lineCap='round';hits=[];labels=[];visiblePortal=null;
 const positions=scene.points.map(p=>relative(diff(p,view.pos)));
 const progress=building?building.progress:4;
 for(const f of scene.panes)if(progress>f.phase+.9)pane(f,positions);
 for(let i=0;i<scene.lines.length;i++){
  const l=scene.lines[i];if(progress<=l.at)continue;
  const a=positions[l.a],b=positions[l.b],t=clamp((progress-l.at)/l.duration,0,1),end=t<1?blend(a,b,t):b;
  beam(a,end,l.c,l.w,!building&&l.lit,i);
  if(t<1&&l.w>=1&&end[2]>.2)dotLight(...project(end),2.9,gold);
 }
 if(!building){
  for(let i=0;i<positions.length;i+=11){
   const p=positions[i];if(p[2]>.3)litSpot(...project(p),4,scene.color,.54);
  }
  if((!selected&&!entry)||moving?.through)portal();
 }
 if(selected){
  const age=reduced?4:clock-traceStart;
  function stroke([a,b],t,color,w){
   if(t<=0)return;
   const end=blend(positions[a],positions[b],smooth(t));
   ctx.globalCompositeOperation='source-over';beam(positions[a],end,color,w);
   if(t<1&&end[2]>near)dotLight(...project(end),4,color);
  }
  const rays=selected.rays;
  rays.forEach((edge,i)=>stroke(edge,(age-.52*i/rays.length)/.72,selected.ink,2.65));
  if(journey)stroke(journey.map(s=>s.id),age/1.25,journey[0].ink,3.7);
 }
 const ordered=scene.stops.filter(stop=>progress>=stop.at).sort((a,b)=>Number(b===selected)-Number(a===selected));
 for(const stop of ordered)displayPoint(stop,positions[stop.id]);
 if(fade>0){ctx.globalAlpha=clamp(fade,0,1);ctx.fillStyle=scene.color;ctx.fillRect(0,0,width,height)}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}

// Each story describes the drawing sequence and a concrete use of the same property.
const stories={
 cube:['Табаны','A нүктесінен бастап, төрт тең кесіндіден шаршы сызамыз.','Биіктігі','Төрт төбеден табанға перпендикуляр, қырға тең кесінділер жүргіземіз.','Алты жағы','Жоғарғы төбелерді қосамыз. Алты бірдей шаршы, 12 қыр және 8 төбе шықты.',
 '3 метрлік таяқ сыя ма?','Қыры 2 м жәшікке ұзын таяқты қалай саламыз?','Жәшіктің бір жағының диагоналі 2√2 ≈ 2,83 м. Таяқ бір жаққа сыймайды. Ал қарама-қарсы екі төбенің арасы 2√3 ≈ 3,46 м. Жіңішке таяқты солай қиғаш қойсақ, сыяды.','A → C₁   ·   3 м < 3,46 м'],
 box:['Тіктөртбұрыш','Ұзындығы 4, ені 3 болатын табанды саламыз.','Тік қырлар','Бұрыштардан берілген биіктікке көтерілеміз.','Кеңістік диагоналі','Табан диагоналі 5-ке тең. Ол биіктікпен бірге тікбұрышты үшбұрыш құрайды.',
 'Жүк көлігінің іші','Ұзын құбырды қандай бағытта орналастырған тиімді?','Еденнің диагоналінен де ұзын құбырды бір ұшын көтеріп сыйғызуға болады. Ең ұзын түзу кесінді кузовтың қарама-қарсы төбелерін қосады.','d² = 4² + 3² + h²'],
 pyramid:['Шаршы табан','Төрт бұрышты тұйықтап, табан жасаймыз.','Ортақ төбе','Табанның төрт төбесін жоғарыдағы S нүктесімен қосамыз.','Биіктік','S нүктесінен табанға перпендикуляр түсіреміз. Бұл кесінді бүйір қырдан қысқа.',
 'Шатырдың қаңқасы','Шаршы күркеге төрт бірдей тіреу қалай жасалады?','Төбесі табанның дәл ортасының үстінде болса, төрт бұрышқа дейінгі қашықтық бірдей. Сондықтан төрт көлбеу тіреуді бір ұзындықпен кесуге болады.','SA = SB = SC = SD'],
 sphere:['Орталық пен радиус','O центрінен бірдей қашықтықтағы нүктелерден шеңбер саламыз.','Айналу','Жарты шеңберді диаметрінен айналдырсақ, сфера шығады.','Қима','Центрден алыстаған сайын қиманың радиусы кішірейеді. Шарға оның іші де кіреді.',
 'Доптың көлденең қимасы','Допты белінен және ұшына жақын жерден кессек, не өзгереді?','Ең үлкен қима центр арқылы өтеді. Қиманың радиусы мен оның центрге дейінгі қашықтығы тікбұрышты үшбұрыштың катеттері болады.','r² + d² = R²'],
 cone:['Дөңгелек табан','O нүктесінен бірдей қашықтықтағы нүктелер шеңбер құрайды.','Жасаушылар','Шеңбердің әр нүктесін A төбесімен қосамыз.','Қима','Табанға параллель қималар төбеге жақындаған сайын кішірейеді.',
 'Құйғыштың аузы','Неліктен құйғыштың бір жағы кең, екінші жағы тар?','Кең ауыз сұйықты қабылдайды, жіңішке ұшы оны бөтелкеге бағыттайды. Конустың төбесінен қашықтық екі есе азайса, қима радиусы да екі есе азаяды.','r / R = (H − h) / H'],
 hyper:['Шаршы','Төрт төбені қосып, шаршы саламыз.','Куб','Шаршыны үшінші бағытта көшіріп, сәйкес төбелерін қосамыз.','Төртінші өлшем','Кубтың екінші көшірмесін төртінші бағытта қосамыз. Экранда оның проекциясы көрінеді.',
 'Төрт жарық қосқышы','Бөлмедегі төрт шамды бір-бірінен тәуелсіз қосуға болады. Неше күй бар?','Әр шамның екі күйі бар. Гиперкубтың 16 төбесі сол күйлерді бейнелейді. Бір қырмен жылжу бір ғана шамның күйін өзгертеді.','2⁴ = 16'],
 fractions:['Бір үлес','Толық айналымды сегізге бөлеміз. Бір бөліктің бұрышы 45°.','Жартысы','Төрт бірдей үлес бүтіннің жартысын құрайды.','Бүтін','Сегіз бөлікті жинасақ, бір бүтін шығады.',
 'Су ыдысының шкаласы','8 литрлік ыдыста 3 литр су қалды. Ол қанша пайыз?','Бір литр толық көлемнің сегізден бірі. Үш бірдей үлестің пайызын табу үшін 3-ті 8-ге бөліп, 100-ге көбейтеміз.','3/8 = 37,5%'],
 infinity:['Бірінші қабат','Бірінші сақинадан бастаймыз.','Қайталану','Келесі сақиналар кішірейіп, бұрыла орналасады.','Шек','Туннель шексіз жалғасуды елестетеді. Қосындының мысалында әр мүше екі есе азаяды.',
 'Секірген доп','Доп 1 м биіктіктен түсіп, әр жолы алдыңғы биіктіктің жартысына көтерілсін.','Тек жоғары көтерілген жолдарды қоссақ, әр секіруден кейін 1 метрге жетпейтін бөлік екі есе азаяды. Қосынды 1 метрге ұмтылады.','½ + ¼ + ⅛ + … = 1'],
 waves:['Бір толқын','Бұрышқа сәйкес синустың мәндерін белгілеп, қисықпен қосамыз.','Ығысу','Бір пішінді сәл ығыстырып қайталаймыз.','Период','Бұрыш 2π-ге артқанда синус бастапқы мәніне қайтады.',
 'Домбыра ішегі','Неліктен ішекті қысқартқанда дыбыс жоғарылайды?','Керілуі мен жуандығы өзгермесе, ішектің тербелетін бөлігі қысқарған сайын негізгі жиілік артады. Бір тербелісті синусоидамен бейнелеуге болады.','L → L/2    ·    f → 2f'],
 parabola:['Парабола','x мәнін квадраттап, оған c санын қосамыз. Нүктелерді қисықпен жалғаймыз.','Симметрия','x пен −x сандарының квадраттары бірдей. Екі тармақ оське қатысты симметриялы.','Параболалық бет','Қисықты тереңдік бойымен көшірсек, параболалық науа пайда болады.',
 'Күн коллекторы','Иілген айна күн сәулесін қалай бір жерге жинайды?','Параболаның осіне параллель сәулелер шағылған соң фокуста түйіседі. Сондықтан науаның фокус сызығына орнатылған құбыр қызады.','y = x² + c']
};
const examples={
 0:['Шоколад тақтасы','Тақтаның ¾ бөлігінің ⅖ бөлігін қалай табамыз?','Төрт қатар мен бес бағаннан 20 ұяшық шығады. Үш қатардың екі бағанмен қиылысында алты ұяшық бар.','¾ × ⅖ = 6/20 = 3/10'],
 1:['Бәлішті бөлу','Бәліштің ¾ бөлігінен неше ширек шығады?','Он екі бөліктің үшеуі бір ширекке тең. Тоғыз бөлікті үш-үштен топтасақ, үш порция шығады.','¾ ÷ ¼ = 3'],
 2:['Сыйлық жинағы','Үш қораптың әрқайсысына x қалам мен екі қарындаш саламыз.','Үш қораптағы заттарды бірге санауға да, қаламдар мен қарындаштарды жеке санауға да болады.','3(x + 2) = 3x + 6'],
 3:['Бақша қоршауы','Ұзындығы енінен 3 м артық бақшаға қанша тор керек?','Екі ені мен екі ұзындығын қосамыз. Ені 5 м болса, ұзындығы 8 м, барлығы 26 м тор кетеді.','P = 2 · (5 + 8) = 26 м'],
 4:['Сынып нәтижесі','Қай баға жиірек кездеседі?','Бағанның биіктігі оқушылар санын білдіреді. Ең биік баған ең жиі қойылған бағаны көрсетеді.','Жиілік = оқушылар саны'],
 5:['Екі еңісті шатыр','Шатырдың екі жағы бірдей болса, тіреуді қайда қоямыз?','Теңбүйірлі үшбұрыштың төбесінен жүргізілген биіктік табанды тең бөледі. 8 метрдің дәл ортасы әр шетінен 4 метрде.','BD = DC = 4 м'],
 6:['Сурет жақтауы','Ауданы 48 см², ұзындығы енінен 2 см артық суреттің ені қандай?','Аудан екі өлшемнің көбейтіндісі. Теңдеудің 6 және −8 түбірлерінің ішінен өлшемге оң мән ғана жарайды.','6 · (6 + 2) = 48'],
 9:['Карта масштабы','Жоспарды екі есе үлкейтсек, қанша қағаз керек?','Ұзындық та, ен де екі есе артады. Ұқсас фигуралардың аудандарының қатынасы коэффициенттің квадратына тең.','S₂ = 2² S₁ = 4S₁'],
 10:['Ықтималдық ойыны','Үш рет лақтырылған әділ монетада екі елтаңба түсу мүмкіндігі қандай?','Тәуелсіз үш лақтыруда сегіз тең ықтималды нәтиже бар. ЕЕС, ЕСЕ және СЕЕ ғана шартқа сай.','P = 3/8'],
 11:['Кітаптың мұқабасы','Кітапты ашқанда қандай бұрыш өзгереді?','Мұқабалар екі жазықтықты, түптеу сызығы ортақ осьті көрсетеді. Оське екі беттен перпендикуляр жүргізіп, олардың арасындағы бұрышты өлшейміз.','Тік бұрыш = 90°'],
 12:['Шаршы плитка','Қабырғасы 3 см-ден аспайтын шаршының ауданы қанша болуы мүмкін?','Ауданның квадрат түбірі қабырға ұзындығын береді. Сондықтан оң ауданның ең үлкен мәні 9 см².','√S ≤ 3   ⇒   S ≤ 9'],
 16:['Дүкендегі таразы','Бір пакет пен 2 кг кіртас 7 кг жүкті теңестірді.','Екі жақтан да 2 кг алып тастасақ, тепе-теңдік сақталады. Сол жақта тек пакет қалады.','x + 2 = 7   ⇒   x = 5 кг'],
 17:['Оюдың симметриясы','Өрнектің қарсы бөлігін қалай дәл көшіреміз?','Әр нүктені центр арқылы қарсы жаққа бірдей қашықтыққа көшіреміз. Бұл 180°-қа бұрумен бірдей.','OA = OA′'],
 18:['Желкеннің екі бөлігі','Үшбұрышты желкенді аудандары тең екі бөлікке қалай бөлеміз?','Төбеден табанның ортасына дейін қиып өтеміз. Екі бөліктің биіктігі ортақ, табандары тең, сондықтан аудандары да тең.','S₁ = S₂'],
 19:['Үш таяқтан қаңқа жасау','Ұзындықтары 3 пен 5 болатын екі таяққа үшіншісін қалай таңдаймыз?','Үшінші таяқ екі ұзындықтың айырмасынан үлкен және қосындысынан кіші болуы керек. Шеткі мәндерде үшеуі бір түзудің бойында жатады.','2 < c < 8'],
 20:['Қабырғаға сүйелген саты','Сатының табаны қабырғадан 3 м алыс, жоғарғы ұшы 4 м биіктікте.','Тік қабырға мен еден тік бұрыш құрайды. Саты гипотенуза болады, сондықтан оның ұзындығын Пифагор теоремасымен табамыз.','√(3² + 4²) = 5 м'],
 22:['Проектордағы сурет','Экранды алыстатсақ, кескін қалай үлкейеді?','Нүктелік проекцияда бір центрден шыққан сәулелер параллель жазықтықтарды қияды. Қашықтық екі еселенсе, кескіннің өлшемдері де екі еселенеді.','k = 2   ·   S₂ = 4S₁'],
 23:['Сөреге тауар жинау','Әр келесі қабаттағы қорап саны төрт есе аз. Барлығы неше қорап?','Ені мен ұзындығына сыятын қорап саны екі есе қысқарса, бір қабаттағы саны төрт есе кемиді.','64 + 16 + 4 + 1 = 85'],
 24:['Шатырдың керме арқаны','Биіктігі 4 м бағаннан 3 м жерге бекітілетін арқанның ұзындығы қандай?','Тік баған мен жердегі проекция перпендикуляр. Керілген түзу арқан осы үшбұрыштың гипотенузасы болады.','AB = √(4² + 3²) = 5 м'],
 25:['Екі деңгейлі жол','Бір жол екіншісінің үстімен өткенде осьтер арасын қалай өлшейміз?','Жолдардың түзу осьтері қиылыспаса және параллель болмаса, ең қысқа аралық екеуіне де перпендикуляр кесіндімен өлшенеді.','AB ⟂ a   ·   AB ⟂ b']
};
// Phase boundaries follow the groups in each exterior lesson model.
function lessonPhase(id,m,e,i){
 const cut=(first,second)=>i<first?0:i<second?1:2;
 switch(id){
  case 0:return Math.floor(i/12)%4===3?0:e.col==='#ffc675'?2:1;
  case 1:return i<23?0:i<69?1:2;
  case 2:return m.nodes[e.a].label.includes('1-қатар')?0:e.col==='#ffc675'?2:1;
  case 3:return i<12?0:e.width>2?1:2;
  case 4:return e.width>2?2:e.col==='#ffc675'?1:0;
  case 5:case 18:return cut(3,9);
  case 6:return i<12?0:i<16?1:2;
  case 10:return cut(2,6);
  case 11:return cut(5,10);
  case 12:return cut(11,91);
  case 16:return cut(25,53);
  case 17:return cut(3,6);
  case 19:return cut(1,2);
  case 20:return cut(4,8);
  case 22:return cut(5,10);
  case 23:return i<96?0:i<768?1:2;
  case 24:return cut(4,5);
  case 25:return i===10?2:i<4||i===8?0:1;
  default:return min(2,Math.floor(3*i/m.edges.length));
 }
}
const lessons={
 0:['Төрт қатар','Бүтінді төрт қатар мен бес бағанға бөлеміз.','Үш қатар','Төменгі үш қатар бүтіннің төрттен үшіне тең.','Қиылысу'],
 1:['Он екіден бір','Дөңгелектің бір бөлігінің бұрышы 360° ÷ 12 = 30°.','Бір ширек','Үш бөлікті қоссақ, 90° шығады. Бұл бүтіннің ширегі.','Топтау'],
 2:['Бір қатар','Бір қатарға x көк және екі алтын текше қоямыз.','Үш қатар','Үш қатарда барлығы 3x көк текше бар.','Алтын текшелер'],
 3:['Бақша','Ұзындығы енінен 3 м артық тіктөртбұрыш саламыз.','Төрт қабырға','Қарама-қарсы қабырғалар тең. Екі ен мен екі ұзындықты қосамыз.','Қоршау'],
 4:['Бағалар','Бағанның биіктігі сол бағаны алғандар санын көрсетеді.','Төрт алғандар','Алтын бағанның биіктігі төрт алғандар санымен бірге өзгереді.','Жиілік алқабы'],
 5:['Үшбұрыш','AB және AC қабырғаларын тең етіп бір төбеде қосамыз.','Табаны','BC табанының ұзындығы 8 бірлікке тең.','Биіктік'],
 6:['Квадрат','Ені x болатын квадраттың ауданы x².','Жолақ','Ені 2 болатын жолақтың ауданы 2x.','Жалпы аудан'],
 9:['Үлкен үшбұрыш','Алдымен үш нүктені кесінділермен қосамыз.','Кіші үшбұрыш','Бұрыштарын сақтап, қабырғаларды бірдей қатынаста қысқартамыз.','Сәйкес төбелер'],
 10:['Бір лақтыру','Монета елтаңба немесе сан жағымен түседі.','Екі лақтыру','Әр тармақ тағы екіге бөлінеді. Төрт жол пайда болды.','Үш лақтыру'],
 11:['Бірінші жазықтық','Ортақ түзу өтетін жазықтықты белгілейміз.','Екінші жазықтық','Екінші бетті сол түзудің айналасында бұрамыз.','Бұрыш'],
 12:['Координаталар','Көлденең оське x, тік оське √x мәнін қоямыз.','График','Нүктелерді қосып, y = √x қисығын саламыз.','Шешім'],
 16:['Тірек','Таразының тірегі мен иінін сызамыз.','Табақшалар','Иіннің екі шетіне бірдей табақша ілеміз.','Жүктер'],
 17:['Үшбұрыш','Бастапқы үшбұрыштың төбелерін белгілейміз.','Бұрылыс','Оның көшірмесін O нүктесінің айналасында бұрамыз.','Сәйкес нүктелер'],
 18:['Үшбұрыш','Үш нүктені қосамыз. BC табанының ұзындығы 10.','Табан','BC бойынан D нүктесін таңдаймыз.','AD кесіндісі'],
 19:['Бірінші қабырға','A нүктесінен ұзындығы 5 кесінді жүргіземіз.','Екінші қабырға','Сол нүктеден ұзындығы 3 кесіндіні бұрыш жасай жүргіземіз.','Үшінші қабырға'],
 20:['Бірінші квадрат','Ұзындығы 3 катетке салынған квадраттың ауданы 9.','Екінші квадрат','Екінші катетке салынған квадраттың ауданы b².','Гипотенуза'],
 22:['Бесбұрыш','Бес төбені ретімен қосамыз.','Көшірме','Әр төбенің O центріне дейінгі қашықтығын k есе арттырамыз.','Сәулелер'],
 23:['Бір қатар','Сегіз текшеден бір қатар құраймыз.','Бір қабат','Сегіз қатарды қосқанда 8 × 8 = 64 текше болады.','Қабаттар'],
 24:['Жазықтық','Тірек орналасатын жазықтықты саламыз.','Перпендикуляр','A нүктесінен жазықтыққа ұзындығы 4 болатын AH түсіреміз.','Көлбеу'],
 25:['Төменгі түзу','Бірінші жазықтықта a түзуін саламыз.','Жоғарғы түзу','Екінші жазықтықта басқа бағытпен b түзуін жүргіземіз.','Ортақ перпендикуляр']
};

function storyFor(name){
 if(stories[name])return stories[name];
 return [...lessons[lesson.id],lesson.model.detail,...examples[lesson.id]];
}

// Small geometric illustrations for the real-world examples. All labels and paths are local constants.
function diagram(name,id){
 const line=(d,draw=false)=>'<path '+(draw?'class="draw" pathLength="1" ':'')+'d="'+d+'"/>';
 const ink=d=>line(d,true);
 const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'">'+t+'</text>';
 const dot=(x,y,r=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const triangle=line('M65 125L160 22L255 125Z');
 const right=line('M100 15V135H190 M100 124H111V135')+ink('M100 15L190 135')+text(70,80,'4 м')+text(130,151,'3 м')+text(160,70,'5 м');
 const box=(a,w)=>line('M'+a+' 47h'+w+'v88h-'+w+'z m46-30h'+w+'v88h-'+w+'z M'+a+' 47l46-30 M'+(a+w)+' 47l46-30 M'+(a+w)+' 135l46-30 M'+a+' 135l46-30')+
  ink('M'+a+' 135L'+(a+w+46)+' 17')+dot(a,135)+dot(a+w+46,17)+text(a-18,144,'A')+text(a+w+55,20,'C₁');
 const grid=(cols,rows,active)=>repeat(cols*rows,i=>{
  const x=162-cols*13+i%cols*26,y=79-rows*13+Math.floor(i/cols)*26;
  return (active(i)?ink:line)('M'+x+' '+y+'h22v22h-22Z');
 });
 const pie=n=>dot(160,77,60)+repeat(n,i=>{
  const a=i*2*PI/n;return line('M160 77L'+(160+60*cos(a))+' '+(77+60*sin(a)));
 });
 const shapes={
  cube:()=>box(91,89),box:()=>box(55,159),
  pyramid:()=>line('M40 109L186 140L276 96L135 74Z M160 12L40 109M160 12L135 74M160 12L276 96M160 12L186 140')+ink('M160 12L160 107')+dot(160,107)+text(173,24,'S'),
  sphere:()=>dot(160,77,65)+line('M95 77H225M160 77V38L212 38')+ink('M160 77L212 38M108 38A52 9 0 1 0 212 38A52 9 0 1 0 108 38')+text(142,59,'d')+text(177,28,'r')+text(188,76,'R'),
  cone:()=>line('M70 28L151 96V137H169V96L250 28 M70 28A90 17 0 1 0 250 28A90 17 0 1 0 70 28')+ink('M70 28L151 96V137M250 28L169 96V137')+line('M115 66H205'),
  hyper:()=>repeat(4,i=>{const x=65+i*63;return dot(x,61,20)+line('M'+(x-8)+' 85h16m-14 6h12')+text(x-4,121,i%2?'1':'0')+(i%2?ink('M'+(x-9)+' 61l6 10h6l6-10'): '')}),
  infinity:()=>line('M18 130H302M31 10V130')+ink('M31 130Q81 10 131 130Q166 70 201 130Q226 100 251 130Q269 115 287 130')+text(58,54,'½ м')+text(151,89,'¼ м'),
  fractions:()=>line('M107 14V142H213V14 M107 94H213')+repeat(8,i=>line('M107 '+(14+i*16)+'h12'))+ink('M110 94H210V139H110Z')+text(224,99,'3 л')+text(224,21,'8 л'),
  waves:()=>line('M34 27Q68 0 107 53L270 60L282 77L107 87Q72 137 34 106Q4 66 34 27Z M25 70H276')+dot(70,70,11)+ink('M25 70Q87 24 150 70T276 70'),
  parabola:()=>line('M51 18Q160 251 269 18')+dot(160,109)+repeat(5,i=>{
   const x=80+i*40,y=134.5-116.5*((x-160)/109)**2;
   return ink('M'+x+' 12V'+y+'L160 109')
  })+text(153,99,'F'),
  0:()=>grid(5,4,i=>i%5<2&&i>=5),
  1:()=>pie(12)+ink('M160 17A60 60 0 1 1 100 77L160 77Z'),
  2:()=>grid(6,3,i=>i%6>=4),
  3:()=>grid(8,5,()=>false)+ink('M53 9H265V144H53Z'),
  4:()=>line('M52 18V125H269')+repeat(4,i=>{const x=72+i*50,h=[28,65,91,52][i];return (i===2?ink:line)('M'+x+' 125v-'+h+'h26v'+h)+text(x+9,144,i+2)}),
  5:()=>triangle+ink('M160 22V125')+text(100,144,'4 м')+text(195,144,'4 м'),
  6:()=>grid(8,6,i=>i%8>=6),
  9:()=>line('M40 128V78H105Z')+ink('M153 128V28H283Z')+text(110,70,'×2'),
  10:()=>repeat(8,i=>{const x=43+i%4*64,y=27+Math.floor(i/4)*57;return ([3,5,6].includes(i)?ink:line)('M'+x+' '+y+'h53v43h-53Z')+text(x+9,y+27,i.toString(2).padStart(3,'0').replaceAll('1','Е').replaceAll('0','С'))}),
  11:()=>line('M55 34L160 65L265 34V111L160 142L55 111ZM160 65V142')+ink('M98 47L160 65L222 47M133 57Q160 30 187 57'),
  12:()=>grid(3,3,()=>true)+text(142,29,'3 см')+text(207,80,'3 см'),
  16:()=>line('M50 50H270M160 50V133M129 133H191M82 50L44 103H120L82 50M238 50L200 103H276L238 50')+ink('M55 103H109M210 103H266')+text(66,95,'x + 2')+text(233,95,'7'),
  17:()=>line('M42 77H278 M66 18L160 77L81 67Z')+dot(160,77)+ink('M254 136L160 77L239 87Z')+text(155,63,'O'),
  18:()=>line('M66 125L108 22L254 125Z')+ink('M108 22L160 125')+text(99,144,'5')+text(204,144,'5'),
  19:()=>line('M80 125V29L208 125')+ink('M80 125H208')+text(60,80,'3')+text(153,66,'5')+text(140,144,'4'),
  20:()=>right,24:()=>right,
  22:()=>line('M33 76L263 15V137L33 76 M148 45V107')+ink('M148 45V107M263 15V137')+dot(33,76),
  23:()=>repeat(4,i=>{const w=216/2**i;return (i===0?ink:line)('M'+(160-w/2)+' '+(135-i*30)+'h'+w+'v-27h-'+w+'Z')+text(275,127-i*30,64/4**i)}),
  25:()=>line('M37 77L280 142M42 85L279 14')+ink('M160 50V110')+text(170,46,'A')+text(164,129,'B')
 };
 return '<svg viewBox="0 0 320 155" aria-hidden="true">'+shapes[name==='lesson'?id:name]()+'</svg>';
}

// Controller
const tip=find('.mw-tip'),expression=find('.mw-expression'),pointsBar=find('.mw-points');
const pressed=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
const primary={7:'waves',8:'infinity',13:'box',14:'cube',15:'fractions',21:'parabola',26:'cone',27:'sphere'};
const similarTriangles=()=>world==='lesson'&&lesson.id===9;
const homeView=()=>({pos:scene.home,yaw:similarTriangles() ? 0 : -.15,pitch:.085});
const panel=find('.mw-case'),steps=find('.mw-steps');
const stepButtons=[0,1,2].map(i=>{
 const b=document.createElement('button');b.type='button';b.onclick=()=>{
  if(!building)startBuild();
  building.progress=i+.999;building.paused=true;updateBuild();
 };steps.append(b);return b;
});
function clearSelection(){
 selected=journey=tour=null;key('ride').hidden=true;
 Array.from(pointsBar.children).forEach(b=>{pressed(b,false);b.dataset.previous='false'});
}
function showExample(open){
 panel.hidden=!open;key('life').setAttribute('aria-expanded',String(open));
 if(!open)return;
 showMap(false);manual();
 const [, , , , , ,title,question,why,result]=scene.story;
 find('.mw-case h3').textContent=title;
 find('.mw-question').textContent=question;
 find('.mw-why').textContent=why;
 find('.mw-result').textContent=result;
 find('.mw-diagram').innerHTML=diagram(world,lesson.id);
 key('hidecase').focus();
}
function updateBuild(){
 const {progress,paused}=building,k=min(2,Math.floor(progress));
 if(building.step!==k){
  building.step=k;
  expression.textContent=scene.story[2*k];
  tip.textContent=scene.story[2*k+1];
  stepButtons.forEach((b,i)=>{b.textContent=(i+1)+' · '+scene.story[2*i];pressed(b,i===k)});
 }
 key('pause').textContent=paused?'▷ Жалғастыру':'Ⅱ Кідірту';
}
function endBuild(){
 if(!building)return;
 building=null;steps.hidden=true;key('pause').hidden=true;key('build').textContent='↻ Құрылуы';
 expression.textContent=scene.formula;hint();
}
function overview(){
 const pos=world==='waves'?[2,3,17]:world==='parabola'?[4,4,12]:[5.8,5.2,10.8];
 return {...look(pos),zoom:(['sphere','cone','waves','parabola'].includes(world)?1.27:1.55)*clamp((height-285)/435,.52,1)};
}
function startBuild(){
 showMap(false);showExample(false);manual();clearSelection();
 entry=false;building={progress:reduced?.999:0,paused:reduced};
 view=overview();steps.hidden=false;key('pause').hidden=reduced;key('build').textContent='Ішіне кіру →';
 updateBuild();
}
function finishBuild(){
 endBuild();entry=true;fly(homeView(),1.85);
}
key('build').onclick=()=>{if(building)finishBuild();else startBuild()};
key('pause').onclick=()=>{
 if(!building)return;
 building.paused=!building.paused;
 if(!building.paused&&building.progress%1>.99)building.progress=Math.ceil(building.progress);
 if(reduced){finishBuild();return}
 updateBuild();
};
key('life').onclick=()=>showExample(panel.hidden);
key('hidecase').onclick=()=>{showExample(false);key('life').focus()};
key('ride').onclick=()=>{
 if(!journey)return;
 manual();showExample(false);
 const [a,b]=journey.map(s=>scene.points[s.id]);
 const from=a.map(x=>x*.78),to=b.map(x=>x*.78);
 tour={to:look(to,b),back:overview()};
 fly(look(from,b),1.05);
};

function look(pos,target=origin){
 const [x,y,z]=diff(target,pos);
 return {pos,yaw:atan2(x,-z),pitch:atan2(y,hypot(x,z))};
}
function fly(to,duration,through){
 moving={from:view,to,start:clock,duration:reduced?.01:duration,through};
}
function showMap(open){
 if(open){showExample(false);if(film)setFilm(false)}
 map.hidden=!open;
 key('map').setAttribute('aria-expanded',String(open));
 if(open)find('.mw-grid').firstChild.focus();
}
function setFilm(on){
 film=on;elapsed=0;pressed(key('film'),on);
 key('film').textContent=on?'Ⅱ Тоқтату':'▷ Кино';
}
function manual(){
 cancelCrossing();
 endBuild();tour=null;
 setFilm(false);stopGyro();moving=null;fade=0;entry=false;
}
function hint(){
 if(similarTriangles()){
  tip.textContent='Алдыңда A′B′C′, артыңда ABC. Екеуін салыстыру үшін экранды сүйре.';
  return;
 }
 tip.textContent=world==='cube'?'A нүктесін, содан кейін C₁ нүктесін таңда.':'Айналаға қарау үшін экранды сүйре.';
}
function launch(name){
 world=name;scene=makeScene(world);scene.story=storyFor(name);
 showExample(false);endBuild();clearSelection();elapsed=0;drag=null;
 view=look(scene.eye);entry=true;fade=0;moving=null;
 modal.style.setProperty('--accent',scene.color);
 find('#mw-name').textContent=scene.title;
 expression.textContent=scene.formula;
 hint();pointsBar.replaceChildren();
 scene.stops.forEach(stop=>{
  const b=document.createElement('button');b.type='button';b.textContent=stop.label;
  b.style.setProperty('--ink',stop.ink);b.onclick=()=>visit(stop);pressed(b,false);pointsBar.append(b);
 });
 Array.from(find('.mw-grid').children).forEach(b=>pressed(b,b.dataset.world===world));
 if(film)fly(homeView(),2.1);else startBuild();
}
function travel(name){
 showExample(false);showMap(false);endBuild();clearSelection();stopGyro();drag=null;
 canvas.focus();entry=false;
 const target=scene.gate;
 const pos=blend(view.pos,target,.99);
 tip.textContent=worlds[name]?.[0]||lesson.title;
 enableSound();
 if(!reduced)playCue('crossing');
 fly(look(pos,target),1.25,name);
}
function visit(stop){
 showExample(false);manual();showMap(false);traceStart=clock+.47;
 if(selected===stop){
  clearSelection();fly(homeView(),1.1);hint();expression.textContent=scene.formula;
 }else{
  journey=selected?[selected,stop]:null;selected=stop;
  const p=scene.points[stop.id];
  const coords=stop.coords.map(n=>Number(n.toFixed(2))).join('; ');
  expression.textContent=['cube','box','sphere','cone','pyramid'].includes(world)?stop.label+' ('+coords+')':scene.formula;
  tip.textContent='Келесі нүктені таңда. Қайта бассаң, ортаға ораласың.';
  if(world==='fractions'){
   expression.textContent=stop.label+'/8 = '+String(+stop.label*12.5).replace('.',',')+'%';
  }else if(journey&&['cube','box','pyramid','sphere','cone'].includes(world)){
   const [a,b]=journey,d=diff(a.coords,b.coords),s=dot(d,d);
   const diagonal=world==='cube'&&s===12;
   expression.textContent=a.label+' → '+b.label+'   ·   '+(diagonal?'d = a√3 = 2√3':'d = √'+s)+(Number.isInteger(sqrt(s))?' = ':' ≈ ')+Number(sqrt(s).toFixed(2)).toString().replace('.',',');
   tip.textContent=b.label+' ('+coords+')';
  }
  if(world==='cube'){
   if(!journey)tip.textContent=stop.label+' төбесінен үш өзара перпендикуляр қыр шығады.';
   else{
    const length2=dot(diff(journey[0].coords,stop.coords),diff(journey[0].coords,stop.coords));
    tip.textContent=length2===12?'Кеңістік диагоналі қарама-қарсы төбелерді қосады.':length2===8?'Бір жақтың диагоналі екі төбені қосады.':'Көршілес екі төбе бір қырмен қосылған.';
   }
  }else if(world==='infinity')expression.textContent='S'+('₀₁₂₃₄₅₆₇'[+stop.label])+' = '+(2**stop.label-1)+'/'+2**stop.label;
  else if(world==='parabola'||world==='waves'){
   const x=stop.coords[0],y=stop.coords[1];
   expression.textContent=world==='waves'?'sin(' + ['−π','−π/2','0','π/2','π'][scene.stops.indexOf(stop)] + ') = '+Math.round(y):stop.label+' ('+x+'; '+y+')';
  }
  key('ride').hidden=!journey||hypot(...diff(p,scene.points[journey[0].id]))<.1;
  const target=overview();
  if(!journey&&similarTriangles()){
   Object.assign(target,look(scene.home,[0,0,p[2]]),{zoom:1});
  }else if(!journey&&['cube','box','hyper'].includes(world)){
   const pos=p.map(n=>-n*.45);
   Object.assign(target,look(pos,p),{zoom:1});
  }
  fly(target,.8);
 }
 Array.from(pointsBar.children).forEach((b,i)=>{
  pressed(b,scene.stops[i]===selected);b.dataset.previous=String(scene.stops[i]===journey?.[0]);
 });
}
function frameStep(now){
 if(!modal.open)return;
 frame=requestAnimationFrame(frameStep);
 if(document.hidden)return;
 const dt=min(.08,(now-last)/1000);
 if(dt<1/55&&!drag&&!gyro)return;
 last=now;if(!reduced||moving||film||building)clock+=dt;
 if(building){
  fade=max(0,fade-3*dt);
  if(!building.paused&&map.hidden){
   building.progress+=dt/2.5;
   if(min(2,Math.floor(building.progress))!==building.step)updateBuild();
   if(building.progress>3.24)finishBuild();
  }
 }else if(moving){
  const {from,to,start,duration,through}=moving,t=smooth((clock-start)/duration);
  view={pos:blend(from.pos,to.pos,t),zoom:mix(from.zoom||1,to.zoom||1,t),yaw:angle(from.yaw,to.yaw,t),pitch:mix(from.pitch,to.pitch,t)};
  if(entry&&similarTriangles()){
   // Line up with the small opening before crossing its plane, even at k = 5.
   const align=smooth(t/.68);
   for(let j=0;j<2;j++)view.pos[j]=mix(from.pos[j],to.pos[j],align);
  }
  if(through)fade=smooth((t-.68)/.32);
  else if(entry)fade=max(0,fade-3*dt);
  if(t>=1){
   moving=null;entry=false;
   if(through){
    launch(through);fade=reduced?0:1;
    playCue(arrivals[through]);
   }
   else if(tour){
    if(tour.to){fly(tour.to,2.25);tour.to=null}
    else {fly(tour.back,1.35);tour=null}
   }
  }
 }else if(film){
  elapsed+=dt;
  const a=elapsed*.54;
  view={pos:blend(scene.home,[.49*sin(a),.42*cos(a),.38*cos(a)],smooth(elapsed/2)),yaw:a-.15,pitch:.085+.44*sin(a*2)};
  if(elapsed>11.65)travel(nextWorld());
 }
 if(gyro&&baseline?.target&&!moving){
  view.yaw=angle(view.yaw,baseline.target.yaw,min(1,dt*10));
  view.pitch=mix(view.pitch,baseline.target.pitch,min(1,dt*10));
 }
 if(world==='waves')scene.points.forEach(([x,,z],i)=>{scene.points[i][1]=1.55*sin(x-z/1.55*(.45+.18*sin(clock*.62)))});
 focal=min(width*.51,height*.43)*(view.zoom||1);
 draw();
}
function onOrientation(e){
 if(!gyro||e.beta==null||e.gamma==null)return;
 const d=PI/180,a=(e.alpha||0)*d,b=e.beta*d,g=e.gamma*d;
 const yaw=atan2(-cos(a)*sin(g)-sin(a)*sin(b)*cos(g),-sin(a)*sin(g)+cos(a)*sin(b)*cos(g));
 const pitch=Math.asin(clamp(-cos(b)*cos(g),-1,1));
 if(!baseline){clearTimeout(gyrotimer);baseline={yaw,pitch,start:view};tip.textContent='Телефонды бұрып, айналаңа қара.'}
 baseline.target={yaw:baseline.start.yaw+yaw-baseline.yaw,pitch:clamp(baseline.start.pitch+pitch-baseline.pitch,-1.55,1.55)};
}
function stopGyro(){
 clearTimeout(gyrotimer);gyro=false;baseline=null;pressed(key('gyro'),false);
 window.removeEventListener('deviceorientation',onOrientation);
}
key('gyro').onclick=async()=>{
 if(gyro){stopGyro();hint();return}
 if(entry||building)view=homeView();
 manual();showMap(false);showExample(false);
 try{
  if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
  if(!modal.open)return;
  gyro=true;pressed(key('gyro'),true);
  window.addEventListener('deviceorientation',onOrientation);
  gyrotimer=setTimeout(()=>{stopGyro();tip.textContent='Датчик қолжетімсіз. Экранды сүйреп көр.'},3000);
 }catch{tip.textContent='Гироскопқа рұқсат берілмеді. Экранды сүйреп көр.'}
};
// One sound field per open viewer. Travel has two separate cues so the arrival
// always lands on the scene change, even if animation frames are delayed.
const tracks={
 crossing:'audio/space/crossing.mp3',
 crystal:'audio/space/crystal.mp3',
 halo:'audio/space/halo.mp3',
 prism:'audio/space/prism.mp3',
 orbit:'audio/space/orbit.mp3'
};
const arrivals={cube:'crystal',pyramid:'crystal',sphere:'halo',hyper:'prism',
 infinity:'halo',parabola:'crystal',fractions:'prism',waves:'halo',cone:'prism',box:'halo',lesson:'prism'};
const decoded=new Map();
let soundWanted=true;
function soundState(on){
 const b=key('sound'),label=on?'Дыбысты өшіру':'Дыбысты қосу';
 pressed(b,on);b.setAttribute('aria-label',label);b.title=label;
}
async function loadClip(context,name){
 if(decoded.has(name))return decoded.get(name);
 const response=await fetch(tracks[name]);
 if(!response.ok)throw Error(name);
 const buffer=await context.decodeAudioData(await response.arrayBuffer());
 decoded.set(name,buffer);
 return buffer;
}
function stopCue(){
 if(!audio?.cue)return;
 const {cue,context}=audio,now=context.currentTime;
 audio.cue=null;
 cue.gain.gain.setTargetAtTime(0,now,.019);
 cue.source.stop(now+.12);
}
function playClip(mix,name,loop=false,offset=0){
 const buffer=decoded.get(name);
 if(!buffer||offset>=buffer.duration)return;
 const {context,master}=mix,source=context.createBufferSource(),gain=context.createGain();
 source.buffer=buffer;source.loop=loop;
 source.connect(gain);gain.connect(master);
 const now=context.currentTime;
 gain.gain.setValueAtTime(0,now);
 gain.gain.linearRampToValueAtTime(1,now+(loop?1.2:.014));
 source.onended=()=>{source.disconnect();gain.disconnect()};
 source.start(now,offset);
 return {source,gain};
}
function playCue(name){
 if(!audio)return;
 stopCue();
 const mix=audio,token={},start=mix.context.currentTime;
 mix.pending=token;
 function play(){
  if(audio!==mix||mix.pending!==token)return;
  mix.pending=null;
  mix.cue=playClip(mix,name,false,mix.context.currentTime-start);
 }
 if(decoded.has(name))play();
 else mix.clips[name].then(play).catch(()=>{});
}
function cancelCrossing(){
 if(!audio||!moving?.through)return;
 audio.pending=null;stopCue();
}
function mute(){
 const mix=audio;audio=null;soundState(false);
 if(!mix)return;
 const {context,master}=mix;
 master.gain.setTargetAtTime(0,context.currentTime,.018);
 setTimeout(()=>context.close().catch(()=>{}),120);
}
function enableSound(){
 if(audio||!soundWanted)return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 try{
  const context=new Context(),master=context.createGain();
  master.gain.value=.88;master.connect(context.destination);
  const mix=audio={context,master,clips:{}};
  const fail=()=>{
   if(mix!==audio)return;
   mute();tip.textContent='Дыбыс жүктелмеді. Динамик белгісін қайта бас.';
  };
  context.resume().catch(fail);
  soundState(true);
  for(const name of Object.keys(tracks)){
   const clip=mix.clips[name]=loadClip(context,name);
   clip.then(()=>{
    if(audio===mix&&name==='orbit')playClip(mix,name,true);
   }).catch(()=>{
    if(name==='orbit')fail();
    else if(audio===mix)tip.textContent='Портал дыбысы жүктелмеді.';
   });
  }
 }catch{mute();tip.textContent='Дыбыс қолжетімсіз.'}
}
key('sound').onclick=()=>{
 soundWanted=!audio;
 if(soundWanted)enableSound();else mute();
};
window.addEventListener('visibilitychange',()=>{
 if(!audio)return;
 const {context}=audio;
 (document.hidden?context.suspend():context.resume()).catch(()=>{});
});
canvas.onpointerdown=e=>{
 if(drag)return;
 if(!panel.hidden){showExample(false);return}
 if(!map.hidden){showMap(false);return}
 canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false,start:view};
};
canvas.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&hypot(dx,dy)<5)return;
 if(!drag.moved){
  if(entry)drag.start=homeView();
  if(building){building.paused=true;updateBuild()}else manual();
  drag.moved=true;
 }
 const yaw=drag.start.yaw-dx*.0055,pitch=clamp(drag.start.pitch+dy*.0055,-1.56,1.56);
 const radius=hypot(...drag.start.pos);
 const pos=building||radius>9?[-radius*sin(yaw)*cos(pitch),-radius*sin(pitch),radius*cos(yaw)*cos(pitch)]:drag.start.pos;
 view={pos,zoom:drag.start.zoom,yaw,pitch};
};
canvas.onpointercancel=()=>drag=null;
canvas.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const {x,y,moved}=drag;drag=null;if(moved)return;
 const hit=hits.filter(h=>hypot(x-h.x,y-h.y)<21).sort((a,b)=>hypot(x-a.x,y-a.y)-hypot(x-b.x,y-b.y))[0]||
  hits.find(h=>h.badge&&abs(x-h.badge[0])<=h.badge[2]/2&&abs(y-h.badge[1])<14);
 if(hit){visit(hit.stop);return}
 const p=visiblePortal;
 if(p&&hypot(x-p.x,y-p.y)<max(p.r,24))travel(nextWorld());
};
modal.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden){e.preventDefault();showExample(false);key('life').focus();return}
 if(e.key==='Escape'&&!map.hidden){e.preventDefault();showMap(false);key('map').focus();return}
 if(!e.key.startsWith('Arrow')||!map.hidden)return;
 e.preventDefault();if(entry)view=homeView();manual();
 view.yaw+=e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0;
 view.pitch=clamp(view.pitch+(e.key==='ArrowUp'?.13:e.key==='ArrowDown'?-.13:0),-1.56,1.56);
});
key('map').onclick=()=>showMap(map.hidden);
key('dismiss').onclick=()=>{showMap(false);key('map').focus()};
key('next').onclick=()=>travel(nextWorld());
key('film').onclick=()=>{
 const start=!film;manual();clearSelection();showMap(false);showExample(false);expression.textContent=scene.formula;
 if(start){enableSound();setFilm(true);fly(homeView(),.9);tip.textContent='Камера келесі әлемге өзі өтеді.'}
 else hint();
};
function close(){
 cancelAnimationFrame(frame);stopGyro();mute();drag=null;moving=null;
 if(modal.open)modal.close();restoreFocus?.focus({preventScroll:true});
}
modal.addEventListener('click',e=>{
 if(!audio&&soundWanted&&e.isTrusted&&!e.target.closest('[data-action="sound"],[data-action="back"]'))enableSound();
});
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
key('back').onclick=close;
window.addEventListener('resize',()=>{if(modal.open)resize()});
window.GoTABWorld={close,open(options){
 if(modal.open||!document.body.classList.contains('is-paid')||document.getElementById('subscriptionGate'))return;
 lesson=options;restoreFocus=lesson.trigger;
 if(options.fromClick)enableSound();else soundState(false);
 modal.showModal();canvas.focus();resize();showMap(false);
 key('gyro').hidden=!(window.isSecureContext&&window.DeviceOrientationEvent&&navigator.maxTouchPoints);
 const name=lesson.world||primary[lesson.id]||'lesson';
 const grid=find('.mw-grid');grid.replaceChildren();
 for(const w of (worlds[name]?order:[name,...order])){
  const b=document.createElement('button');b.type='button';b.dataset.world=w;
  b.style.setProperty('--dot',worlds[w]?.[1]||mint);b.textContent=worlds[w]?.[0]||lesson.title;
  b.onclick=()=>travel(w);grid.append(b);
 }
 setFilm(false);last=performance.now();clock=0;launch(name);draw();frame=requestAnimationFrame(frameStep);
}};
})();
