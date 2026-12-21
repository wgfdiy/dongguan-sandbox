import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U,V,$,un,decode,pad,aa,ramp,attachShader,loadMesh,texture,readJSON,clamp} from './core.js';
const vw='varying vec3 vPlace;\n',decl='uniform float uTime, uNight;\n',assign='vPlace=(modelMatrix*vec4(transformed,1.)).xyz;\n';
function rooms(){
 const width=1024,contents=new Uint8Array(width*width);
 let state=173177;
 function rand(){return (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296}
 for(let v=0;v<128;v++){
  let floor=rand()*.33+.32;
  for(let u=0;u<128;u++){
   if((u%6)===0)floor=rand()*.29+.32;
   const level=rand()>floor?.018+.062*rand():.4+rand()*.59;
   for(let y=0;y<8;y++)for(let x=0;x<8;x++) {
    const pane=y<=1?.047:x===0?.137:y===7?.18:x===4?.63:1.;
    contents[(8*v+y)*width+8*u+x]=Math.round(255*level*pane);
   }
  }
 }
 const tx=new T.DataTexture(contents,width,width,T.RedFormat);
 tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;
 tx.generateMipmaps=true;tx.anisotropy=4;tx.needsUpdate=true;return tx
}
U.uWindows=un(rooms());
function groundMat(key,col,rough,met,geom,sat,ao){
 const subject=key==='ground';const lawn=key==='lawn'||key==='beds'||key==='streetlawn';const lane=['asphalt','span','road'].includes(key);
 const tile=key==='streetwalk'||key==='peakStone'||key==='square'||key==='promenade'||key==='pavement'||key==='walk';
 const mat=new T.MeshStandardMaterial({color:col,roughness:rough,metalness:met,side:T.FrontSide,flatShading:key!=='ground'});
 let code=`
 vec2 en=vec2(vPlace.x,-vPlace.z);vec2 cell=(en+vec2(3600.,1800.))/vec2(8400.,6240.);
 float shadow=texture2D(uTouch,cell).r;
 vec2 pAve=en*mat2(.972,.236,-.236,.972);
 float pool=texture2D(uPools,cell).r;
 float siteVar=hash21(floor((pAve+.5)*.065));float fleck=hash21(floor((pAve+.57)*.276));
 diffuseColor.rgb*=mix(.944,1.071,hash21(floor(en*2.))*(1.-smoothstep(.6,2.0,length(fwidth(en)))));
 `;
 if(subject){
 code+=`
  vec3 rgb=texture2D(uSatellite,cell).rgb;
  float luma=dot(rgb,vec3(.2126,.7152,.0722));
  float green=smoothstep(.005,.065,rgb.g-rgb.r*.99)*smoothstep(.0,.046,rgb.g-rgb.b);
  vec3 land=mix(vec3(luma),rgb,.65)*.66+vec3(.103,.115,.108);land=land/(1.+land*1.15);
  land*=.956+.077*(siteVar-.27)+.106*(fleck-.44)*(1.-smoothstep(.88,7.,length(fwidth(en))));
  land=mix(land,vec3(.056,.122,.053)+rgb*.54,green);
  land=mix(land,rgb*.93+vec3(.033,.075,.032),smoothstep(12.,73.,vPlace.y));
  diffuseColor.rgb=land*mix(1.,.81,uNight);
 `;
 }else if(lawn){
  code+=`vec3 base=texture2D(uSatellite,cell).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,base*1.23,.165);
   float lawnTexture=.915+.087*siteVar+.126*fleck*(1.-smoothstep(1.5,6.,length(fwidth(en))));
   diffuseColor.rgb*=lawnTexture;`
   if(key==='streetlawn')code+=`
   float moss=honeycomb(en*.91)*.28+honeycomb(en*.23)*.72;
   float tuft=honeycomb(en*4.87)*.22+.87;
   diffuseColor.rgb=mix(diffuseColor.rgb*.746,vec3(.033,.099,.023)+vec3(.068,.098,.025)*moss,.65)*mix(1.,tuft,1.-smoothstep(.09,.31,length(fwidth(en))));
  `;
 }else if(tile){
  code+=`float curb=tiled(pAve,.68);float edging=tiled(pAve,.0625);
  float jointLine=tiled(pAve*.038,1.);
  float tint=hash21(floor(pAve*.68))-.5;
  diffuseColor.rgb*=(.943+.071*siteVar+.095*tint*(1.-smoothstep(.55,2.6,length(fwidth(en)))))*(1.-.196*curb)*(1.-.19*edging)*(1.-.09*jointLine);
  diffuseColor.rgb*=vec3(.979,.983,.975);`;
  if(key==='streetwalk')code+=`float dgStoneJoint=tiled(pAve*.88,.78);diffuseColor.rgb*=.837+.20*honeycomb(en*.192)-.17*dgStoneJoint;`;
 }else if(lane){
  code+=`
    float laneDiff=.906+.119*honeycomb(en*.064)+.062*honeycomb(en*.49);
    float grain=(hash21(floor(en*24.))-.5)*(1.-smoothstep(.009,.083,length(fwidth(en))));
    diffuseColor.rgb*=laneDiff*(.947-uNight*.37)+.225*grain;
  `;
 }
 if(key!=='span')code+='diffuseColor.rgb*=shadow;\n';
 if(key.startsWith('peak')){
  const glow=key==='peakRed'?'vec3(1.95,.062,.006)':key==='peakGold'?'vec3(.51,.191,.032)':key==='peakRail'?'vec3(.137,.092,.047)':'vec3(.002,.004,.008)';
  return attachShader(mat,'lantern-'+key,U,vw,vw+decl+aa+ramp,assign,
   key==='peakStone'?'diffuseColor.rgb*=.95-.158*tiled(vPlace.xz,1.64);':'',undefined,
   'outgoingLight+=uNight*('+glow+'*(1.+.37*smoothstep(11.,12.5,uTime)*(1.-smoothstep(20.,24.,uTime)))+dgCue(vPlace)*.041);')
 }
 if(['zebra','dash','edge','median'].includes(key)){
  mat.emissive.set(key==='median'?0x463220:0x303537);mat.emissiveIntensity=.63;
  mat.transparent=true;mat.depthWrite=false;
  return attachShader(mat,'road-paint',U,vw,vw,assign,
   'vec2 proj=fwidth(vPlace.xz);float pixel=max(proj.x,proj.y);float reach=length(vPlace-cameraPosition);diffuseColor.a*=mix(.985,.092,smoothstep(.173,1.108,pixel))*(1.-smoothstep(1850.,2670.,reach));');
 }
 if(!lane&&!tile&&!lawn&&!subject)return mat;
 const edgeLight=lane?.257:tile?.212:lawn?.065:.103;
 const warm=`vec3 falloff=vec3(1.14,.61,.233)*pool*(.30+.70*pool);
   outgoingLight+=uNight*(falloff*${edgeLight}*(.51+.49*shadow)+pool*vec3(.009,.016,.019)+${lane?'vec3(.014,.012,.011)':'vec3(0.)'});`;
 return attachShader(mat,'ground-'+key,{...U,uSatellite:un(sat)},vw,vw+decl+'uniform sampler2D uTouch,uSatellite,uPools;\n'+aa+ramp,assign,code,undefined,warm);
}
export const specs={
 peakPavilion:['architecture',0xb8b6ac,.76,.03],peakRoof:['architecture',0x776357,.83,.025],
 peakStone:['architecture',0x948f88,.82,.03],peakTile:['architecture',0x675746,.62,.27],peakRail:['architecture',0xc2bfb0,.76,.03],
 peakRed:['architecture',0xc22b27,.41,.15],peakGold:['architecture',0xedbd63,.36,.63],
 bedrock:['river',0x45554c,.97,0],ground:['land',0xffffff,.99,0],skirt:['land',0x445a60,.94,0],banks:['river',0x756c5a,.84,.01],
 lawn:['land',0x557444,.97,0],pavement:['land',0xb1afa4,.82,.02],beds:['land',0x658044,.94,0],
 streetlawn:['roads',0x527435,.97,0],streetwalk:['roads',0xaba89c,.90,.01],streetside:['roads',0x858379,.84,.01],
 sports:['land',0x54806d,.91,.01],track:['land',0xa26e5b,.91,.01],square:['land',0xbdbbb1,.72,.07],promenade:['land',0xb2a184,.78,.01],
 curb:['roads',0x73736e,.86,.02],asphalt:['roads',0x3a424b,.83,.03],walk:['roads',0x928e80,.81,0],road:['roads',0x3d464e,.82,.03],span:['roads',0x41484d,.79,.06],
 guard:['roads',0xa5a8a2,.53,.21],pier:['roads',0x939792,.8,.03],edge:['roads',0xadaea4,.59,.08],median:['roads',0xc5a357,.73,.05],zebra:['roads',0xcdcdc3,.69,.04],dash:['roads',0xc3c3b6,.69,.04],
 roof:['blocks',0xa8a8a1,.63,.06],detail:['blocks',0x959d9d,.58,.21],balcony:['blocks',0xc7c8bf,.73,.06],parapet:['blocks',0xb5b7b0,.67,.09],
 officeCrown:['blocks',0x465f6d,.337,.42],units:['blocks',0xbec3bf,.53,.21],sills:['blocks',0x697e86,.4,.29]
};
function cutIntoCells(geometry,size){
 const index=geometry.index.array,attrs=geometry.attributes,parts=new Map();
 const p=attrs.position.array;
 for(let i=0;i<index.length;i+=3){
  const j=index[i]*3;const key=Math.floor((p[j]+5400)/size)*100+Math.floor((p[j+2]+5400)/size);
  if(!parts.has(key))parts.set(key,[]);
  parts.get(key).push(index[i],index[i+1],index[i+2]);
 }
 const result=[];
 for(const [key,l] of parts){
  const g=new T.BufferGeometry();for(const [k,att] of Object.entries(attrs))g.setAttribute(k,att);
  g.setIndex(l);const bb=new T.Box3();const v=new T.Vector3();
  for(const id of l)bb.expandByPoint(v.fromArray(p,id*3));
  g.boundingBox=bb;g.boundingSphere=bb.getBoundingSphere(new T.Sphere());result.push(g)
 }
 return result
}
export async function makeGround(scene,groups,blockData){
 groups.land=new T.Group();scene.add(groups.land);
 const [sat,ao,pools]=await Promise.all([texture('sat'),texture('contact','jpeg',true),texture('pools','jpeg',true)]);
 U.uPools.value=pools;
 U.uTouch.value=ao;const limited=[];const all=[];
 const nearest={streetside:1530,curb:1810,officeCrown:3900,edge:2760,dash:2840,zebra:2150,median:4400,units:710,sills:925,balcony:1870,parapet:1490,guard:2600,detail:2600};
 await Promise.all(Object.entries(specs).map(async([k,[which,col,rough,met]])=>{
  const g=await loadMesh(k);
  let m;
  if(k==='banks'){
   const packed=new Uint16Array(await decode("bank-shade"));
   const a=new Float32Array(packed.length);
   for(let i=0;i<packed.length;i++)a[i]=T.DataUtils.fromHalfFloat(packed[i]);
   const buf=new T.InterleavedBuffer(a,8);
   g.setAttribute('stoneTone',new T.InterleavedBufferAttribute(buf,4,0));
   g.setAttribute('reach',new T.InterleavedBufferAttribute(buf,4,4));
   m=new T.MeshStandardMaterial({color:0xffffff,metalness:.015,roughness:.92,side:T.FrontSide,flatShading:true});
   const attr='varying vec4 vTint,vMeta;\n';
   attachShader(m,'riverbank',U,vw+attr+'attribute vec4 stoneTone,reach;\n',vw+decl+attr+aa+ramp,
    assign+'vTint=stoneTone;vMeta=reach;',`
    vec2 along=vec2(vPlace.x*.812-vPlace.z*.699,vPlace.y);
    float size=length(fwidth(along));float local=1.-smoothstep(.36,1.74,size);
    float wet=smoothstep(-.06,.487,vMeta.x);
    vec2 band=along*vec2(1.341,2.58);
    float irregular=honeycomb(along)*.37+honeycomb(along*2.768)*.24+honeycomb(along*6.38)*.19*local;
    float rocks=honeycomb(vPlace.xz*.31+vPlace.y*.18);
    float stain=1.-.54*(1.-wet)*(.62+.41*rocks);
    float urban=vMeta.w;
    float lines=urban*tiled(band,.78);
    float soil=1.+(irregular-.412)*(.51+.43*local)+.272*(rocks-.48);
    vec3 stone=vTint.rgb*stain*mix(soil,(.89+.11*rocks+.079*irregular)*(1.-.36*lines),urban);
    float overgrowth=smoothstep(.45,.85,rocks*.46+irregular*.66)*vMeta.y*smoothstep(.31,1.38,vMeta.x);
    diffuseColor.rgb=mix(stone,vec3(.055,.139,.048),overgrowth*.89);`);
  }else if(which==='blocks'){
   m=new T.MeshStandardMaterial({color:col,roughness:rough,metalness:met,flatShading:true});
   if(k==='roof'){
    const buildings=await blockData,vs=g.attributes.position.array;
    const colv=new Float32Array(vs.length),uv=new Float32Array(vs.length),types=['87979f','b3b3ae','adaea7','afa99f','849aa5'];
    // Roof positions follow the same ring structure and row order as the wall mesh.
    let vert=0;
    const ink=new T.Color();
    for(let bid=0;bid<buildings.length;bid++){
     const [kind,,,ps,,,[x,y,,ang]]=buildings[bid],radians=ang*Math.PI/180,cc=Math.cos(radians),ss=Math.sin(radians);
     const shade=.812+.357*(.5+.5*Math.sin(bid*157.34));
     ink.set('#'+types[kind]).multiplyScalar(shade);
     for(const pt of ps){
      if(Math.abs(vs[vert]-pt[0])>.008||Math.abs(vs[vert+2]+pt[1])>.008)throw Error('屋面索引与街区不匹配 '+bid);
      const dx=pt[0]-x,dy=pt[1]-y;
      uv[vert]=cc*dx+ss*dy;uv[vert+1]=-ss*dx+cc*dy;uv[vert+2]=kind;
      ink.toArray(colv,vert);vert+=3
     }
    }
    if(vert!==vs.length)throw Error('屋面顶点数与街区不匹配');
    g.setAttribute('color',new T.BufferAttribute(colv,3));g.setAttribute('roofCoord',new T.BufferAttribute(uv,3));m.vertexColors=true;m.color.set(0xffffff);
    const roofVars='varying vec3 vRoof,vPulse;\n';
    attachShader(m,'caps-v3',{...U,uSat:un(sat)},vw+decl+roofVars+'attribute vec3 roofCoord;\n'+ramp,vw+decl+roofVars+'uniform sampler2D uSat;\n'+aa+ramp,assign+'vRoof=roofCoord;vPulse=dgCue(vPlace);',
    `vec2 r=vRoof.xy; float kind=vRoof.z;
     float f=length(fwidth(r));
     float near=1.-smoothstep(.09,.72,f);
     float terrace=tiled(r,.209)*(1.-smoothstep(1.15,3.56,f));
     float path=(1.-smoothstep(.08,.3+f*.28,min(abs(r.x),abs(r.y))))*(1.-smoothstep(.41,2.36,f));
     float dust=honeycomb(vPlace.xz*.106)*.137+honeycomb(r*.361)*.047*near;
     vec2 geo=(vec2(vPlace.x,-vPlace.z)+vec2(3600.,1800.))/vec2(8400.,6240.);
     vec3 satellite=texture2D(uSat,geo).rgb;
     float lum=dot(satellite,vec3(.266,.66,.074));
     vec3 colorant=clamp((satellite+.11)/(lum+.11),vec3(.68),vec3(1.29));
     vec3 concrete=diffuseColor.rgb*(.75+.24*smoothstep(.031,.39,lum)+dust)*mix(vec3(1.),colorant,kind>3.5?.65:.452);
     float coarse=panel(r.x*.091+.12,.055,fwidth(r.x)*.091);
     float ribs=tiled(r*vec2(1.84,.046),1.)*near;
     float steel=kind>3.5?1.:0.;
     float lines=mix(1.-.153*terrace,1.-.19*ribs-.172*coarse,steel);
     diffuseColor.rgb=concrete*(lines+.062*path);`,undefined,
    `outgoingLight+=uNight*(vPulse*.007+vec3(.001,.002,.004));`)
    }else if(k==='units'||k==='sills'||k==='balcony'||k==='officeCrown'||k==='detail'){
    const accent=k==='officeCrown';
    // Closely spaced horizontal fins and the crown beneath should share a distant, area-averaged finish.
    const farTint=k==='sills'||accent?'vec3(.069,.101,.127)':k==='detail'?'vec3(.168,.182,.19)':'vec3(.225,.232,.227)';
    const amount=k==='sills'?'.94':accent?'.79':k==='detail'?'.43':'.31';
    attachShader(m,'minor-detail-'+k,U,vw+decl+ramp+'varying vec3 vPulse;\n',vw+decl+'uniform float uPixelAngle;varying vec3 vPulse;\n',assign+'vPulse=dgCue(vPlace);','',undefined,
     'float d=length(vViewPosition)*uPixelAngle;float micro=smoothstep(.067,.51,d);outgoingLight=mix(outgoingLight,clamp(outgoingLight,vec3(.018),vec3(.145)),micro*.84*(1.-uNight));outgoingLight=mix(outgoingLight,'+farTint+',smoothstep(.16,.83,d)*'+amount+'*(1.-uNight));'+(accent?'outgoingLight+=uNight*(vPulse*.121+vec3(.017,.041,.067));':''))
   }else if(k==='parapet'){
    attachShader(m,'parapets',U,vw+decl+ramp+'varying vec3 vPulse;\n',vw+decl+'varying vec3 vPulse;\n',assign+'vPulse=dgCue(vPlace);','',undefined,
    `outgoingLight+=uNight*(vPulse*.235+vec3(.097,.071,.047));`)
   }
  }else m=groundMat(k,col,rough,met,g,sat,ao);
  const line=['zebra','dash','edge','median'].includes(k);
  if(line){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1}
  const parts=nearest[k]?cutIntoCells(g,k==='guard'||line?1800:950):k==='roof'?cutIntoCells(g,1500):[g];
  for(const piece of parts){
   const o=new T.Mesh(piece,m);o.name=k;if(k.startsWith('peak'))o.userData.site=13;o.castShadow=k.startsWith('peak')||['roof','officeCrown','detail','span','guard','pier','ground'].includes(k);
   o.receiveShadow=!line;
   if(nearest[k])limited.push([o,nearest[k]]);
   if(line)o.renderOrder=4;
   groups[which].add(o);all.push(o);
  }
 }));
 return {all,update(camera){for(const [o,dist] of limited){
  const box=o.geometry.boundingSphere;o.visible=box.center.distanceToSquared(camera.position)<(dist+box.radius)**2;
 }}};
}
const vars=`
 varying vec4 vLot;
 flat varying vec3 vFields; varying vec3 vPlace,vLight;
 uniform float uTime,uNight;
`;
function ordinaryMaterial(){
 const mat=new T.MeshStandardMaterial({roughness:.6,metalness:.11,side:T.FrontSide});
 const decls=vars+'attribute vec4 section;attribute vec3 fields;\n'+ramp;
 const vert=`
 vLot=section;vFields=fields;
 vPlace=(modelMatrix*vec4(transformed,1.)).xyz;
 vLight=dgCue(vPlace);
 `;
 const body=`
  float kind=vFields.x,seed=vFields.y,wColumns=vFields.z;
  float h=vLot.z;float at=vLot.y;float edgeDist=min(vLot.x,vLot.w-vLot.x);float above=h-at;
  bool office=kind<.5,home=kind>.5&&kind<1.5,shop=kind>1.5&&kind<2.5,village=kind>2.5&&kind<3.5,industrial=kind>3.5;
  float storey=office?4.04:home?3.12:shop?3.69:village?3.14:5.13;
  float floors=max(1.,floor(h/storey+.5));
  vec2 grid=vec2(vLot.x/max(vLot.w,.08)*wColumns,at*floors/h);
  vec2 footprint=fwidth(grid);
  float fp=max(footprint.x,footprint.y);
  float px=max(.015,fwidth(at)),ex=max(.02,fwidth(vLot.x));
  float ease=smoothstep(.163,.57,fp);
  vec2 id=floor(grid);
  float q=mix(hash21(id+vec2(seed*377.1,seed*311.9)),.48,ease);
  float suiteFade=smoothstep(.37,1.17,fp);
  float occupied=texture2D(uWindows,(grid+floor(seed*911.76))*(1./128.)).r;
  float sectionGlow=honeycomb(grid*vec2(.333,.69)+seed*1193.48);
  float suiteGlow=honeycomb(grid*vec2(.17,.29)+seed*173.22);
  float skyline=mix(mix(sectionGlow,suiteGlow,smoothstep(.52,1.75,fp)),min(1.,occupied*1.77+.123),.696);
  float unit=mix(hash21(floor(id*vec2(.33334,.5))+seed*212.),skyline,max(suiteFade,.38*ease));
  float vertical=panel(grid.x,office?.477:home?.331:shop?.374:village?.289:.458,footprint.x);
  float horizontal=panel(grid.y+.052,office?.418:home?.298:shop?.328:village?.245:.182,footprint.y);
  float mask=vertical*horizontal;
  float mixTo=office?.751:home?.401:shop?.493:village?.264:.325;
  mask=mix(mask,mixTo,.703*smoothstep(.186,.646,fp));
  float shopfront=shop?1.-smoothstep(3.68-px,4.38+px,at):0.;
  mask=mix(mask,panel(grid.x,.445,footprint.x)*panel(at*.251,.402,px*.25),shopfront);
  float rail=aaBar(abs(fract(grid.y)-.149),.034,footprint.y)*(1.-ease);
  float jamb=aaBar(abs(fract(grid.x)-.5),.018,footprint.x)*(1.-ease);
  float cover=panel(grid.x+.392,.082,footprint.x)*panel(grid.y-.15,.117,footprint.y)*(1.-ease);
  float returnWall=aaBar(edgeDist,office?.25:.41,ex);
  vec3 tint=office?mix(vec3(.182,.265,.307),vec3(.369,.459,.49),seed):
   home?mix(vec3(.43,.429,.39),vec3(.77,.718,.618),seed):
   shop?mix(vec3(.332,.335,.326),vec3(.68,.627,.535),seed):
   village?mix(vec3(.412,.415,.389),vec3(.706,.687,.636),seed):
   mix(vec3(.239,.298,.33),vec3(.483,.54,.556),seed);
  tint*=.821+.179*smoothstep(.0,6.2,at);
  if(village)tint*=1.-.071*tiled(vLot.xy,1.76);
  if(industrial)tint*=1.-.138*tiled(vec2(vLot.x,vLot.y*.021),2.);
  vec3 glass=office?mix(vec3(.045,.114,.157),vec3(.155,.257,.289),seed):vec3(.071,.124,.142);
  glass*=.521+.44*q+.32*unit;
  float occl=.607+.393*smoothstep(.16,8.,at);
  float facadeNear=1.-smoothstep(.051,.244,fp);
  float blade=panel(grid.x*2.+.5,.019,footprint.x*2.)*facadeNear;
  float frameH=aaBar(abs(fract(grid.y+.052)-.627),.017,footprint.y)*facadeNear;
  float ledge=aaBar(abs(fract(grid.y+.052)-.157),.041,footprint.y)*facadeNear;
  float frameDuty=home?.64:village?.49:shop?.46:industrial?.53:.246;
  float shadeBorder=1.-.39*ledge;
  float fabric=smoothstep(.42,.51,unit)*(1.-smoothstep(.49, .59,fract(grid.x+.5)))*facadeNear;
  vec3 frameAl=office?vec3(.31,.383,.392):vec3(.25,.268,.29);
  vec3 glassRef=mix(glass,vec3(.34,.309,.246),fabric*(home?.28:village?.19:.057));
  glassRef=mix(glassRef,frameAl,clamp((blade*.946+frameH)*frameDuty,0.,1.));
  tint*=1.-.064*facadeNear*tiled(vec2(vLot.x*.65,grid.y*2.),1.);
  diffuseColor.rgb=mix(tint,glassRef,mask)*occl*shadeBorder;
  if(office)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.47,.49),returnWall*.38+(1.-vertical)*.24);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.323,.39,.405),jamb*mask*.47);
  diffuseColor.rgb*=1.-(home?.34:.18)*rail;
  if(home||village)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.256,.287,.267),cover*.52);
  if(shop){
   float sillMark=aaBar(abs(at-3.675),.246,px);
   float glazedStrip=panel(grid.x*2.7,.031,footprint.x*2.7);
   diffuseColor.rgb*=1.-.21*glazedStrip*shopfront*facadeNear;
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.097,.118,.116),vec3(.291,.21,.159),seed),sillMark*.81*(1.-ease));
  }
  float roof=aaBar(abs(above-.29),.25,px);
  float corner=aaBar(edgeDist,.195,ex);
  float mullion=(1.-vertical)*.345;
  float stripe=(.34+.66*panel(grid.y* .133+.4,.173,footprint.y*.133));
  float intensity=office?.84+.59*seed:home?.48+.475*seed:shop?.55+.57*seed:village?.42+.38*seed:.52+.398*seed;
  float sectionOn=mix(smoothstep(.311,.826,skyline),occupied*1.45,.63);
  float border=smoothstep(.015,.044+min(.24,fp*.961),min(abs(fract(grid.x+.5)-.5),abs(fract(grid.y+.5)-.5)));
  float windowLit=mix(min(.51,occupied),smoothstep(.485,.675,q*.62+unit*.38),mix(border,1.,ease));
  float lit=mix(windowLit,(.085+.849*sectionOn)*(.69+.57*seed),ease)*(.594+.51*unit);
  float windowCells=mix(.147+1.137*lit,.117+(.149+.7*seed)*(.18+sectionOn*1.87),ease);
  float circuit=mix(.22+unit*1.233,.32+.71*seed+.251*unit,ease);
  vec3 interior=mix(vec3(1.,.464,.131),vec3(.486,.705,1.0),smoothstep(.72,.97,unit+.13*seed));
  vec3 warm=interior*(.009+.702*lit)*mask*(office?.95:home?.852:shop?.834:village?.598:.744)+shopfront*vec3(.544,.24,.062)*mask;
  float trim=roof*.721+corner*.347+rail*.178+(office?mullion*.41:.009);
  float node=.5+.5*sin(seed*137.21+kind*2.61);
  vec3 glow=warm*1.18+(vec3(.108,.081,.047)+vLight*intensity*.84)*trim*(.38+.84*node)+vLight*intensity*(mask*(.083+.61*stripe)*windowCells*circuit+.004);
  glow*=.514+.602*node;
  glow+=roof*(vLight*.185+vec3(.119,.079,.033))*(.34+node*.94);
  glow*=mix(.78,1.12,.5+.5*dot(normalize(vNormal),normalize(vec3(.715,.193,.298))));
  diffuseColor.rgb*=1.+(skyline-.5)*(.127+.175*mask);
  if(industrial||village)diffuseColor.rgb*=.91+.14*seed;
 `;
 attachShader(mat,'ordinary-city-7',U,decls,vars+'uniform sampler2D uWindows;\n'+aa+ramp,vert,body,undefined,
 `vec3 N=inverseTransformDirection(normal,viewMatrix);
 vec3 eyeSky=reflect(normalize(vPlace-cameraPosition),N);
 float fr=pow(abs(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.)),3.);
 vec3 sheen=mix(vec3(.128,.246,.31),vec3(.465,.702,.861),smoothstep(-.28,.56,eyeSky.y));
 outgoingLight+=sheen*mask*(office?.242:.113)*(.27+.65*fr)*(1.-uNight)+uNight*glow*.72;
 `);
 const orig=mat.onBeforeCompile;
 mat.onBeforeCompile=sh=>{
  orig(sh);
  sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.763,office?.203:.36,mask);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.045,office?.41:.237,mask);')
 }
 return mat
}
export function facades(buildings,group){
 let nEdges=0;
 for(const row of buildings)nEdges+=row[3].length;
 const pos=new Float32Array(nEdges*12),norm=new Float32Array(nEdges*12),section=new Float32Array(nEdges*16),field=new Float32Array(nEdges*12);
 const tiles=new Map(),beacons=[],counts=[0,0,0,0,0];let i=0;
 buildings.forEach(([kind,z,h,ps,ii,lengths,[x,y,d,theta]],id)=>{
  const code=100*Math.floor((x+3950)/1180)+Math.floor((y+1910)/1180);
  let tile=tiles.get(code);
  if(!tile){tile={idx:[],bb:new T.Box3()};tiles.set(code,tile)}
  const {idx,bb}=tile;
  let start=0;
  const seed=Math.abs(Math.sin(id*336.217)*748.24)%1;
  counts[kind]++;
  if(kind===0&&h>87)beacons.push(x,h+(d>6?minRoof(d):1),-y);
  for(let n of lengths){
   for(let j=0;j<n;j++){
    const [u,v]=ps[start+j],[a,b]=ps[start+(j+1)%n],w=Math.hypot(a-u,b-v);
    if(w<.01)continue;
    pos.set([u,z,-v,a,z,-b,a,h,-b,u,h,-v],3*i);
    bb.min.x=Math.min(bb.min.x,u);bb.max.x=Math.max(bb.max.x,u);
    bb.min.z=Math.min(bb.min.z,-v);bb.max.z=Math.max(bb.max.z,-v);
    const modWidth=[2.03,3.33,3.08,2.66,4.66][kind];
    const bands=Math.max(1,Math.round(w/modWidth));
    for(let p=0;p<4;p++){
     const a3=3*(i+p),a4=4*(i+p);
     norm[a3]=(b-v)/w;norm[a3+2]=(a-u)/w;
     field[a3]=kind;field[a3+1]=seed;field[a3+2]=bands;
     section[a4]=p===0||p===3?0:w;section[a4+1]=p>1?h-z:0;section[a4+2]=h-z;section[a4+3]=w;
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);i+=4
   }
   start+=n
  }
  bb.min.y=Math.min(bb.min.y,z);bb.max.y=Math.max(bb.max.y,h);
 });
 function minRoof(d){return Math.min(4,d*.25)+3.21}
 const m=ordinaryMaterial();
 const attrs=[['position',pos,3],['normal',norm,3],['section',section,4],['fields',field,3]].map(([k,v,n])=>[k,new T.BufferAttribute(v,n)]);
 for(const {idx,bb} of tiles.values()){
  const g=new T.BufferGeometry();for(const [key,attr] of attrs)g.setAttribute(key,attr);
  g.setIndex(new T.BufferAttribute(new Uint32Array(idx),1));g.boundingBox=bb;g.boundingSphere=bb.getBoundingSphere(new T.Sphere());
  const mesh=new T.Mesh(g,m);mesh.name='街区立面';mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
 }
 return {beacons,counts}
}

