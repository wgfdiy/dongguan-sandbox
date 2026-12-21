import * as T from 'three';
import {$,rawImage,un,layerNames,pad,capture,clamp,mod,V,enu,U} from './core.js';
const symbols={
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2V5 M12 19V22 M2 12H5 M19 12H22 M5 5L7 7 M17 17L19 19 M5 19L7 17 M17 7L19 5"/>',
 moon:'<path d="M20 15A8.8 8.8 0 0 1 8 3A9.2 9.2 0 1 0 20 15Z"/><path d="m16 3 .8 2.4L19 6.3 16.8 7 16 9.6 15.2 7 13 6.3 15.2 5.4Z"/>',
 layers:'<path d="M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',
 plus:'<path d="M4 12H20 M12 4V20"/>',minus:'<path d="M4 12H20"/>',
 home:'<path d="M3 10 12 3 21 10M5.5 9V21H10V14H14V21H18.5V9"/>',
 pause:'<path d="M8 5V19M16 5V19" stroke-width="3"/>',
 play:'<path fill="currentColor" d="M6 4 19 12 6 20Z"/>',
 close:'<path d="M5 5 19 19M19 5 5 19"/>',
 expand:'<path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/>',
 restore:'<path d="M9 3V9H3M21 9H15V3M15 21V15H21M3 15H9V21"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.2.85-2 1-2 2.8M12 17h.01"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2V11H5"/><path d="M8 6 10 6"/>',
 wheel:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6V10"/>',
 move:'<path d="M2 12H22 M12 2V22 M5 9 2 12 5 15M9 5 12 2 15 5M19 9 22 12 19 15M9 19 12 22 15 19"/>',
 next:'<path d="M4 12H20M14 6 20 12 14 18"/>',
};
const icon=k=>' <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+symbols[k]+'</svg>';
const sketch=[
 'M2 23 11 15 17 20M13 23 27 7 37 19M24 23V15H29V23M33 23V10H37V23M2 26Q10 23 20 26T40 26M5 30Q13 27 21 30T37 30',
 'M1 27 12 13 19 22M14 25 26 7 41 28M23 12 27 16 30 13M3 31H40M2 21V17M38 12V7M36 9H40',
 'M2 31H40M5 31V20H10V31M13 31V11L18 8 22 11V31M16 14V28M26 31V6L31 4 34 6V31M29 9V27M37 31V21H40V31',
 'M4 31H38M12 30 14 26H28L30 30M14 26 12 22H30L28 26M15 22V18M27 22V18M13 18H29L25 14H17ZM17 14V10H25V14M14 10H28L21 5ZM21 5V2M4 25Q7 22 10 24M32 25Q35 22 38 24'
];
const titles=['莞水全景','旗峰南望','国贸中轴','金鳌江景'];
const names=['莞水青潮','旗峰映城','智造流金','莞邑合奏'];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const closeButton='<button aria-label="关闭" class="close">'+icon('close')+'</button>';
const creditLine=p=>escape(p.author)+' · '+escape(p.license)+' · '+escape(p.date||'未标日期')+'<br>Wikimedia Commons · '+escape(p.aspect)+' · #'+p.id;
export function panelUI(app){
 const {camera,controls,groups,presets,cards,park,animated}=app;
 const q=$('query'),suggest=$('suggest'),panel=$('layerPanel'),file=$('file'),box=$('curtain');
 let match=[],sel=0;let pinned=0;
 document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon));
 $('dock').innerHTML=presets.map((p,i)=>`<button class="view" title="${p.name}" aria-label="${p.name}" data-view="${i}"><svg viewBox="0 0 42 35"><path d="${sketch[i]}"/></svg><div><em>View ${pad(i+1)}</em><b>${titles[i]}</b></div></button>`).join('');
 const views=[...document.querySelectorAll('.view')];
 views.forEach((v,i)=>v.onclick=()=>go(i));
 function mark(i){views.forEach((v,j)=>{v.classList.toggle('active',i===j);v.setAttribute('aria-pressed',String(i===j))})}
 mark(0);
 function go(i){closeFile();hideLayers();hideSuggest();app.preset(i,true);mark(i)}
 function hideLayers(){panel.hidden=true;$('layers').setAttribute('aria-expanded','false')}
 function hideSuggest(){suggest.hidden=true;q.blur()}
 function updateQuery(){
  const k=q.value.replace(/[\s·•・]/g,'').toLowerCase();
  match=cards.filter(c=>(c.name+c.aliases+c.place+c.cat+pad(c.id)).replace(/[\s·•・]/g,'').toLowerCase().includes(k));
  const found=match.length;
  if(k&&(park.name+park.place+park.aliases+'13').replace(/[\s·•・]/g,'').toLowerCase().includes(k))match.push(park);
  sel=0;
  suggest.innerHTML=`<div class="kicker"><span>地标索引</span><span>${pad(found)} / 12${match.length>found?' + 景观':''}</span></div>`+(match.length?match.map(c=>`<button class="option" data-id="${c.id}"><span>${c.id===13?'山':pad(c.id)}</span>${c.name}<span>${c.cat}</span></button>`).join(''):'<div class="kicker">试试“国贸”或“可园”</div>');
  suggest.querySelectorAll('.option').forEach(o=>o.onclick=()=>openFile(+o.dataset.id));
  suggest.hidden=false;hideLayers();paintSel()
 }
 function paintSel(){suggest.querySelectorAll('.option').forEach((o,i)=>{o.classList.toggle('hit',i===sel);if(i===sel)o.scrollIntoView({block:'nearest'})})}
 q.oninput=q.onfocus=updateQuery;q.onclick=()=>{if(suggest.hidden)updateQuery()};
 q.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hideSuggest();return}
  if(!match.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=mod(sel+(e.key==='ArrowUp'?-1:1),match.length);paintSel()}
  if(e.key==='Enter')openFile(match[sel].id)
 };
 const tabnames=['实景','外观推演','四区材质','依据'];
 function closeFile(){
  if(!file.hidden){app.offset(false);file.hidden=true;file.replaceChildren();pinned=0;document.body.classList.remove('file')}
 }
 function openFile(id){
  if(id!==13&&!cards[id-1])return;
  hideSuggest();hideLayers();q.value='';
  const c=id===13?park:cards[id-1];pinned=c.id;
  document.body.classList.add('file');file.hidden=false;
  let tab=0,photo=0;
  file.innerHTML=`<div class="fileHead"><div><div class="en">${id===13?'Landscape':'Landmark '+pad(id)} &nbsp; / &nbsp; ${c.cat}</div><strong>${c.name}</strong></div>${closeButton}</div><main><div class="fileMeta"><span>${c.place}</span><span>${c.ht}</span></div><div id="tabRow">${(id===13?['实景','依据']:tabnames).map(n=>'<button>'+n+'</button>').join('')}</div><div id="fileBody" class="fileBody"></div></main>`;
  file.querySelector('.close').onclick=closeFile;file.scrollTop=0;
  const tabs=[...file.querySelectorAll('#tabRow button')],body=$('fileBody');
  function content(){
   tabs.forEach((b,i)=>b.classList.toggle('on',i===(id===13&&tab===3?1:tab)));
   if(tab===0){
    const p=c.photos[photo];
    body.innerHTML=`<button id="photo" title="放大实景照片"><img alt="${escape(p.title)}" src="${rawImage('photo-'+p.id)}">${icon('expand')}</button><div class="thumbs">${c.photos.map((v,i)=>`<button aria-label="第 ${i+1} 张实景照片" class="${i===photo?'on':''}"><img alt="${v.aspect}" src="${rawImage('photo-'+v.id)}"></button>`).join('')}<span>${photo+1} / ${c.photos.length}</span></div><div id="credit">${creditLine(p)}</div><p>${c.summary}</p><p class="small">${c.limit}</p>`;
    body.querySelectorAll('.thumbs button').forEach((b,j)=>b.onclick=()=>{photo=j;content()});
    $('photo').onclick=()=>lightview(p)
   }else if(tab===1||tab===2){
    const type=tab===1?'study':'material',meta=c.boards[type],key=type+'-'+c.id;
    const title=tab===1?'外观双视图 · AI 推演':'四区材质 · AI 采样';
    const legend=`<button id="photo" class="aiBoard" title="放大${title}"><img alt="${c.name} ${title}" src="${rawImage(key)}">${icon('expand')}</button>
     <div class="aiLine"><b>Seedream 5.5</b>${meta.size.join(' × ')} · ${title.split(' · ')[1]}</div>`;
    const notes=`<details class="genInfo"><summary>生成记录与输入来源</summary><div class="infoList"><p>${meta.model}<br>${meta.id}<br>${meta.completed.slice(0,10)} · UTC</p>${meta.reference.map(t=>{const q=c.photos.find(r=>r.id===t);return '<p>'+creditLine(q)+'<br>'+escape(q.url)+'<br>'+escape(q.rights)+'</p>'}).join('')}</div></details>`;
    if(tab===1)body.innerHTML=legend+'<p>'+c.caution+'</p><p class="small">两幅均由实拍推演，细节可能有误。请以「实景」和「依据」中的资料为准。</p>'+notes;
    else body.innerHTML=legend+'<div id="pattern">'+c.swatches.map(({key,place,quad,mix,values:[name,hex,m,r]})=>`<section class="swatch"><img src="${rawImage('swatch-'+key)}" alt="${name}"><div><b>${quad}</b>　${place}<span>${name} · #${hex}</span><span>金属 ${m}　粗糙 ${r}</span><span>纹理混合上限 ${Math.round(mix*100)}%</span></div></section>`).join('')+'</div><p class="small">上图是本建筑的专属四区板，下方是 Blender 基础材质试样。模型按区域混合纹理，保留独立的反射与凹凸参数。原图的光影、接缝仅作视觉参考。</p>'+notes;
    $('photo').onclick=()=>lightview({ref:key,title:c.name+' · '+title,detail:'Seedream 5.5　·　'+meta.size.join(' × ')+'　·　输入照片 '+meta.reference.join(' / ')});
   }else{
    body.innerHTML=`<p>${c.tag}</p><div class="infoList"><p>WGS84　${c.coords[0]}° E<br>　　　　${c.coords[1]}° N</p><p>东向 ${c.pos[0]} m　北向 ${c.pos[1]} m</p><p>OSM　${c.proof}</p></div><p>${c.summary}</p><p>${c.limit}</p><p class="small">参考资料地址仅供摘录，浏览时无需网络。</p><div class="infoList"><p>${escape(c.ref)}</p><p>${escape(c.ref2)}</p>${(c.extra||[]).map(([t,u,x])=>'<p>'+escape(t)+'<br>'+escape(x)+'<br>'+escape(u)+'</p>').join('')}${c.photos.map(v=>`<p>${escape(v.title)}<br>${escape(v.author)} · ${v.license}<br>${v.url}<br>${v.rights}</p>`).join('')}</div>`;
   }
  }
  tabs.forEach((b,i)=>b.onclick=()=>{tab=id===13&&i===1?3:i;content()});content();
  setLayer('architecture',true);app.offset(true);app.focus(id,true);mark(-1)
 }
 function lightview(p){
  box.hidden=false;$('help').hidden=true;const h=$('lightview');h.hidden=false;
  h.innerHTML=closeButton+'<img src="'+rawImage(p.ref||'photo-'+p.id)+'" alt="'+escape(p.title)+'"><p>'+escape(p.title)+' · '+(p.detail?escape(p.detail):creditLine(p))+'</p>';
  h.querySelector('.close').onclick=closeDialog
 }
 function closeDialog(){box.hidden=true;$('lightview').hidden=true;$('help').hidden=true}
 function dialog(legal=false){
  box.hidden=false;$('lightview').hidden=true;const h=$('help');h.hidden=false;
  h.innerHTML='<div class="fileHead"><div><div class="en">Dongguan &nbsp; / &nbsp; Urban Atlas</div><strong>'+(legal?'来源与许可':'浏览与控制')+'</strong></div>'+closeButton+'</div>'+(legal?
  `<p>© OpenStreetMap contributors · ODbL 1.0<br>OpenStreetMap 地物与路网，摘取自 Geofabrik 广东省数据。openstreetmap.org/copyright</p>
  <p>Contains modified Copernicus Sentinel data 2026. Sentinel-2 L2A · 2026-11-29 · T49QGF<br>原像元 10 米。地表经重投影和调色，未使用在线瓦片。</p>
  <p>Copernicus DEM GLO-30 · 数字表面模型经滤波与拼接。<br><span class="small">produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA&#59; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</span></p>
  <p>CBMF v2 · Zheng, Yue 等，2026。DOI 10.5281/zenodo.18595960。建筑功能与足迹经裁切、去重和分类。预测楼高源于 Che, Yangzi 等的 3D-GloBFP，DOI 10.5281/zenodo.11397014。均为 CC BY 4.0，creativecommons.org/licenses/by/4.0/。</p><div class="status">区域为 8.40 × 6.24 km。53,902 栋普通楼中，6 栋采用 OSM 高度，82 栋由层数推算，53,616 栋使用预测高度，198 栋按分区估高。未做现场测量。桥高、建筑用途和水下结构含推定。各地理数据及照片分别遵守各自的许可。请勿依据本景测绘、导航或通航。</div>
  <p>少量馆名使用 Noto Sans SC 字形轮廓。© 2014–2021 Adobe，SIL OFL 1.1。<details><summary>字体许可</summary><p class="small">${escape($('ofl').textContent)}</p></details></p>
  <p>44 张 Wikimedia Commons 实景照片按各自许可使用。作者、许可网址和原始条目见各地标与黄旗山档案的「依据」。另有 12 张外观双视图和 12 张专属四区板由 Seedream 5.5 生成。原始实拍、AI 推演、材质试样分列。涉及相同方式共享的改编图沿用对应署名许可，见「生成记录与输入来源」。</p>
  <details><summary>Three.js r180 · MIT</summary><p class="small">${escape($('mit').textContent)}</p></details>`:
  `<p>从莞水岸边望向黄旗山，沿市中心的广场和鸿福路寻找 12 处地标。点地标或搜索名称，查看照片与模型材质。</p><table><tr><td>左键拖动 · 单指</td><td>旋转视角</td></tr><tr><td>右键拖动 · 双指</td><td>平移</td></tr><tr><td>滚轮 · 双指捏合</td><td>缩放</td></tr><tr><td>1 – 4　/　H</td><td>切换机位　/　全景</td></tr><tr><td>/　/　N</td><td>搜索　/　切换日夜</td></tr><tr><td>空格　/　F</td><td>暂停动态　/　净景</td></tr><tr><td>Esc</td><td>退出净景或关闭浮层</td></tr></table>
  <p>每幕 12 秒。夜景中可拖动时间条，或单独暂停灯光秀。底部暂停键控制全城动态。</p><p class="small">地理北向见罗盘，点击可朝北。比例尺估算相机目标处的水平距离。第 2 机位从旗峰一侧朝西南偏西看向中心城区。</p>`);
  h.scrollTop=0;h.querySelector('.close').onclick=closeDialog
 }
 box.onclick=e=>{if(e.target===box)closeDialog()};
 $('manual').onclick=()=>dialog(false);$('credits').onclick=()=>dialog(true);
 panel.innerHTML='<div class="kicker">场景图层<button id="resetLayers">全部显示</button></div>'+Object.entries(layerNames).map(([k,n])=>'<button class="choice" aria-pressed="true" data-layer="'+k+'">'+n+'<i class="check"></i></button>').join('')+'<div class="sep"></div><button class="choice" id="eco" aria-pressed="false">轻量画质<i class="check"></i></button>';
 function setLayer(k,v){
  if(!groups[k])return;
  groups[k].visible=v;const b=panel.querySelector('[data-layer="'+k+'"]');if(b)b.setAttribute('aria-pressed',String(v));
  if(k==='tags')$('tags').hidden=!v;
  app.invalidate()
 }
 panel.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>setLayer(b.dataset.layer,!groups[b.dataset.layer].visible));
 $('resetLayers').onclick=()=>Object.keys(layerNames).forEach(k=>setLayer(k,true));
 $('eco').onclick=()=>{const v=$('eco').getAttribute('aria-pressed')!=='true';$('eco').setAttribute('aria-pressed',String(v));app.eco(v)};
 $('layers').onclick=()=>{hideSuggest();if(!panel.hidden)hideLayers();else{panel.hidden=false;$('layers').setAttribute('aria-expanded','true')}};
 document.addEventListener('pointerdown',e=>{
  if(!panel.contains(e.target)&&!$('layers').contains(e.target))hideLayers();
  if(!$('searchBox').contains(e.target))hideSuggest()
 });
 $('plus').onclick=()=>app.zoom(.68);$('minus').onclick=()=>app.zoom(1.46);
 $('north').onclick=()=>app.north();$('home').onclick=()=>go(0);
 function night(v){
  $('night').setAttribute('aria-pressed',String(v));$('day').setAttribute('aria-pressed',String(!v));$('movie').hidden=!v;$('tip').hidden=v;
  app.night(v)
 }
 $('day').onclick=()=>night(false);$('night').onclick=()=>night(true);
 const timeline=$('timeline');
 timeline.oninput=()=>{U.uTime.value=+timeline.value;app.invalidate()};
 function playback(){
  $('play').innerHTML=icon(animated.show&&animated.all?'pause':'play');
  $('freeze').innerHTML=icon(animated.all?'pause':'play')+'<span>'+(animated.all?'暂停':'继续')+'</span>';
  $('freeze').setAttribute('aria-label',animated.all?'暂停全部动态':'继续全部动态');
  $('freeze').title=animated.all?'暂停全部动态':'继续全部动态';
 }
 $('freeze').onclick=()=>{animated.all=!animated.all;if(animated.all)animated.show=true;playback()};
 $('play').onclick=()=>{if(!animated.all){animated.all=true;animated.show=true}else animated.show=!animated.show;playback()};playback();
 function clean(v,hard=false){document.body.classList.toggle('clean',v);$('restore').hidden=!v||hard}
 $('hideUI').onclick=()=>clean(true);$('restore').onclick=()=>clean(false);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   if(!box.hidden)closeDialog();else if(!panel.hidden)hideLayers();else if(document.body.classList.contains('clean'))clean(false);else closeFile();
   return
  }
  if(e.target===q||e.ctrlKey||e.altKey||e.metaKey||!box.hidden)return;
  const key=e.key.toLowerCase();
  if(key==='/'){e.preventDefault();if(innerWidth<=740)closeFile();q.focus();return}
  if(key>='1'&&key<='4')go(Number(key)-1);
  if(key==='n')night(!U.uNight.value);
  if(key==='h')go(0);
  if(key==='f')clean(!document.body.classList.contains('clean'));
  if(key===' '&&e.target!==timeline){e.preventDefault();$('freeze').click()}
 });
 const list=[1,12,5,3,2,10,11,9,6,7,8,4].map(id=>{
  const c=cards[id-1];return {id,label:c.name,point:V(...c.pos,c.bounds[2][1]+9)}
 });
 list.splice(1,0,{id:13,label:park.name,point:V(...park.pos,194.4)});
 list.push({id:0,label:'东莞水道',point:V(-1668,2237,6),view:3});
 for(const item of list){let b=document.createElement('button');b.className='pin'+(item.id?'':' place');
 b.innerHTML='<b>'+item.label+'</b><i></i>';b.onclick=()=>item.id?openFile(item.id):go(item.view);
 $('tags').append(b);item.el=b}
 let tick=0;
 function update(){
  const t=mod(U.uTime.value,48),phase=Math.floor(t/12);
  if(U.uNight.value){
   $('movieTitle').textContent=names[phase];$('act').textContent='ACT '+['I','II','III','IV'][phase];$('clock').textContent=t.toFixed(1).padStart(4,'0')+' / 48 s';timeline.value=t;timeline.style.setProperty('--prog',t/48*100+'%');
  }
  if(document.body.classList.contains('clean'))return;
  const W=innerWidth,H=innerHeight,wide=W>740;
  $('arrow').style.transform='rotate('+(controls.getAzimuthalAngle()*180/Math.PI)+'deg)';
  const distance=camera.position.distanceTo(controls.target),mpp=distance*2*Math.tan(camera.fov/360*Math.PI)/H;
  const scale=[.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(x=>x<88*mpp).at(-1)||1;
  $('scale').style.width=Math.max(24,scale/mpp)+'px';$('scale').children[0].textContent=scale>=1000?scale/1000+' km':scale+' m';
  if(!groups.tags.visible)return;
  const taken=[];
  const hideAll=!groups.architecture.visible;
  const sorted=pinned?[...list].sort((a,b)=>(b.id===pinned)-(a.id===pinned)):list;
  for(const it of sorted){
   const p=it.point.clone().project(camera),x=(p.x+1)*.5*W,y=(1-p.y)*H*.5,b=it.el;
   const half=it.label.length*6.5+14,ymin=wide?(x-half>Math.min(413,W*.34)&&x+half<W-(W>1100?558:448)?74:128):file.hidden?164:68,maxx=file.hidden||!wide?W-53:W-420;
   const far=distance<500&&it.point.distanceTo(controls.target)>distance*1.83||it.point.distanceTo(camera.position)>Math.max(1300,distance*(distance>2500?1.52:1.81));
   let ok=p.z>0&&p.z<1&&x>half+10&&x+half<maxx&&y>ymin&&y<(wide?H-112:file.hidden?H-(U.uNight.value?184:110):H*.51)&&!far&&!(it.id&&hideAll)&&(!it.id?distance>390:true);
   if(ok&&taken.some(a=>Math.abs(x-a.x)<half+a.half+25&&Math.abs(y-a.y)<88))ok=false;
   if(ok&&taken.length>=(wide?4:3))ok=false;
   if(ok&&(!pinned||it.id!==pinned)&&app.occluded(it))ok=false;
   b.hidden=!ok;
   if(ok){taken.push({x,y,half});b.classList.toggle('focus',it.id!==0&&it.id===pinned);b.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)'}
  }
 }
 return {go,mark,update,clean,night,setLayer,closeFile,openFile,playback,selected:()=>pinned}
}