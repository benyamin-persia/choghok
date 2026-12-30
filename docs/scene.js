import {turntable} from './turn.js?v=4';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function studio(container,clip,reduced){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,clip.dictation?1.3:1.55));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.95,3.95,3.402,-3.402,.1,60);
 const night=!!clip.dictation;
 if(night)camera.position.set(0,15,7.8);else camera.position.set(0,7.95,14);camera.lookAt(0,2.15,0);
 const pi=Math.PI, V=(...args)=>new T.Vector3(...args), add=(p,m,x=0,y=0,z=0)=>{p.add(m);m.position.set(x,y,z);return m};
 const group=(p,x,y,z)=>add(p,new T.Group(),x,y,z);
 const model=group(scene,0,0,0);
 if(night){
   const key=add(scene,new T.SpotLight('#ffedc5',260,22,.69,.94,2),-3.1,9,3.8);
   key.target=add(scene,new T.Object3D(),0,1.3,0);
   renderer.shadowMap.autoUpdate=false;
   key.castShadow=true;
   renderer.shadowMap.type=T.PCFShadowMap;
   key.shadow.mapSize.set(1024,1024);key.shadow.radius=3.6;
   key.shadow.camera.near=3;key.shadow.camera.far=18;
   key.shadow.normalBias=.009;key.shadow.bias=-.00015;
   add(scene,new T.HemisphereLight('#d5ecff','#547381',.54));
   add(scene,new T.DirectionalLight('#74dcff',1.45),3,4,-5);
   const [pool,mask]=canvasTexture(512,512);
   const fade=mask.createRadialGradient(256,256,80,256,256,254);
   fade.addColorStop(0,'white');fade.addColorStop(.58,'#888');fade.addColorStop(1,'black');
   mask.fillStyle=fade;mask.fillRect(0,0,512,512);
   pool.colorSpace=T.NoColorSpace;
   const desk=add(scene,new T.Mesh(new T.PlaneGeometry(10,10),
     new T.MeshStandardMaterial({color:'#344642',roughness:.89,alphaMap:pool,transparent:true,depthWrite:false})),0,-.01,0);
   desk.renderOrder=-2;
   desk.rotation.x=-pi/2;desk.receiveShadow=true;
 }else{
 const light=add(scene,new T.DirectionalLight('#fff2e9',1.92),-4,8,5);
 light.castShadow=true; light.shadow.mapSize.set(1024,1024);light.shadow.radius=3;light.shadow.normalBias=.012;light.shadow.bias=-.0004;
 Object.assign(light.shadow.camera,{left:-4,right:4,top:5.5,bottom:-3,near:.1,far:20});
 add(scene,new T.HemisphereLight('#fff8ee','#e7ddd6',1.75));
 add(scene,new T.DirectionalLight('#fffef7',1.99),4,5,-4);
 add(scene,new T.DirectionalLight('#b8f7ff',.64),5,1,2);
 }
 const mat=(color,roughness=.52,metalness=.03)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const materials=new Map();
 const mesh=(p,geo,m,x,y,z)=>{
  if(typeof m==='string'){if(!materials.has(m))materials.set(m,mat(m));m=materials.get(m)}
  const q=add(p,new T.Mesh(geo,m),x,y,z);q.castShadow=q.receiveShadow=true;return q;
 };
 const sphere=new T.SphereGeometry(1,32,22);
 const ball=(p,x,y,z,a,b,c,m)=>{const q=mesh(p,sphere,m,x,y,z);q.scale.set(a,b,c);return q};
 const box=(p,x,y,z,a,b,c,r,m)=>mesh(p,new RoundedBoxGeometry(a,b,c,Math.min(a,b,c)<.16?2:4,r),m,x,y,z);
 const cyl=(p,x,y,z,r,h,m,axis='y')=>{const q=mesh(p,new T.CylinderGeometry(r,r,h,r<.18?20:48),m,x,y,z);if(axis==='x')q.rotation.z=pi/2;else if(axis==='z')q.rotation.x=pi/2;return q};
 const line=(p,points,r,m)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>V(...v))),56,r,12,false),m,0,0,0);
 const ring=(p,x,y,z,r,b,m)=>mesh(p,new T.TorusGeometry(r,b,12,56),m,x,y,z);
 const cream='#fff9e6',ink='#163442',dark='#082333',aqua='#33c8b5',sea='#0e877f',coral='#ff6c32',gold='#ffac28',brass=mat('#efb055',.27,.4),black=mat('#07182c',.18),white=mat('#fffdf3',.44),chrome=mat('#b0bfc0',.28,.55);
 function canvasTexture(w,h){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return [tex,canvas.getContext('2d')];
 }
 const [gradient,ctx]=canvasTexture(128,128);
 const grad=ctx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#652d16');grad.addColorStop(.55,'#7a423580');grad.addColorStop(1,'#93543500');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const shadow=(x,z,w,h,a)=>{let s=mesh(model,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:gradient,transparent:true,depthWrite:false,opacity:a}),x,.001,z);s.castShadow=s.receiveShadow=false;s.rotation.x=-pi/2};
 shadow(.1,.15,7.4,5.8,.23);shadow(-.06,1.87,5.1,3.1,.48);shadow(-2.54,-.08,1.9,1.75,.42);shadow(1.58,-.6,3,2,.29);
 // Studio microphone
 const stand=group(model,-2.56,0,-.09); stand.rotation.y=.48;
 cyl(stand,0,.035,0,.57,.07,ink);ball(stand,0,.075,0,.61,.12,.61,sea);ball(stand,0,.123,0,.57,.115,.57,aqua);
 cyl(stand,0,.27,0,.135,.14,brass);cyl(stand,0,.78,0,.078,1.02,ink);cyl(stand,0,1.14,0,.116,.24,brass);
 line(stand,[[-.54,2.08,0],[-.54,1.58,0],[-.42,1.34,0],[0,1.24,0],[.42,1.34,0],[.54,1.58,0],[.54,2.08,0]],.063,sea);
 const mic=group(stand,0,2.02,0);mic.rotation.x=-.16;
 box(mic,0,0,0,.88,1.38,.73,.345,sea);box(mic,0,0,.042,.85,1.34,.735,.34,'#3dd4b7');
 box(mic,0,.024,.163,.775,1.14,.546,.185,dark);
 for(let i=-4;i<=4;i++){
   const f=Math.pow(i/4,4);
   line(mic,Array.from({length:11},(_,j)=>{
     const u=j/5-1;
     return [u*(.377-.072*f),.025+i*.118,.446-.024*f-.13*Math.pow(u,4)];
   }),.030,'#8ae4cb');
  }
 box(mic,0,.022,.465,.107,1.071,.068,.032,aqua);
 for(const d of [-1,1]){cyl(mic,d*.5,0,0,.158,.18,brass,'x');cyl(mic,d*.61,0,0,.111,.07,ink,'x')}
 const live=mat(coral);live.emissive.set('#ff3a0e');
 cyl(mic,0,-.148,.503,.143,.055,brass,'z');cyl(mic,0,-.148,.538,.088,.025,live,'z');
 line(model,[[-2.9,.1,0],[-3.25,.056,.55],[-3.06,.056,1.37],[-2.17,.056,1.85],[-1.76,.056,1.63]],.043,ink);
 // A single pear shaped breast, crowned in mint
 const bird=group(model,.36,3.11,-1.08);
 const body=group(bird,0,0,0);body.rotation.y=-.52;
 const pear=new T.SphereGeometry(1,72,48),pos=pear.attributes.position;
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i);
  pos.setXYZ(i,pos.getX(i)*(1-.145*y)*1.32,y*1.52,pos.getZ(i)*(1-.145*y)*1.26);
 }
 pear.computeVertexNormals();
 const [plumage,g]=canvasTexture(1024,512);const belly=g.createLinearGradient(0,0,0,512);
 belly.addColorStop(0,'#fff6e8');belly.addColorStop(.50,'#fffdef');belly.addColorStop(.80,'#c6eeea');belly.addColorStop(1,'#8cb8b8');
 g.fillStyle=belly;g.fillRect(0,0,1024,512);
 g.beginPath();g.moveTo(0,0);for(let i=0;i<=1024;i++)g.lineTo(i,268-135*Math.cos((i-256)*2*pi/1024));g.lineTo(1024,0);g.fillStyle='#4bd8c3';g.fill();
 mesh(body,pear,new T.MeshStandardMaterial({map:plumage,roughness:.56}),0,0,0);
 const eyes=[],wings=[];
 for(const d of [-1,1]){
  const eye=group(body,d*.47,.29,1.098);
  eye.rotation.y=d*.34;eyes.push(eye);
  ball(eye,0,0,0,.15,.198,.099,black);
  ball(eye,-.042,.071,.086,.042,.046,.022,white);
  ball(eye,.045,-.036,.09,.015,.016,.012,white);
  const cheek=ball(body,d*.68,-.025,1.072,.19,.088,.022,'#ffab8f');cheek.rotation.y=d*.54;
  // A rounded shoulder and a tapered tip. The length axis points down
  // in local space and is aimed at the keycap on each animation frame.
  const feather=sphere.clone(),vertices=feather.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const f=(1-vertices.getY(i))*.5,bow=Math.sin(pi*f);
    vertices.setXYZ(i,vertices.getX(i)*(.52-.24*f)+d*.17*bow,
      -f,vertices.getZ(i)*(.44-.25*f)+.08*bow);
  }
  feather.computeVertexNormals();
  const wing=mesh(bird,feather,aqua,0,0,0);
  // Small curved feather ridges follow the surface through the stroke.
  for(const az of [.44,.88]){
    const pts=Array.from({length:14},(_,i)=>{
     const f=.39+i*.023+(az-.44)*.145, r=2*Math.sqrt(f*(1-f)), bow=Math.sin(pi*f);
     return [d*(Math.sin(az)*r*(.52-.24*f)+.17*bow),-f,Math.cos(az)*r*(.44-.25*f)+.08*bow];
    });
    line(wing,pts,.016,'#20ad9f');
  }
  wings.push({wing,d,base:V(1.13*d,-.12,.25),tip:V(),target:V(),axis:V()});
  const cup=group(body,d*1.29,.395,.01);cup.rotation.z=d*-.12;
  ball(cup,0,0,0,.255,.634,.603,dark);
  ball(cup,d*.133,0,0,.258,.578,.55,'#28485b');
  cyl(cup,d*.32,0,0,.465,.1,ink,'x');
  ring(cup,d*.382,0,0,.399,.038,brass).rotation.y=pi/2;
  cyl(cup,d*.393,0,0,.347,.054,dark,'x');
  for(let j=-2;j<=2;j++)box(cup,d*.427,0,j*.09,.044,[.09,.23,.36,.22,.1][j+2],.043,.02,'#68f3d6');
 }
 const beak=group(body,0,.069,1.226);
 ball(beak,0,-.053,.084,.192,.09,.204,'#ee7123');ball(beak,0,.031,.096,.225,.105,.237,gold);
 const bandPts=Array.from({length:35},(_,i)=>{const t=(i/34)*pi;return [1.411*Math.cos(t),.53+1.31*Math.sin(t),-.021]});
 line(body,bandPts,.121,ink);line(body,bandPts.map(([x,y])=>[x*1.02,y+.039,.086]),.044,'#436273');
 for(let i=0;i<3;i++){const tail=ball(body,.23+i*.115,-.82+i*.04,-1.37,.24,.18,.76,i===1?aqua:ink);tail.rotation.y=-.32-i*.14;tail.rotation.x=.11+i*.12}
 // The feet stay planted as the bird leans over the keyboard.
 const perch=group(model,.36,0,-1.08);
 cyl(perch,0,.08,0,.77,.16,ink);
 cyl(perch,0,.68,0,.152,1.14,brass);
 cyl(perch,0,1.27,0,.91,.13,sea);
 ball(perch,0,1.36,0,.96,.16,.96,aqua);
 for(const d of [-1,1])ball(bird,d*.43,-1.48,.14,.29,.14,.32,gold);

 // The keyboard faces Choghok. The paper rolls out on the reader's side.
 const machine=group(model,.18,0,.93);machine.rotation.y=night?0:-.14;
 box(machine,0,.125,0,3.75,.24,2.08,.112,ink);
 box(machine,0,.69,0,3.98,1.16,2.22,.233,sea);
 box(machine,0,.949,0,3.99,.89,2.23,.215,aqua);
 box(machine,0,1.285,-.12,3.96,.41,2.08,.19,'#51d9b7').rotation.x=.105;
 const keyboard=group(machine,0,1.507,-.11);keyboard.rotation.set(.105,pi,0);
 box(keyboard,0,0,0,3.64,.155,1.622,.077,dark);
 const keys=[];
 // The same rows supply both the printed legends and the contact points.
 const layouts={
   fa:['ضصثقفغعهخحجچ','شسیبلاتنمکگ','ظطزرذدپو،.'],
   en:['QWERTYUIOP[]',"ASDFGHJKL;'","ZXCVBNM,./"]
 };
 const rowCount=clip.dictation?6:3;
 const grid=clip.dictation?Array(rowCount).fill('123456789012'):layouts.en;
 const [labels,face]=canvasTexture(1536,128*rowCount);
 const enamel=new T.MeshBasicMaterial({map:labels,transparent:true,depthWrite:false});
 for(const [row,letters] of grid.entries()){
   for(let col=0;col<letters.length;col++){
     const end=row===0&&(col===0||col===letters.length-1);
     const color=end?coral:cream;
     const key=group(keyboard,(col-(letters.length-1)/2)*.291,.146,(row-1.5)*.362);
     if(clip.dictation){
       key.position.z=-.62+row*.195;
       key.scale.set(.86,1,.68);
     }
     keys.push(key);
     if(night)key.userData.color=color;
     else{
       cyl(key,0,0,0,.106,.132,sea);
       cyl(key,0,.055,0,.135,.075,color);
       ball(key,0,.087,0,.135,.032,.135,color);
     }
     const cap=new T.PlaneGeometry(.228,.228,6,6);
     const {uv,position}=cap.attributes;
     for(let k=0;k<uv.count;k++){
       uv.setXY(k,(col+uv.getX(k))/12,(rowCount-1-row+uv.getY(k))/rowCount);
       const r=Math.hypot(position.getX(k),position.getY(k))/.135;
       position.setZ(k,.002+.032*Math.sqrt(Math.max(0,1-r*r)));
     }
     add(key,new T.Mesh(cap,enamel),0,.087,0).rotation.x=-pi/2;
   }
 }
 // Batch the repeated solids. Keys remain independent for wing contact,
 // animation and the individually mapped printed legends.
 let syncKeys=()=>{};
 if(night){
   const batches=[
     new T.CylinderGeometry(.106,.106,.132,16),
     new T.CylinderGeometry(.135,.135,.075,20).translate(0,.055,0),
     new T.SphereGeometry(1,16,8).scale(.135,.032,.135).translate(0,.087,0)
   ].map((geometry,part)=>{
     const batch=add(keyboard,new T.InstancedMesh(geometry,mat('#ffffff'),keys.length));
     batch.castShadow=batch.receiveShadow=true;
     batch.frustumCulled=false;
     keys.forEach((key,i)=>batch.setColorAt(i,new T.Color(part?key.userData.color:sea)));
     return batch;
   });
   const previous=[];
   const count=keys.length;
   syncKeys=()=>{
     for(let i=0;i<count;i++){
       const key=keys[i];
       if(previous[i]===key.position.y)continue;
       previous[i]=key.position.y;
       key.updateMatrix();
       for(const batch of batches){
         batch.setMatrixAt(i,key.matrix);
         batch.instanceMatrix.needsUpdate=true;
       }
     }
   };
   syncKeys();
 }
 const space=group(keyboard,0,.146,.543);
 box(space,0,.049,0,1.62,.14,.279,.066,coral);
 keys.push(space);
 const keyMap=new Map();
 function labelKeys(language,rows){
   face.clearRect(0,0,labels.image.width,labels.image.height);
   face.font=rows?'bold 74px Vazir, sans-serif':'bold 74px V, sans-serif';face.textAlign='center';face.textBaseline='middle';
   face.fillStyle='#264d48';
   keyMap.clear();
   let index=0;
   for(const [row,letters] of (rows||layouts[language]||layouts.en).entries()){
     for(const [col,letter] of [...letters].entries()){
       face.fillText(letter,64+col*128,64+row*128,rows?122:1536);
       keyMap.set(letter,keys[index]);
       keys[index++].name=letter;
     }
   }
   space.name=' ';
   keyMap.set(' ',space);
   labels.needsUpdate=true;
 }
 box(machine,0,1.195,1.06,3.69,.328,.25,.12,ink);
 cyl(machine,0,1.275,1.133,.119,3.72,dark,'x');
 for(const d of [-1,1]){
  cyl(machine,d*1.899,1.275,1.136,.093,.37,chrome,'x');
  cyl(machine,d*2.022,1.275,1.136,.188,.181,ink,'x');
  cyl(machine,d*2.119,1.275,1.136,.115,.03,brass,'x');
  box(machine,d*1.687,.71,1.105,.071,.487,.047,.023,sea);
  cyl(machine,d*1.687,.894,1.138,.074,.053,brass,'z');
 }
 const sheet=group(machine,0,1.221,1.176);
 const [tex,paper]=canvasTexture(960,night?760:480);
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 const pg=new T.PlaneGeometry(3.034,1,1,42);
 const pp=pg.attributes.position;
 for(let i=0;i<pp.count;i++){
   const f=.5-pp.getY(i);
   pp.setXYZ(i,pp.getX(i),-f*1.119,.01+.24*f+.255*f**6);
 }
 pg.computeVertexNormals();
 const page=mesh(sheet,pg,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.87}),0,0,0);
 if(night)page.material.shadowSide=T.BackSide;
 cyl(machine,0,1.225,1.261,.055,3.39,chrome,'x');
 const carriage=box(machine,0,1.239,1.305,.287,.141,.14,.058,brass);
 let carriageTarget=0,feed=0,prev='',lineAt=-2,lines=0;
 function drawPaper(text,typing,allWords){
  const fa=clip.dictation?clip.rtl:document.documentElement.lang==='fa';
  const compact=night && innerWidth>600;
  const key=text+typing+fa+compact;
  if(prev===key)return;
  prev=key;
  paper.fillStyle='#fffdf0';paper.fillRect(0,0,960,paper.canvas.height);
  for(let i=0;i<10;i++){paper.fillStyle='#ebdfc5';paper.beginPath();paper.arc(29+i*100,33,9,0,pi*2);paper.fill()}
  paper.font=fa?'700 66px V, Tahoma':'bold 58px monospace';
  if(night){
    const size=compact?60:/\p{Script=Arabic}/u.test(text)?76:70;
    paper.font=size+'px Samim, Caveat, Vazir, sans-serif';
  }
  paper.direction=fa?'rtl':'ltr';paper.textAlign=fa?'right':'left';paper.fillStyle='#123f3c';
  let rows=[''];
  // Reserve space for each whole word so it never jumps mid-keystroke.
  for(const [index,word] of text.split(' ').entries()){
   const row=rows.at(-1),width=paper.measureText((row+' '+(allWords[index]||word)).trim()).width;
   if(clip.dictation&&paper.measureText(word).width>820){
     if(row)rows.push('');
     for(const c of split(word)){
       if(paper.measureText(rows.at(-1)+c).width>820)rows.push('');
       rows[rows.length-1]+=c;
     }
   }else if(width>(clip.dictation?820:859))rows.push(word);else rows[rows.length-1]=(row+' '+word).trim();
  }
  if(night){
    // Slide the last printed rows through the reading area. Cropping the
    // texture instead of scaling it keeps the type size constant.
    if(rows.length!==lines){lineAt=t;lines=rows.length}
    feed=Math.min(lines-1,2);
    const visible=rows.slice(-4);
    const baseline=175;
    for(let i=0;i<visible.length;i++){
      const y=baseline+i*115;
      if(lines>3 && !i)continue;
      paper.fillStyle='#cee0da';paper.fillRect(60,y+22,840,4);
      paper.fillStyle='#142d30';
      paper.fillText(visible[i],fa?900:60,y);
    }
    const end=paper.measureText(visible.at(-1)+(text.endsWith(' ')?' ':'')).width;
    if(typing) {
      paper.fillStyle='#db5425';
      paper.fillRect(fa?888-end:65+end,baseline+(visible.length-1)*115-52,9,65);
    }
    carriageTarget=(fa?-1:1)*(-1.23+end/336);
    tex.needsUpdate=true;
    return;
  }
  if(rows.length!==lines){lineAt=t;lines=rows.length}
  rows=rows.slice(-3);
  feed=rows.length-1;
  for(let i=0;i<3;i++){paper.fillStyle='#d5ece7';paper.fillRect(60,181+i*95,835,4);paper.fillStyle='#163735';paper.fillText(rows[i]||'',fa?900:60,162+i*95)}
  const end=paper.measureText(rows.at(-1)+(text.endsWith(' ')?' ':'')).width;
  if(typing){paper.fillStyle='#e96030';paper.fillRect(fa?883-end:64+end,116+(rows.length-1)*95,12,58)}
  carriageTarget=(fa?-1:1)*(-1.23+end/336);
  tex.needsUpdate=true;
 }
 // Small pieces of punctuation float from the mic toward the listening bird.
 const dots=[];
 for(let i=0;i<8;i++){
   const b=box(model,-2.72+i*.159,3.19+Math.sin(i*.46)*.23,0,.09,.36,.09,.043,i===2||i===5?coral:sea);
   dots.push(b);
 }
 const star=new T.Shape();
 star.moveTo(0,1);star.quadraticCurveTo(.085,.11,.72,0);star.quadraticCurveTo(.085,-.11,0,-1);star.quadraticCurveTo(-.085,-.11,-.72,0);star.quadraticCurveTo(-.085,.11,0,1);
 const sparks=[[-2.88,3.32,.21,brass],[-1.61,4.22,.176,coral],[2.54,3.61,.21,gold],[2.685,3.22,.086,sea],[-1.87,3.93,.071,sea]].map(([x,y,r,m])=>{
  const a=mesh(model,new T.ExtrudeGeometry(star,{depth:.14,bevelEnabled:true,bevelSize:.05,bevelThickness:.08,bevelSegments:4}),m,x,y,-.8);a.scale.setScalar(r);a.userData.base=y;return a;
 });
 const canvas=renderer.domElement,ray=new T.Raycaster();
 let active=true,last=0,t=0,jump=-4,energy=0,step=0,oldLang='';
 const controls=turntable(canvas,camera,2.15,e=>{
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  if(ray.intersectObject(stand,true).length)clip.toggle();
  else if(!reduced.matches&&ray.intersectObject(bird,true).length)jump=t;
 },night);
 // Project the headband into the DOM so the caption can keep a real,
 // keyboard-accessible link. The head silhouette rises above the band
 // when looking down at the desk.
 const crown=V(),headCenter=V();
 if(clip.caption)canvas.removeAttribute('title');
 function positionCaption(){
   crown.set(0,1.96,0).applyMatrix4(body.matrixWorld).project(camera);
   headCenter.setFromMatrixPosition(body.matrixWorld).project(camera);
   const m=camera.matrixWorld.elements;
   const top=Math.max(crown.y,headCenter.y+1.38*camera.projectionMatrix.elements[5]);
   clip.caption.place((1+crown.x)/2,(1-top)/2,m[2],m[9],camera.zoom);
 }
 // Keep the entire solid model in frame as the camera rotates. Extra
 // headroom is taken only from empty space already above the illustration.
 const bounds=[],view=new T.Matrix4();
 model.traverse(obj=>{
   if(!obj.isMesh||obj.isInstancedMesh||!obj.castShadow||(night&&obj.parent===sheet))return;
   const g=obj.geometry;
   if(g.type==='TubeGeometry'){
     // Swept curves (especially the cable and headband) have large empty
     // corners. Bound each sampled cross section by its radius instead.
     const {path,tubularSegments,radius}=g.parameters;
     const size=V(radius,radius,radius);
     for(let i=0;i<=tubularSegments;i++)bounds.push({obj,center:path.getPointAt(i/tubularSegments),size});
   }else{
     if(!g.boundingBox)g.computeBoundingBox();
     bounds.push({obj,center:g.boundingBox.getCenter(V()),size:g.boundingBox.getSize(V()).multiplyScalar(.5)});
   }
 });
 const frame={};
 function resize(){
   const area=container.getBoundingClientRect(),stage=container.parentElement.getBoundingClientRect();
   const player=document.querySelector('.player')?.getBoundingClientRect();
   const w=container.clientWidth,h=container.clientHeight;
   if(!w||!h)return;
   const headroom=clip.dictation?0:Math.floor(Math.max(0,Math.min(h*.2,area.top-stage.top-4)));
   const overlap=player?.height?Math.max(0,area.bottom-player.top):0;
   const pad=Math.max(5,.018*h);
   canvas.style.top=-headroom+'px';canvas.style.height='calc(100% + '+headroom+'px)';
   renderer.setSize(w,h+headroom,false);
   frame.left=-3.95+(pad+Math.max(0,-area.left))*7.9/w;
   frame.right=3.95-(pad+Math.max(0,area.right-innerWidth))*7.9/w;
   frame.top=3.402+headroom*6.804/h;
   frame.ceiling=frame.top-pad*6.804/h;
   frame.floor=-3.402+(pad+overlap)*6.804/h;
   last=0;
 }
 function fit(){
   model.updateMatrixWorld();camera.updateMatrixWorld();
   let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity,previous;
   for(const {obj,center:c,size:r} of bounds){
     if(previous!==obj){
       view.multiplyMatrices(camera.matrixWorldInverse,obj.matrixWorld);
       previous=obj;
     }
     const m=view.elements;
     const x=m[0]*c.x+m[4]*c.y+m[8]*c.z+m[12],y=m[1]*c.x+m[5]*c.y+m[9]*c.z+m[13];
     const dx=Math.abs(m[0])*r.x+Math.abs(m[4])*r.y+Math.abs(m[8])*r.z;
     const dy=Math.abs(m[1])*r.x+Math.abs(m[5])*r.y+Math.abs(m[9])*r.z;
     left=Math.min(left,x-dx);right=Math.max(right,x+dx);
     bottom=Math.min(bottom,y-dy);top=Math.max(top,y+dy);
   }
   if(night){
     // The flexible page changes length and can be closest to any edge.
     view.multiplyMatrices(camera.matrixWorldInverse,sheet.matrixWorld);
     const corner=V();
     for(let i=0;i<pp.count;i+=2){
       for(let j=i;j<i+2;j++){
         corner.fromBufferAttribute(pp,j).applyMatrix4(view);
         left=Math.min(left,corner.x);right=Math.max(right,corner.x);
         bottom=Math.min(bottom,corner.y);top=Math.max(top,corner.y);
       }
     }
     const x=(left+right)*.38,y=(bottom+top)/2;
     const z=camera.zoom*Math.min(1.12,Math.min(3.65,3.8*innerWidth/container.clientWidth)/Math.max(right-x,x-left),6.23/(top-bottom));
     camera.left=(x-3.95/z)*camera.zoom;camera.right=(x+3.95/z)*camera.zoom;
     camera.top=(y+3.402/z)*camera.zoom;camera.bottom=(y-3.402/z)*camera.zoom;
     camera.updateProjectionMatrix();return;
   }
   const z=Math.min(camera.zoom,(frame.right-frame.left)/(right-left),(frame.ceiling-frame.floor)/(top-bottom));
   const x=T.MathUtils.clamp(0,right-frame.right/z,left-frame.left/z);
   const y=T.MathUtils.clamp(0,top-frame.ceiling/z,bottom-frame.floor/z);
   // Leave the requested zoom intact for the controls and the three-second return.
   camera.left=(x-3.95/z)*camera.zoom;camera.right=(x+3.95/z)*camera.zoom;
   camera.top=(y+frame.top/z)*camera.zoom;camera.bottom=(y-3.402/z)*camera.zoom;
   camera.updateProjectionMatrix();
 }

 const ro=new ResizeObserver(resize);ro.observe(container);resize();
 const observer=new IntersectionObserver(entries=>active=entries[0].isIntersecting);observer.observe(container);
 // A grapheme, its key and the text printed on contact share one timestamp.
 // Each wing follows its own list, including consecutive strikes on one side.
 const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k));
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const down=V(0,-1,0);
 const depression=keyboard.localToWorld(V(0,-.084,0)).sub(keyboard.localToWorld(V()));
 // The keyboard faces the bird, so its local X runs opposite the shoulders.
 const hover=wings.map(({d})=>keyboard.localToWorld(V(-d*.923,.265,-.19)));
 const segmenter=Intl.Segmenter?new Intl.Segmenter():null;
 const split=text=>segmenter?Array.from(segmenter.segment(text),part=>part.segment):text.match(/[^\p{M}\u200c][\p{M}\u200c]*/gu);
 const legend=c=>c.replace(/[\p{M}\u200c]/gu,'').replace('آ','ا').replace('’',"'").toUpperCase();
 let idle,speech,idleTime=0,idleEnd=0,rest=0,lastTap=null;
 let phrase,previewWords,spokenWords;
 function plan(letters){
   const taps=[],sides=[[],[]];
   let text='';
   for(const {c,at,index} of letters){
     const key=clip.dictation?keys[index]:keyMap.get(legend(c));
     text+=c;
     if(!key)continue;
     const last=taps.at(-1);
     // Either wing can reach the centre and its own half of the space bar.
     const side=key.position.x===0?(last?.side===0?1:0):Number(key.position.x<0);
     const x=key===space?(side?-.49:.49):0;
     const target=key.localToWorld(V(x,.119,0));
     const tap={at,text,key,side,target};
     taps.push(tap);
     sides[side].push(tap);
   }
   // Reserve a distinct frame window for each letter, even for fast speech.
   // Budget extra travel time when a wing has to strike twice in succession.
   let prevTap;
   for(const tap of taps){
     if(prevTap&&!clip.dictation){
       const gap=prevTap.side===tap.side?.061+.015*tap.target.distanceTo(prevTap.target):.048;
       tap.at=Math.max(tap.at,prevTap.at+gap);
     }
     prevTap=tap;
   }
   return {taps,sides};
 }
 function buildScores(language,duration){
   labelKeys(language);
   keys.forEach(key=>key.position.y=.146);
   phrase=clip.preview||'We choose to go to the Moon in this decade and do the other things.';
   previewWords=phrase.split(' ');
   let clock=0;
   idle=plan(split(phrase).map((c,i)=>{
     const at=clock;
     clock+=.166+.024*Math.sin(i*2.24)+(/[.,،]/.test(c)?.29:0);
     return {c,at};
   }));
   const middle=idle.taps.findIndex((hit,i)=>i>=idle.taps.length*.52&&hit.key===space);
   idleTime=idle.taps[Math.max(0,middle-1)].at;
   idleEnd=clock+1.65;
   const words=clip.cues.flatMap(([,line,times])=>line.split(' ').map((word,i)=>({word,at:times[i]})));
   spokenWords=words.map(({word})=>word);
   speech=plan(words.flatMap(({word,at},i)=>{
     const next=words[i+1];
     const chars=split(word+(next?' ':''));
     const beat=Math.min(.119,((next?.at??duration)-at)/chars.length);
     return chars.map((c,j)=>({c,at:at+j*beat}));
   }));
 }
 function type(score,clock,dt,hop,paused){
   const {taps,sides}=score;
   const current=taps.findLastIndex(e=>e.at<=clock);
   const contact=taps[current];
   const since=clock-(contact?.at??-1);
   const looping=score===idle;
   const until=(taps[current+1]?.at??(looping?idleEnd:Infinity))-clock;
   const pause=paused||reduced.matches;
   rest=reduced.matches?0:smooth(rest,pause||Math.min(since,until)>.32?1:0,7,dt);
   const lean=contact?.side?1:-1;
   const impulse=pause?0:Math.exp(-(((since-.04)/.078)**2));
   const breath=Math.sin(t*2.36);
   bird.position.y=3.11+.018*breath+.33*hop-.016*impulse;
   body.rotation.x=(night?-.32:.235)-.167*rest+.026*breath+.016*impulse;
   body.rotation.y=-.286+.058*Math.sin(t*1.38)-.28*rest;
   body.rotation.z=reduced.matches?-.035:smooth(body.rotation.z,-.034*lean*(1-rest)+.029*Math.sin(t*1.9)-.126*hop,12,dt);
   body.updateMatrix();
   keys.forEach(key=>key.position.y=.146);
   if(contact&&contact!==lastTap){
     if(!clip.dictation&&!pause&&lastTap&&since<.12)clip.keySound?.(contact.key===space,looping);
     lastTap=contact;step=t;
   }
   wings.forEach(({wing,base,tip,target,axis,d},i)=>{
     const track=sides[i];
     const j=track.findLastIndex(hit=>hit.at<=clock);
     const before=track[j]||(looping?track.at(-1):null);
     const after=track[j+1]||(looping?track[0]:null);
     const past=before?clock-before.at+(j<0?idleEnd:0):Infinity;
     const future=after?after.at-clock+(j===track.length-1?idleEnd:0):Infinity;
     const age=Math.min(past,future),span=past+future;
     const near=past<future?before:after;
     const flight=Math.min(.167,span*.5);
     const lift=paused?.57:ease(age/flight);
     const press=paused?0:(1-hop)*(1-ease(age/Math.min(looping?.065:.042,span*.36)));
     if(before&&after){
       const hold=Math.min(.034,.13*span);
       target.lerpVectors(before.target,after.target,ease((past-hold)/(span-2*hold)));
     }else target.copy(near?.target||hover[i]);
     // Quicker runs use lower arcs. Relax over the home row during a pause.
     target.lerp(hover[i],ease((age-.17)/.26));
     target.addScaledVector(depression,press);
     target.y+=(Math.min(.36,.084+1.68*flight)+.028*breath)*lift+.48*hop;
     target.x+=d*.072*lift;
     if(near)near.key.position.y-=.084*press;
     if(paused)tip.lerp(target,1-Math.exp(-dt*13));
     else tip.copy(target);
     wing.position.copy(base).applyMatrix4(body.matrix);
     axis.copy(tip).sub(bird.position).sub(wing.position);
     wing.scale.y=axis.length();
     wing.quaternion.setFromUnitVectors(down,axis.normalize());
   });
   return contact?.text||'';
 }
 let lastSequence;
 let lastShadow=-Infinity;
 const fps=[];
 let resolution=renderer.getPixelRatio();
 function animate(now){
  requestAnimationFrame(animate);
  if(!active||document.hidden||(clip.dictation&&!container.clientWidth))return;
  const state=clip.frame(), moving=controls.update(now,!night||container.getAttribute('aria-busy')!=='true'), language=document.documentElement.lang;
  const dt=last?Math.min(.067,(now-last)*.001):.016;
  if(clip.dictation&&!moving&&!state.playing&&state.rows===oldLang&&now-last<(reduced.matches?250:30))return;
  if(!clip.dictation&&reduced.matches&&!moving&&!state.playing&&now-last<500&&oldLang===language)return;
  // Limit pixel cost on high-DPI devices with slow GPUs without throttling motion.
  if(last&&(!night||moving||state.playing)&&now-last<150&&fps.length<30){
    fps.push(now-last);
    if(fps.length===30 && fps.reduce((a,b)=>a+b,0)/30>26 && resolution>1){
      renderer.setPixelRatio(1);resolution=1;
    }
  }
  last=now;
  if(!reduced.matches)t+=dt;
  if(clip.dictation){
    if(oldLang!==state.rows){
      labelKeys('',state.rows);
      oldLang=state.rows;
    }
    if(lastSequence!==state.sequence){
      keys.forEach(key=>key.position.y=.146);
      speech=plan(state.sequence);
      lastSequence=state.sequence;
    }
  }else if(language!==oldLang){buildScores(language,state.duration);oldLang=language;prev=''}
  const play=state.playing;
  energy=smooth(energy,play?state.level:.13+.075*Math.sin(t*2),play?10:5,dt);
  const lev=energy;
  const preview=!clip.dictation&&!state.time&&!play;
  if(preview&&!reduced.matches)idleTime=(idleTime+dt)%idleEnd;
  const elapsed=Math.max(0,t-jump),hop=elapsed<.76?Math.sin(elapsed/.76*pi)**2:0;
  const still=!clip.dictation&&(preview||reduced.matches);
  const progress=type(still?idle:speech,still?idleTime:state.time,dt,hop,clip.dictation?reduced.matches:!still&&!play);
  const text=clip.dictation?state.text:reduced.matches?(preview?phrase:state.full):progress;
  const blink=Math.pow(Math.max(0,Math.cos((t-3.76)*1.313)),300);
  eyes.forEach(o=>o.scale.y=1-.94*blink);
  beak.children[0].position.y=-.053-.022*hop;
  mic.rotation.x=-.145+.042*Math.sin(t*1.5)+lev*.065;
  live.emissiveIntensity=play?.93+lev:.14;
  dots.forEach((d,i)=>d.scale.y=(.57+lev*1.15)*(.38+.51*Math.cos(t*4.1-i*.76)**2+.55*Math.sin(i*.43)**2));
  sparks.forEach((s,i)=>{s.rotation.y=Math.sin(t*1.4+i*2)*.61;s.rotation.z=.22*Math.cos(t*1.15+i);s.position.y=s.userData.base+.052*Math.sin(t*1.6+i)});
  // Keep the old texture on the moving sheet until it clears the roller.
  const clearElapsed=night && state.clearAt ? state.time-state.clearAt : Infinity;
  const ejecting=clearElapsed<.38;
  if(!ejecting)drawPaper(text,!reduced.matches&&(t-step<.36||t%1.18<.65),clip.dictation?[]:preview?previewWords:spokenWords);
  if(night){
    // Feed the sheet over the platen and down onto the desk. Use arc length
    // along the bend so letters stay upright as the page unrolls.
    const length=1.6+.38*feed;
    sheet.userData.length=reduced.matches?length:smooth(sheet.userData.length||1.98,length,12,dt);
    const insert=Math.min(1,Math.max(0,(clearElapsed-.38)/.42));
    const reach=sheet.userData.length*(ejecting?1:1-(1-insert)**3);
    const travel=ejecting?4.8*(clearElapsed/.38)**2:0;
    const scroll=lines>3?1-(reduced.matches?0:Math.exp(-14*(t-lineAt))):0;
    tex.repeat.y=reach/3.034*720/760;
    tex.offset.y=1-tex.repeat.y-scroll*115/760;
    const bend=1.47, angle=1.38;
    for(let i=0;i<pp.count;i++){
      const s=(1-pg.attributes.uv.getY(i))*reach+travel;
      const a=Math.max(0,angle-s/bend);
      const drop=bend*(Math.cos(a)-Math.cos(angle));
      const forward=bend*(Math.sin(angle)-Math.sin(a))+Math.max(0,s-angle*bend);
      const curl=Math.max(0,1-(reach+travel-s)/.43)*Math.min(1,reach/.43);
      pp.setXYZ(i,pp.getX(i),-drop+.08*curl*curl,.04+forward);
    }
    pp.needsUpdate=true;pg.computeVertexNormals();
  }else if(!reduced.matches){
    // The roller feeds a line, then the free edge flexes and settles.
    const a=t-step,b=t-lineAt;
    const flex=.058*Math.sin(36*a)*Math.exp(-12*a)+.19*Math.sin(16*b)*Math.exp(-5*b);
    sheet.position.x=smooth(sheet.position.x,carriageTarget*.046,14,dt);
    sheet.scale.y=smooth(sheet.scale.y,.866+.049*feed+.058*Math.exp(-a*12),19,dt);
    for(let i=0;i<pp.count;i++){
      const f=-pp.getY(i)/1.119;
      pp.setZ(i,.01+.24*f+.255*f**6+flex*f*f);
    }
    pp.needsUpdate=true;pg.computeVertexNormals();
  }
  carriage.position.x=reduced.matches?carriageTarget:smooth(carriage.position.x,carriageTarget,19,dt);
  if(night){
    syncKeys();
    if(now-lastShadow>=(play?48:95)){
      renderer.shadowMap.needsUpdate=true;
      lastShadow=now;
    }
  }
  fit();
  if(clip.caption?.visible)positionCaption();
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',()=>{
   active=false;observer.disconnect();ro.disconnect();
   if(clip.dictation)return clip.fallback();
   const img=new Image();img.alt='';
   img.src=document.documentElement.lang==='fa'?'fallback-fa.png?v=4':'fallback.png?v=4';document.body.classList.add('still');container.replaceChildren(img);
 });
 container.replaceChildren(canvas);
 animate(performance.now());
}