function landmarkMaterial(key,pal,site,board){
 const [name,col,metalness,roughness,kind]=pal[key],legacy=site.id>=10;
 const m=new T.MeshStandardMaterial({color:'#'+col,metalness,roughness,side:T.FrontSide});
 m.name=key+' · '+name;
 const mode=kind==='glass'?1:kind==='metal'?2:kind==='stone'?3:kind==='brick'?4:kind==='wood'?5:kind==='tile'?6:kind==='ceramic'?7:kind==='lighting'?8:kind==='plant'?9:kind==='dark'?10:0;
 const strength=key==='rib'?1.48:key==='sil'?.9:key==='ti'?.52:key==='mesh'?.7:key==='pearl'?.43:key==='bronze'?1.23:key==='moss'?.46:key==='white'?.62:key==='wood'?.67:key==='pond'?.02:1;
 const tile=site.swatches.findIndex(s=>s.key===key),sw=site.swatches[tile];
 m.userData={key,site:site.id,tile,part:sw?.place||'',weight:sw?.mix||0};
 const offsets=new T.Vector4((tile&1)*.5,tile<2?.5:0,sw?.mix||0,1/(sw?.repeat||5));
 const u={...U,uBoard:un(board),uTile:un(offsets),uSurface:un(mode),uHeritage:un(+legacy),uStrength:un(strength),uTower:un(site.id<=2?1:0),uHeight:un(site.bounds[2][1])};
 const v=vwb+decl,vert=assign+`vLight=dgCue(vPlace);vBase=position;vSurfaceN=normal;vMinor=dgMinor;`;
 const frag=`
  vec3 diam=abs(normalize(vSurfaceN));
  vec2 uvw=diam.y>.72?vBase.xz:vec2(diam.x>diam.z?vBase.z:vBase.x,vBase.y);
  vec2 bay=vec2(uvw.x/(uTower>.5?1.66:1.78),uvw.y/(uTower>.5?3.86:3.72));
  vec2 foot=fwidth(bay);float coverage=max(foot.x,foot.y);
  float soft=smoothstep(.186,.655,coverage);
  float cell=mix(hash21(floor(bay)+.146),.47,soft);
  float rooms=texture2D(uWindows,bay*(1./128.)).r;
  float suite=mix(hash21(floor(bay*vec2(.29,1.))+3.1),.118+.193*honeycomb(bay*vec2(.206,.452))+.88*rooms,smoothstep(.234,.67,coverage));
  float lightOn=mix(smoothstep(.482,.632,suite*.57+cell*.43),.063+.167*smoothstep(.421,.74,suite)+1.24*rooms,soft);
  float rail=aaBar(abs(fract(bay.y)-.08),.071,foot.y)*(1.-soft);
  float rib=aaBar(.5-abs(fract(bay.x)-.5),.021,foot.x)*(1.-soft);
  float joint=0.;
  float grain=hash21(floor(uvw*6.83));
  float bumpAmt=(1.-smoothstep(.18,.8,max(fwidth(uvw.x),fwidth(uvw.y))));
  float realGrain=0.;
  if(uTile.z>.0){
   vec2 proj=uvw*uTile.w;
   vec2 tx=dFdx(proj)*.46,ty=dFdy(proj)*.46;
   vec2 mirror=1.-abs(mod(proj,2.)-1.);
   vec2 tileUV=uTile.xy+.023+mirror*.454;
   float lodFade=1.-smoothstep(.034,.16,max(length(tx),length(ty)));
   vec3 sampleRGB=textureGrad(uBoard,tileUV,tx,ty).rgb;
   float lum=dot(sampleRGB,vec3(.2126,.7152,.0722));
   float strength=uTile.z*(.31+.69*lodFade);
   diffuseColor.rgb=mix(diffuseColor.rgb,sampleRGB,strength);
   realGrain=(lum-.42)*lodFade;
  }
  if(uSurface==1.){
   diffuseColor.rgb*=.77+.35*cell+.14*suite;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.226,.34,.415),rib*.8);
   diffuseColor.rgb*=1.-.24*rail;
  }else if(uSurface==3.||uSurface==4.||uSurface==7.){
   vec2 grid=uvw*(uSurface==4.?vec2(2.36,5.36):vec2(.82,1.46));
   if(uSurface==4.)grid.x+=mod(floor(grid.y),2.)*.5;
   joint=tiled(grid,1.);
   diffuseColor.rgb*=1.-.22*joint+(grain-.5)*bumpAmt*.118;
  }else if(uSurface==2.)diffuseColor.rgb*=1.-.068*tiled(uvw*vec2(.62,.29),1.);
  else if(uSurface==5.)diffuseColor.rgb*=1.+.078*sin(uvw.x*48.+sin(uvw.y*1.51+uvw.x))*bumpAmt;
 `;
 const finish=`
 vec3 nn=inverseTransformDirection(normal,viewMatrix);
 vec3 reflecting=reflect(normalize(vPlace-cameraPosition),nn);
 float fresnel=pow(abs(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.)),3.);
 float stripe=smoothstep(-.33,.48,reflecting.y+sin(reflecting.x*8.+reflecting.z*11.)*.092);
 vec3 grad=mix(vec3(.047,.121,.192),vec3(.583,.841,1.12),stripe);
 vec3 pulse=mix(vLight,dgCue(vPlace),.88);
 float strata=.5+.5*cos(vBase.y*.401+uTime*.5235987756+vPlace.x*.019);
 float streetSide=1.-smoothstep(.49,.845,diam.y);
 float atten=.057+.943*streetSide;
 float thinLine=aaBar(abs(fract(bay.y*.26)-.038),.025,foot.y*.26)*(1.-smoothstep(.44,.95,foot.y));
 float pattern=.5+.5*sin(uTime*1.1780972451+vBase.y*.078+vPlace.x*.052-vPlace.z*.05);
 float led=.116+.884*smoothstep(.24,.965,pattern);
 float quality=1.-smoothstep(.34,.88,coverage);
 float wideBay=mix(.048+1.21*lightOn,(.111+.81*strata)*(.23+1.63*lightOn),1.-quality);
 float windowGrid=panel(bay.y-.01,.376,foot.y)*panel(bay.x,.439,foot.x);
 float bands=.165+.835*band(uTime*.25-vBase.y*.0066);
 float vertical=1.-smoothstep(.62,.92,diam.y);
 float head=1.-smoothstep(.32,2.1,abs(uHeight-vBase.y));
 vec3 island=mix(vec3(1.06,.548,.155),vec3(.36,.69,1.01),smoothstep(.58,.91,suite));
 vec3 electric=vec3(.006,.013,.019);
 if(uSurface==1.){
  float almostSky=smoothstep(-.35,.27,reflecting.y+sin(reflecting.z*8.14+reflecting.x*14.3)*.057);
  float turn=sin(reflecting.z*17.66+reflecting.x*36.5);
  float edgeBand=1.-smoothstep(.007,.058,abs(abs(reflecting.x)-.58));
  vec3 daylight=grad*(.45+.86*fresnel)*(.161+.174*cell+.22*stripe);
  daylight+=vec3(.39,.65,.792)*(.04+.12*almostSky)*(.24+.76*stripe)*(.5+.5*turn);
  daylight+=vec3(.21,.26,.32)*(.13+.07*cell)*edgeBand;
  daylight*=mix(.84,1.28,smoothstep(0.,390.,vPlace.y));
  outgoingLight+=daylight*(1.-uNight);
  electric+=island*(.009+.565*lightOn)*windowGrid*atten+vec3(.041,.163,.244)*(.05+.46*rail)*atten;
  electric+=pulse*(.005+windowGrid*(.131+.63*bands)*wideBay+.64*rail+rib*.92+thinLine*.56)*(.36+.64*led)*atten;
  if(uTower>.5){
   float r=length(vBase.xz);
   float tower=1.-smoothstep(25.,34.,r);
   float pin=aaBar(.5-abs(fract((uvw.x+1.11)*.098)-.5),.022,max(.001,fwidth(uvw.x)*.098));
   float accent=(pin+thinLine*.49)*(.77+.23*pattern);
   electric+=tower*(.2+accent)*atten*(vec3(.019,.113,.186)+pulse*(.095+.74*bands));
   electric+=tower*(.065+.63*head)*strata*vec3(.035,.064,.078);
  }
 }else if(uSurface==2.){
  electric+=vec3(.056,.086,.142)*(.18+.27*bands)*(.37+.63*atten)+pulse*(.094+.438*bands+.53*head+.159*led)*(.087+.997*vertical)*(.31+.69*led);
  if(uTower>.5) {
    float crown=smoothstep(uHeight-32.,uHeight-14.,vBase.y);
    electric+=(pulse*(.27+1.55*bands)+mix(vec3(.013,.151,.268),vec3(.29,.108,.021),strata))*crown*(.5+vertical);
  }
 }else if(uSurface==8.)electric+=vec3(2.17,1.14,.45)+pulse*.64;
 else if(uHeritage>.5){
  float stone=uSurface==3.?.884:uSurface==4.?.795:uSurface==5.?.53:uSurface==6.?.212:uSurface==7.?.78:uSurface==9.?.04:uSurface==10.?.015:.16;
  float sideKey=.655+.335*dot(nn,normalize(vec3(-.76,.22,.62)));
  float spacing=uHeight>39.?4.:uHeight>15.?3.04:4.6;
  float lampX=sin(uvw.x*(6.283/spacing));
  float vertFade=.64+.39*exp(-max(0.,vBase.y)*.42);
  float wallLight=.71+.58*lampX*lampX*exp(-max(0.,vBase.y)*.138);
  vec3 identity=pow(max(diffuseColor.rgb,vec3(.015)),vec3(.563));
  vec3 bounce=vec3(.683,.328,.124)*identity*(.91+sideKey*.57);
  electric+=stone*(bounce+((pulse*identity)*.376+vec3(.11,.135,.12)*pulse*vertical))*(.225+.951*vertical)*(.72+.28*strata)*sideKey*vertFade*wallLight;
  if(uSurface==6.)electric+=(pulse*.106+vec3(.027,.073,.079))*(.259+vertical*.741);
 }else electric+=vec3(.047,.038,.023)+pulse*(.011+.105*vertical+.123*head)*(.47+.53*led);
 float mpp=max(.0001,uPixelAngle*length(vViewPosition));float silhouette=smoothstep(.04,.77,vMinor/mpp);
 float shield=mix(2.39,.865,smoothstep(186.,1725.,length(vViewPosition)));
 float micro=1.-silhouette;
 if(uTower>.5&&(uSurface==2.||uSurface==1.)){
  float cap=mix(shield,.146,micro);
  vec3 target=mix(vec3(.064,.105,.147),vec3(.014,.028,.05),uNight);
  outgoingLight=mix(min(outgoingLight,vec3(cap)),target,micro*.62);
  electric*=1.-micro*.32;
 }
 outgoingLight=min(outgoingLight,vec3(shield))+uNight*electric*uStrength;
 float strips=micro*(.047+.44*smoothstep(.087,.64,mpp));
 vec3 smallTone=mix(vec3(.149,.192,.204),vec3(.025,.037,.06)+.092*pulse,uNight);
 if(uSurface!=8.&&uTower<.5)outgoingLight=mix(outgoingLight,smallTone,strips);
 `;
 attachShader(m,'dg-landmarks-standard-10',u,'attribute float dgMinor;\n'+v+ramp,v+aa+ramp+'uniform float uPixelAngle;uniform sampler2D uBoard,uWindows; uniform vec4 uTile;uniform float uSurface,uHeritage,uStrength,uTower,uHeight;\n',vert,frag,undefined,finish,`
 float relief=joint+realGrain*(uSurface==3.||uSurface==4.||uSurface==6.||uSurface==7.?1.34:.071);
 vec3 nudge=vec3(dFdx(relief),dFdy(relief),0.);
 normal=normalize(normal-nudge*.135);
 `);
 return m
}
const vwb='varying vec3 vLight,vPlace,vBase,vSurfaceN;varying float vMinor;\n';
function featureWidth(geom){
 const a=geom.attributes.position,indx=geom.index?.array,w=new Float32Array(a.count);
 // Twice triangle area / longest side is the altitude of a small aluminium or stone member.
 const p=new T.Vector3(),q=p.clone(),r=p.clone();
 for(let j=0,n=indx?indx.length:a.count;j<n;j+=3){
  const u=indx?indx[j]:j,v=indx?indx[j+1]:j+1,t=indx?indx[j+2]:j+2;
  p.fromBufferAttribute(a,u);q.fromBufferAttribute(a,v);r.fromBufferAttribute(a,t);
  const c=Math.max(q.distanceTo(r),q.distanceTo(p),r.distanceTo(p),.00001);
  const h=q.sub(p).cross(r.sub(p)).length()/c;
  w[u]=Math.max(h,w[u]);w[v]=Math.max(h,w[v]);w[t]=Math.max(h,w[t])
 }
 geom.setAttribute('dgMinor',new T.BufferAttribute(w,1));
}
export async function architecture(group,cards){
 const loader=new GLTFLoader(),pal=readJSON('palette'),models=[];
 await Promise.all(cards.map(async c=>{
  const [gl,board]=await Promise.all([decode('model-'+c.id).then(ab=>loader.parseAsync(ab,'')),texture('material-'+c.id,'jpeg',false,true)]);
  board.name='D'+pad(c.id)+' · Seedream 5.5';board.anisotropy=4;
  const root=new T.Group();root.position.copy(V(...c.pos,6));root.userData.site=c.id;root.name=c.name;
  gl.scene.updateMatrixWorld(true);
  const batches={};
  gl.scene.traverse(o=>{
   if(!o.isMesh)return;
   const key=o.material.name.split(' ')[0];if(!pal[key])throw new Error(c.name+' 失去材质 '+key);
   const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
   (batches[key]??=[]).push(g);
  });
  for(const [key,gs] of Object.entries(batches)){
   const g=gs.length===1?gs[0]:mergeGeometries(gs,false);
   featureWidth(g);const o=new T.Mesh(g,landmarkMaterial(key,pal,c,board));o.name=c.name+' / '+pal[key][0];o.castShadow=true;o.receiveShadow=true;o.userData.site=c.id;root.add(o)
  }
  group.add(root);models[c.id-1]=root;
 }));
 return models
}
