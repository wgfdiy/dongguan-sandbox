const {open}=require('./run.cjs');
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const dir=path.join("check",process.argv[2]||"interaction"),retest=process.argv[3]||'all';
fs.mkdirSync(dir,{recursive:true});
const file=path.resolve('dist/dongguan-sandbox.html');
const sha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const cards=[...JSON.parse(fs.readFileSync('data/cards.json')),JSON.parse(fs.readFileSync('data/park.json'))];
const poses=JSON.parse(fs.readFileSync('data/presets.json'));
const euclid=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const radius=q=>euclid(q.pose.eye,q.pose.aim);
const fmt=q=>+q.toFixed(3);
async function measure({w=1366,h=768,touch=false,mode='controls'}={}){
 const init=new Date();
 const {b,p,events,ms,url,ctx}=await open({w,h,cap:false,touch});
 p.setDefaultTimeout(6800);
 let result={mode,viewport:[w,h],touch,start:init.toISOString(),browser:b.version(),ms,sha256,events,tests:[],perf:[],screen:[],gadgets:[],layout:[]};
 const write=()=>fs.writeFileSync(path.join(dir,mode+'.json'),JSON.stringify(result,null,1));
 const test=(id,ok,detail={})=>{result.tests.push({id,ok:!!ok,detail});console.log(ok?'OK':'FAIL',id,JSON.stringify(detail).slice(0,330));write()};
 const wait=ms=>p.waitForTimeout(ms);
 const click=selector=>touch?p.locator(selector).tap():p.locator(selector).click();
 const snap=async name=>{
  const f=name+'.jpg';
  await p.screenshot({path:path.join(dir,f),quality:94,animations:'disabled',timeout:30000});
  result.screen.push(f)
 };
 const press=s=>p.keyboard.press(s);
 const stats=()=>p.evaluate(()=>cityStats());
 const state=async()=>{const {pose,night,eco,selected,layer,clearance,usedGuards,play,show,flow,textures,geometry,programs,frames}=await stats();return {pose,night,eco,selected,layer,clearance,usedGuards,play,show,flow,textures,geometry,programs,frames}};
 const loaded=async sel=>p.locator(sel).evaluateAll(pics=>Promise.all(pics.map(async x=>{try{await x.decode();return [x.naturalWidth,x.naturalHeight,x.src.startsWith('data:')]}catch{return [0,0,false]}})));
 const verify=async key=>{const c=await state();result.gadgets.push({key,...c});return c};
 const layout=async key=>{
  const q=await p.evaluate(()=>{
   const w=innerWidth,h=innerHeight,seen=[],overlaps=[],outside=[],clipped=[];
   for(const k of ['#brand','#top','#controls','#dock','#movie','#tip','footer','#file','#layerPanel','#suggest']){
    const b=document.querySelector(k);if(!b)continue;
    const r=b.getBoundingClientRect();
    if(r.width<1||r.height<1||b.hidden||getComputedStyle(b).visibility==='hidden')continue;
    const t=[k,r.left,r.top,r.right,r.bottom].map(x=>typeof x==='number'?Math.round(x):x);
    if(r.left<-.5||r.right>w+.5||r.top<-.5||r.bottom>h+.5)outside.push(k);
    for(const [k0,l,top,right,bot]of seen)if(k!=='#layerPanel'&&k!=='#suggest'&&Math.min(right,r.right)-Math.max(l,r.left)>1&&Math.min(bot,r.bottom)-Math.max(top,r.top)>1)overlaps.push([k0,k]);
    seen.push(t)
   }
   for(const b of document.querySelectorAll('button.view,#manual,#credits,#play,#layers,#night,#day,#freeze,#hideUI,#tabRow button')){
    if(!b.getBoundingClientRect().width)continue;
    if(b.clientWidth+1<b.scrollWidth)clipped.push([b.id||b.innerText,b.clientWidth,b.scrollWidth])
   }
   return {size:[w,h],seen,overlaps,outside,clipped}
  });
  result.layout.push({key,...q});
  test('layout-'+key,!q.overlaps.length&&!q.outside.length&&!q.clipped.length,{outside:q.outside,overlaps:q.overlaps,clipped:q.clipped})
 };
 try{
  let begin=await p.evaluate(()=>({online:navigator.onLine,mode:location.protocol,search:location.search,cap:!!window.sandboxCapture,clock:window.cityLoadMs,ua:navigator.userAgent,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,gpu:cityStats().gpu,shadow:cityStats().shadow,render:cityStats().render,version:cityStats().version,memory:navigator.deviceMemory,threads:navigator.hardwareConcurrency,fonts:document.fonts.status,screen:[innerWidth,innerHeight],external:performance.getEntriesByType("resource").filter(x=>/^https?:|^wss?:/.test(x.name)).length}));
  result.begin=begin;test('file-offline',!begin.online&&begin.mode==='file:'&&!begin.cap&&!begin.external,begin);
  let initial=await verify('open');if(!initial.play)await click('#freeze');
  if(mode==='controls'){
   await layout('laptop');await snap('UI-01');
   const move=async(button,width,dy)=>{
    await p.mouse.move(526,416);
    await p.mouse.down({button});await p.mouse.move(526+width,416+dy,{steps:18});await p.mouse.up({button});await wait(740);
   };
   await move('left',83,-24);const turn=await verify('orbit');
   test('orbit',euclid(initial.pose.eye,turn.pose.eye)>60&&euclid(initial.pose.aim,turn.pose.aim)<.01,turn.pose);
   await move('right',-45,25);const pan=await verify('pan');test('pan',euclid(turn.pose.aim,pan.pose.aim)>10,pan.pose);
   await p.mouse.move(674,395);await p.mouse.wheel(0,-223);await wait(650);
   const zoom=await verify('wheel');test('wheel',radius(zoom)<radius(pan)-10,{before:radius(pan),after:radius(zoom)});
   await click('#plus');await wait(1600);const plus=await state();test('plus',radius(plus)<.72*radius(zoom));
   await click('#minus');await wait(1700);const minus=await state();test('minus',radius(minus)>1.35*radius(plus));
   await click('#north');await wait(2000);const north=await verify('north');test('compass',Math.abs(north.pose.eye[0]-north.pose.aim[0])<.5&&north.pose.eye[1]<north.pose.aim[1],north.pose);
   for(const id of [1,3,4,2]){
    await click('[data-view="'+(id-1)+'"]');await wait(1920);
    const p0=await verify('preset-'+id),pre=poses[id-1];
    test('view-'+id,euclid(p0.pose.eye,pre.eye)<.18&&euclid(p0.pose.aim,pre.aim)<.15&&p0.clearance>=-.01,{eye:p0.pose.eye,delta:euclid(p0.pose.eye,pre.eye),clearance:p0.clearance});
   }
   await click('#home');await wait(1910);let a=await verify('home');test('home',euclid(a.pose.eye,poses[0].eye)<.05);
   for(const id of ['manual','credits']){
    await click('#'+id);const t=await p.locator('#help').innerText();test(id,await p.locator('#help').isVisible()&&t.includes(id==='manual'?'浏览与控制':'来源与许可'),{characters:t.length});
    await snap(id==='manual'?'UI-02':'UI-03');await press('Escape');
   }
   await click('#hideUI');await wait(170);test('clean',await p.locator('#restore').isVisible());
   await click('#restore');await wait(190);test('restore',await p.locator('#restore').isHidden()&&await p.locator('#top').isVisible());
   await click('#layers');await snap('UI-04');
   const keys=await p.locator('[data-layer]').evaluateAll(ns=>ns.map(x=>x.dataset.layer));
   for(let k of keys){
    const s='[data-layer="'+k+'"]';await click(s);await wait(82);let o=await state();const off=!o.layer[k]&&await p.locator(s).getAttribute('aria-pressed')==='false';
    await click(s);let on=await state();test('switch-'+k,off&&on.layer[k]&&await p.locator(s).getAttribute('aria-pressed')==='true')
   }
   await click('[data-layer="birds"]');await click('[data-layer="architecture"]');await click('#resetLayers');
   test('all-visible',keys.length===8&&Object.values((await state()).layer).every(Boolean));
   await click('#eco');let light=await stats();await click('#eco');let full=await stats();
   test('quality',light.eco&&!full.eco&&light.render.width<full.render.width&&light.render.edgeAO===0,{light:light.render,full:full.render});await click('#layers');
   await press('/');test('slash',await p.locator('#suggest').isVisible()&&await p.locator('#suggest .option').count()===12);
   await p.locator('#query').fill('未收录建筑甲');test('no-match',await p.locator('#suggest .option').count()===0);await press('Escape');
   await p.locator('#query').fill('');await p.locator('#query').click();await press('ArrowDown');await press('Enter');await wait(1820);
   test('keyboard-search',(await state()).selected===2);await press('Escape');
   const files=new Set();
   for(const c of cards){
    await p.locator('#query').fill(c.name);
    const choice=p.locator('#suggest .option[data-id="'+c.id+'"]');
    if(await choice.count()!==1){test('find-'+c.id,false);continue}
    if(c.id===10)await snap('UI-05');
    await choice.click();await wait(1810);
    const q=await verify('D'+c.id);
    const title=await p.locator('#file strong').innerText(),nn=await p.locator('#tabRow button').count();
    const views=[];
    for(let j=0;j<c.photos.length;j++){
     await p.locator('.thumbs button').nth(j).click();
     const rows=await loaded('#photo img');views.push(rows[0]);
     if(rows[0]?.[2])files.add('p-'+c.photos[j].id)
    }
    await p.locator('.thumbs button').first().click();
    await click('#photo');const pic=await loaded('#lightview img');
    let flag=pic[0]?.[0]>0&&await p.locator('#lightview').isVisible();await press('Escape');
    if([1,10,13].includes(c.id)){await snap('card-'+c.id);await layout('card'+c.id)}
    let ok=views.every(v=>v&&v[0]>0&&v[2])&&flag,pbr=[];
    for(let j=1;j<nn;j++){
     await p.locator('#tabRow button').nth(j).click();
     const tab=await p.locator('#tabRow button.on').innerText();ok&&=!!tab;
     if(j===nn-1){const description=await p.locator('#fileBody').innerText();ok&&=description.includes('WGS84')&&description.includes(c.coords[0]+'')&&description.includes(c.ref2);continue}
     await click('#photo');const im=(await loaded('#lightview img'))[0];ok&&=!!im&&im[0]===c.boards[j===1?'study':'material'].size[0]&&im[1]===c.boards[j===1?'study':'material'].size[1]&&im[2];pbr.push(im);if(im?.[2])files.add('a-'+c.id+'-'+j);
     if(c.id===5&&j===1)await snap('UI-06');
     await click('#lightview .close');
     if(j===2){
      const sw=await loaded('#pattern img');
      ok&&=sw.length===4&&sw.every(s=>s[2]&&s[0]>0);
      if(c.id===12){await snap('UI-07');await p.locator('#file').evaluate(q=>q.scrollTop=550);await snap('UI-08')}
     }
    }
    test('find-'+c.id,ok&&q.selected===c.id&&title===c.name&&nn===(c.id===13?2:4)&&q.clearance>=-.001,{title,nn,photos:views.length,pbr,clearance:fmt(q.clearance)});
    await click('#file .close');if((await state()).selected)test('close-'+c.id,false)
   }
   test('offline-photo-boards',files.size===68,{files:files.size});
   await press('4');await wait(1920);
   const bb=await p.locator('.pin:not([hidden])').filter({hasText:'金鳌洲塔'}).first().boundingBox().catch(()=>null);
   if(!bb)test("label-click",false,{reason:"未在第四机位找到金鳌洲塔标注"});
   if(bb){await p.mouse.click(bb.x+bb.width*.5,bb.y+bb.height*.39);await wait(1200);test('label-click',(await state()).selected===12);await press('Escape')}
   await p.locator('#query').fill('国贸');await press('Enter');await wait(1820);await click('#file .close');await wait(110);
   await p.mouse.click(w/2,h/2);await wait(1200);
   test('geometry-pick',(await state()).selected===1,{selected:(await state()).selected});await press('Escape');
   await press('h');await wait(2020);
   const first=await verify('warm'),startInventory=await p.evaluate(()=>cityInventory());const visits=[];
   for(let i=0;i<4;i++){
    await p.locator('#query').fill('可园');await press('Enter');await wait(625);await press('Escape');
    await p.locator('#query').fill('台商');await press('Enter');await wait(635);await press('Escape');visits.push(await p.evaluate(()=>({inventory:cityInventory(),geometries:cityStats().geometry,textures:cityStats().textures})));
   }
   await press('h');await wait(2020);let final=await verify('repeat');
   const endInventory=await p.evaluate(()=>cityInventory());result.visits=visits;test('repeat-memory',JSON.stringify(startInventory)===JSON.stringify(endInventory)&&visits.every(r=>JSON.stringify(r.inventory)===JSON.stringify(endInventory))&&first.textures===final.textures,{first:[first.geometry,first.textures,first.programs],last:[final.geometry,final.textures,final.programs],startInventory,endInventory});
   await press('n');await wait(420);test('key-night',(await state()).night);
   await click('#play');const start=await state();await wait(515);const stop=await state();test('pause-time-only',Math.abs(stop.show-start.show)<.001&&stop.flow>start.flow+.12,{time:stop.show,waterDelta:stop.flow-start.flow});
   await click('#freeze');const stop2=await state();await wait(385);const stop3=await state();test('pause-all',!stop3.play&&stop2.flow===stop3.flow&&stop2.show===stop3.show);
   const rect=await p.locator('#timeline').boundingBox();
   for(let i=0;i<4;i++){
    await p.mouse.click(rect.x+rect.width*((i+.5)/4),rect.y+rect.height/2);await wait(172);
    const value=(await state()).show;test('seek-'+(i+1),Math.floor(value/12)===i,{value,title:await p.locator('#movieTitle').innerText()})
   }
   await layout('night');
   await press('f');test('key-clean',await p.locator('#restore').isVisible());await press('Escape');
   await click('#day');await p.locator('#map').focus();await press('Space');await wait(250);test('key-play',(await state()).play);
   let t0=Date.now();await p.reload({waitUntil:'domcontentloaded',timeout:90000});
   await p.waitForFunction(()=>window.cityReady,undefined,{timeout:80000});
   const fresh=await state();test('offline-reload',!fresh.night&&fresh.selected===0&&euclid(fresh.pose.eye,poses[0].eye)<.15,{ms:Date.now()-t0,geometry:fresh.geometry,textures:fresh.textures});
  }
  if(mode==='performance'){
   const scroll=async (id,night,eco=false)=>{
    await click('#'+(night?'night':'day'));
    await click('[data-view="'+(id-1)+'"]');await wait(2360);
    await p.mouse.move(618,485);await p.mouse.down();
    const a=await state();
    let n=0,t=Date.now();
    while(Date.now()-t<3800){
     const x=618+218*(Date.now()-t)/3800;
     await p.mouse.move(x,485+13*Math.sin((Date.now()-t)/3800*3.14));n++;
     if(n>860)break
    }
    const b=await stats();await p.mouse.up();
    const count=b.frames-a.frames;
    const samples=b.ms.slice(-count),v=[...samples].sort((x,y)=>x-y),dt=samples.reduce((s,v)=>s+v,0);
    let r={id,night,eco,count,n,gpu:b.gpu,samples:samples.map(fmt),p50:fmt(v[Math.floor(v.length*.5)]),p95:fmt(v[Math.min(v.length-1,Math.floor(v.length*.95))]),over33:samples.filter(v=>v>33.5).length,ms:fmt(dt),fps:fmt(samples.length*1000/dt),start:a.pose,end:b.pose,render:b.render,shadow:b.shadow,reflection:b.reflection};
    result.perf.push(r);
    test('drag-'+id+(night?'-n':'-d')+(eco?'-eco':''),count===samples.length&&dt>3300&&b.eco===eco&&b.night===night&&euclid(a.pose.eye,b.pose.eye)>10,{n,count,ms:r.ms,p50:r.p50,p95:r.p95,fps:r.fps,tri:r.render.triangles});
   };
   for(const night of [false,true])for(const i of [1,2,3,4])await scroll(i,night);
   await click('#layers');await click('#eco');await click('#layers');
   await scroll(1,true,true);await scroll(2,true,true);
   await click('#layers');await click('#eco');await click('#layers');
   await click('#home');await wait(1960);await click('#night');
   const r=await p.evaluate(async()=>{
    let steps=[],t0=performance.now(),previous=null,wraps=0,frames=0,turns=[],maxJump=0;
    await new Promise(resolve=>{
     const go=t=>{
      const now=cityStats(),ms=t-t0;
      const {flow,show,shadow,frames:f}=now;frames++;
      if(previous!=null){
       let d=show-previous;
       if(d<0){wraps++;turns.push([ms,previous,show]);d+=48}
       maxJump=Math.max(maxJump,d)
      }
      previous=show;
      if(!steps.length||Math.floor(ms/500)>Math.floor(steps.at(-1).ms/500)){
       steps.push({ms,f,flow,show,label:document.querySelector('#movieTitle').textContent})
      }
      if(ms>=49600)resolve();else requestAnimationFrame(go)
     };
     requestAnimationFrame(go)
    });
    return {steps,turns,wraps,maxJump,frames}
   });
   result.fullLoop=r;
   const q=r.steps[0],s=r.steps.at(-1),seconds=(s.ms-q.ms)/1000,show=s.show-q.show+48*r.wraps,elapsed=s.flow-q.flow;
   test('continuous-48',r.wraps>=1&&Math.abs(seconds-show)<.17&&Math.abs(seconds-elapsed)<.17&&new Set(r.steps.map(t=>t.label)).size===4,{frames:r.frames,wraps:r.wraps,seconds,show,elapsed,maxStep:r.maxJump});
  }
  if(mode==='touch'){
   await wait(470);await layout('mobile');await snap('mobile-01');
   await click('#night');await wait(540);await snap('mobile-02');await layout('mobile-night');
   await click('[data-view="3"]');await wait(1960);await snap('mobile-03');
   let a=await state();const cdp=await ctx.newCDPSession(p);
   const send=async(t,points)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:points.map(([x,y],i)=>({id:i+1,x,y,radiusX:3,radiusY:3,force:.95}))});
   async function gesture(start,end){
    await send('touchStart',start);
    for(let i=1;i<=13;i++){
     const q=start.map((p,k)=>p.map((v,s)=>v+i/13*(end[k][s]-v)));
     await send('touchMove',q);await wait(17)
    }
    await send('touchEnd',[]);await wait(730);return await state()
   }
   let b1=await gesture([[106,417]],[[192,398]]);
   test('single-finger',!b1.selected&&euclid(a.pose.eye,b1.pose.eye)>6,b1.pose);
   let b2=await gesture([[124,360],[227,430]],[[69,320],[282,470]]);
   test('pinch',!b2.selected&&radius(b2)<radius(b1)*.8,{before:radius(b1),after:radius(b2)});
   let b3=await gesture([[106,342],[186,442]],[[166,319],[246,419]]);
   test('dual-pan',!b3.selected&&euclid(b2.pose.aim,b3.pose.aim)>2,b3.pose);
   await click('#day');await click('#query');await snap('mobile-04');
   await p.locator('#query').fill('玉兰');await click('#suggest .option[data-id="5"]');await wait(1950);
   test('touch-select',(await state()).selected===5);await layout('mobile-card');await snap('mobile-05');
   await p.locator('#tabRow button').nth(2).tap();await click('#photo');
   test('touch-board',(await loaded('#lightview img'))[0]?.[0]===2048);await snap('mobile-06');await click('#lightview .close');await click('#file .close');
   await click('#layers');await snap('mobile-07');await click('[data-layer="tags"]');await click('#resetLayers');await click('#layers');
   await click('#night');await click('#home').catch(async()=>await click('[data-view="0"]'));await wait(1920);
   for(const [w1,h1] of [[320,640],[360,720],[740,500],[768,1024],[844,390],[960,600],[1024,768],[1280,720],[1920,1080]]){
    await p.setViewportSize({width:w1,height:h1});await wait(470);
    await layout(w1+'x'+h1);await snap('size-'+w1+'-'+h1)
   }
  }
  result.end=await verify('end');
  result.finish=new Date().toISOString();result.onLine=await p.evaluate(()=>navigator.onLine);
  test('console-and-requests',Object.values(events).every(ls=>ls.length===0)&&!result.onLine,Object.fromEntries(Object.entries(events).map(([k,v])=>[k,v.length])));
  write();
 }catch(e){console.error(e);result.failure=String(e).slice(0,430);await snap('fail-'+mode).catch(()=>{});write();throw e}
 finally{await b.close()}
}
(async()=>{
 for(let mode of (retest==='all'?['controls','performance','touch']:[retest])){
  await measure(mode==='touch'?{w:390,h:844,touch:true,mode}:mode==='performance'?{w:1440,h:900,mode}:{mode})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
