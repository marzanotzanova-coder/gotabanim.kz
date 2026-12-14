const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('public/space-3d.js', 'utf8');
const html = fs.readFileSync('public/space-3d.html', 'utf8');
const noop = () => {};
const gradient = () => ({addColorStop:noop});
const context = new Proxy({
  createRadialGradient:gradient, createLinearGradient:gradient,
  measureText:s=>({width:s.length*8})
}, {get:(obj,key)=>obj[key] ?? noop});
const cache = {};
function el() {
  return {
    offsetTop:20, offsetLeft:0, clientWidth:1024, clientHeight:600,
    children:[], append(child){this.children.push(child)},
    addEventListener:noop, focus:noop, dataset:{}, style:{setProperty:noop},
    replaceChildren(){this.children=[]}, getAttribute(k){return this[k]},
    classList:{add:noop, toggle:noop}, setAttribute(k,v){this[k]=String(v)},
    querySelector:q, querySelectorAll:s=>s.includes('gq-options')?subjects:[],
    getContext:()=>context, setPointerCapture:noop,
    getBoundingClientRect:()=>({left:0,top:0})
  };
}
function q(k){return cache[k]??=el()}
const subjects = Array.from(html.match(/<div class="gq-options".*<\/div>/)[0].matchAll(/<button/g), el);
assert.equal(subjects.length,4);
let time=0, frame, resize;
const env = {
  location:{search:'?lesson=27'}, URLSearchParams, sessionStorage:{getItem:()=>null,setItem:noop},
  document:{getElementById:q,createElement:el}, window:{addEventListener:noop},
  devicePixelRatio:2,matchMedia:()=>({matches:false}),performance:{now:()=>time},
  requestAnimationFrame:cb=>{frame=cb;return 1},
  ResizeObserver:class{constructor(cb){resize=cb}observe(){}}
};
vm.runInNewContext(src.replace(' const params=new URLSearchParams', `
 window.current=()=>({id,v,model,screen,chosen,open,T,playing,handlePath});
 const params=new URLSearchParams`), env);
const current=env.window.current;
assert.equal(current().id,27);
const click=selector=>q('.gq-'+selector).onclick();
function tick(n){
  while(frame&&n--){const call=frame;frame=null;time+=50;call(time)}
}
const answers=[4,2,5,6,9,3,5,1,4,4,1,90,2,4,90,6,5,180,5,90,4,0,3,3,3,5,4,3];
const titles=[];
const dialog=q('math-world');
dialog.showModal=()=>dialog.open=true;
dialog.close=()=>dialog.open=false;
let allowed=false;
const worldEnv={...env,document:{...env.document,getElementById:id=>id==='subscriptionGate'?null:q(id),
 body:{classList:{contains:()=>allowed}}},clearTimeout:noop,cancelAnimationFrame:()=>frame=null};
env.window.removeEventListener=noop;
vm.runInNewContext(fs.readFileSync('public/math-world.js','utf8').replace('window.GoTABWorld={',
  'window.cameraState=()=>({scene,view,hits});window.GoTABWorld={'),worldEnv);
const world=env.window.GoTABWorld;
const enter=()=>q('.gq-enter').onclick({currentTarget:q('.gq-enter')});
const action=name=>q('[data-action="'+name+'"]').onclick();
enter();assert.ok(!dialog.open);
allowed=true;
let total=0;
for(const width of [1024,320]){
  const stage=q('.gq-stage'),slider=q('input'),hit=q('.gq-hit');
  stage.clientWidth=width>690?width*.63:width;
  stage.clientHeight=width>690?490:272;resize();
  for(const [grade,btn] of q('.gq-grades').children.entries()){
    btn.onclick();
    for(const [slot,b] of subjects.entries()){
      b.onclick();
      const id=grade*2+slot%2+(slot>1?14:0);
      assert.equal(current().id,id);
      titles[id]=q('.gq-head h2').textContent;
      assert.equal(btn['aria-pressed'],'true');
      assert.equal(b['aria-pressed'],'true');
      const set=v=>{slider.value=v;slider.oninput()};
      for(let v=slider.min;v<=slider.max;v+=slider.step){
        set(v);total++;
        const {model,screen}=current();
        assert.ok(screen.length>=3 && model.nodes.some(a=>a.label));
        assert.ok(model.out && !/NaN|undefined/.test(model.out+model.detail));
        assert.ok(screen.every(([x,y,z])=>Number.isFinite(z)&&x>=0&&x<=stage.clientWidth&&y>=0&&y<=stage.clientHeight),id+' bounds');
        for(const e of model.edges)assert.ok(screen[e.a] && screen[e.b]);
      }
      click('reset');
      if(id>=14){
        const {screen,model,handlePath}=current(),[x,y]=screen[model.handle];
        const dst=handlePath().find(p=>p.value===answers[id]);
        hit.onpointerdown({clientX:x,clientY:y,pointerId:1});
        hit.onpointermove({clientX:dst.x,clientY:dst.y,pointerId:1});
        hit.onpointerup({pointerId:1});
        assert.equal(current().v,answers[id],id+' handle');
      }
      if(id===9){
        const canvas=q('canvas');
        canvas.clientWidth=width;
        for(let k=2;k<=5;k++){
          set(k);enter();tick(55);
          action('build');tick(44);
          const {scene,view,hits}=env.window.cameraState();
          const [a,b,c,d,e,f]=scene.points;
          assert.ok(a[2]<view.pos[2] && view.pos[2]<d[2], 'camera between triangles');
          assert.ok(Math.abs((b[0]-a[0])/(e[0]-d[0])-k)<1e-6);
          assert.ok(Math.abs((c[1]-a[1])/(f[1]-d[1])-k)<1e-6);
          assert.equal(hits.map(h=>h.stop.label).join(''),'A′B′C′');
          for(let i=0;i<3;i++){
            canvas.onpointerdown({pointerId:1,clientX:20,clientY:110});
            canvas.onpointermove({pointerId:1,clientX:20+Math.PI/(3*.0055),clientY:110});
            canvas.onpointerup({pointerId:1});tick(1);
          }
          assert.equal(env.window.cameraState().hits.map(h=>h.stop.label).join(''),'ABC');
          world.close();
        }
        canvas.clientWidth=1024;
        click('reset');
      }
      enter();
      assert.ok(dialog.open);
      tick(44);
      assert.ok(q('#mw-name').textContent && q('.mw-expression').textContent);
      assert.equal(q('.mw-steps').children.length,3);
      for(const b of q('.mw-steps').children){
        b.onclick();tick(1);assert.ok(q('.mw-tip').textContent);
        assert.equal(b['aria-pressed'],'true');
      }
      const stops=q('.mw-points').children;
      assert.ok(stops.length>0,id+' stops');
      for(const b of stops){
        b.onclick();tick(2);
        assert.equal(b['aria-pressed'],'true');
      }
      action('life');
      assert.ok(!q('.mw-case').hidden && q('.mw-why').textContent);
      assert.match(q('.mw-diagram').innerHTML,/pathLength="1"/);
      action('hidecase');assert.ok(q('.mw-case').hidden);
      action('build');tick(2);
      if(id===14){
        const points=q('.mw-points').children;
        points[0].onclick();tick(30);points[6].onclick();tick(46);
        assert.match(q('.mw-expression').textContent,/A → C₁.*2√3 ≈ 3,46/);
        assert.equal(points[0].dataset.previous,'true');
        action('ride');tick(100);
        action('next');tick(70);
        assert.equal(q('#mw-name').textContent,'Пирамида');
        action('film');tick(310);
        assert.equal(q('#mw-name').textContent,'Шар');
        action('film');
        for(const b of q('.mw-grid').children){
          b.onclick();tick(68);assert.equal(q('#mw-name').textContent,b.textContent);
          action('life');assert.ok(q('.mw-result').textContent);action('hidecase');
        }
      }
      world.close();assert.ok(!dialog.open);
      click('open');tick(20);assert.equal(current().T,1);
      click('reset');assert.equal(current().T,0);
      if(width===1024){
        click('demo');tick(160);
        assert.equal(current().v,slider.max,id+' playback');assert.ok(!current().playing);
      }
    }
  }
}
const search=fs.readFileSync('public/site-search.js','utf8');
const entries=JSON.parse(search.split('const SPACE = ')[1].split(';')[0].replace(/,\s*\]/,']'));
assert.equal(titles.length,28);
assert.deepEqual(entries.map(e=>e[0]),titles);
console.log(titles.length+' lessons and '+total+' slider states OK');

// The audio graph is opt-in on direct links. Check the transition events with a
// controllable clock so this also runs in CI without an audio output device.
async function testPortalAudio(){
  const started=[],stopped=[];
  let closed=0;
  const node=()=>({connect:noop,disconnect:noop});
  worldEnv.setTimeout=cb=>cb();
  worldEnv.fetch=async path=>{
    assert.ok(fs.statSync('public/'+path).size>10000);
    return {ok:true,arrayBuffer:async()=>path};
  };
  worldEnv.window.AudioContext=class{
    currentTime=0;
    resume(){return Promise.resolve()}
    close(){closed++;return Promise.resolve()}
    decodeAudioData(path){return Promise.resolve({path:path.split('/').pop(),duration:4})}
    createGain(){return {...node(),gain:{setValueAtTime:noop,linearRampToValueAtTime:noop,setTargetAtTime:noop}}}
    createBufferSource(){
      return {...node(),start(){started.push(this.buffer.path)},stop(){stopped.push(this.buffer.path)}};
    }
  };
  world.open({world:'cube',id:14});
  assert.equal(started.length,0);
  action('sound');
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(started,['orbit.mp3']);
  action('next');tick(10);
  assert.equal(started.at(-1),'crossing.mp3');
  action('build');tick(30);
  assert.equal(stopped.at(-1),'crossing.mp3');
  assert.equal(started.length,2);
  for(const cue of ['crystal','halo','prism']){
    action('next');tick(28);
    assert.deepEqual(started.slice(-2),['crossing.mp3',cue+'.mp3']);
  }
  action('sound');
  const count=started.length;
  action('next');tick(28);
  assert.equal(started.length,count);
  assert.equal(closed,1);
  action('sound');await new Promise(resolve=>setImmediate(resolve));
  assert.equal(started.at(-1),'orbit.mp3');
  world.close();assert.equal(closed,2);
  assert.equal((html.match(/src="gotab_logo_anim.webp"/g)||[]).length,3);
  console.log('Portal start, cancel, arrival, mute, resume, close and site logos OK');
}
testPortalAudio().catch(error=>{console.error(error);process.exitCode=1});
