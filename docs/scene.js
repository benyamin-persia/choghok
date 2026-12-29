import {turntable} from './turn.js?v=2';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function studio(container,clip,reduced){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.95,3.95,3.402,-3.402,.1,60);
 camera.position.set(0,7.95,14);camera.lookAt(0,2.15,0);
 const pi=Math.PI, V=(...args)=>new T.Vector3(...args), add=(p,m,x=0,y=0,z=0)=>{p.add(m);m.position.set(x,y,z);return m};
 const group=(p,x,y,z)=>add(p,new T.Group(),x,y,z);
 const model=group(scene,0,0,0);
 const light=add(scene,new T.DirectionalLight('#fff2e9',1.92),-4,8,5);
 light.castShadow=true; light.shadow.mapSize.set(1024,1024);light.shadow.radius=3;light.shadow.normalBias=.012;light.shadow.bias=-.0004;
 Object.assign(light.shadow.camera,{left:-4,right:4,top:5.5,bottom:-3,near:.1,far:20});
 add(scene,new T.HemisphereLight('#fff8ee','#e7ddd6',1.75));
 add(scene,new T.DirectionalLight('#fffef7',1.99),4,5,-4);
 add(scene,new T.DirectionalLight('#b8f7ff',.64),5,1,2);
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
 const machine=group(model,.18,0,.93);machine.rotation.y=-.14;
 box(machine,0,.125,0,3.75,.24,2.08,.112,ink);
 box(machine,0,.69,0,3.98,1.16,2.22,.233,sea);
 box(machine,0,.949,0,3.99,.89,2.23,.215,aqua);
 box(machine,0,1.285,-.12,3.96,.41,2.08,.19,'#51d9b7').rotation.x=.105;
 const keyboard=group(machine,0,1.507,-.11);keyboard.rotation.x=.105;
 box(keyboard,0,0,0,3.64,.155,1.622,.077,dark);
 const keys=[];
 const keyNames=document.documentElement.lang==='fa'?['ضصثقفغعهخح','شسیبلاتنمک','ظطزرذدئوپگ']:['QWERTYUIOP','ASDFGHJKL;','ZXCVBNM,./'];
 const [labels,face]=canvasTexture(1280,384);
 face.font='bold 68px V, sans-serif';face.textAlign='center';face.textBaseline='middle';
 face.fillStyle='#3f655f';
 const enamel=new T.MeshBasicMaterial({map:labels,transparent:true,depthWrite:false});

 for(let row=0;row<3;row++){
   for(let col=0;col<10;col++){
    if(row===2&&col>=3&&col<7)continue;
    const color=row===0&&(col===0||col===9)?coral:cream;
    const key=group(keyboard,(col-4.5)*.344,.146,(row-1)*.481);
    keys.push(key);
    cyl(key,0,0,0,.123,.132,sea);
    cyl(key,0,.055,0,.157,.075,color);
    ball(key,0,.087,0,.157,.032,.157,color);
    if(color===cream){
     face.fillText(keyNames[row][col],64+col*128,64+row*128);
     const cap=new T.PlaneGeometry(.256,.256,6,6);
     const {uv,position}=cap.attributes;
     for(let k=0;k<uv.count;k++){
       uv.setXY(k,(col+uv.getX(k))/10,(2-row+uv.getY(k))/3);
       const r=Math.hypot(position.getX(k),position.getY(k))/.157;
       position.setZ(k,.002+.032*Math.sqrt(Math.max(0,1-r*r)));
     }
     const letter=add(key,new T.Mesh(cap,enamel),0,.087,0);
     letter.rotation.x=-pi/2;
    }
   }
 }
 box(keyboard,0,.196,.481,1.32,.145,.307,.072,coral);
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
 const [tex,paper]=canvasTexture(960,480);
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 const pg=new T.PlaneGeometry(3.034,1,1,42);
 const pp=pg.attributes.position;
 for(let i=0;i<pp.count;i++){
   const f=.5-pp.getY(i);
   pp.setXYZ(i,pp.getX(i),-f*1.119,.01+.24*f+.255*f**6);
 }
 pg.computeVertexNormals();
 mesh(sheet,pg,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.87}),0,0,0);
 cyl(machine,0,1.225,1.261,.055,3.39,chrome,'x');
 const carriage=box(machine,0,1.239,1.305,.287,.141,.14,.058,brass);
 let carriageTarget=0,feed=0,prev='';
 function drawPaper(text,typing,allWords){
  const fa=document.documentElement.lang==='fa';
  if(prev===text+typing+fa)return;
  prev=text+typing+fa;
  paper.fillStyle='#fffdf0';paper.fillRect(0,0,960,480);
  for(let i=0;i<10;i++){paper.fillStyle='#ebdfc5';paper.beginPath();paper.arc(29+i*100,33,9,0,pi*2);paper.fill()}
  paper.font=fa?'700 66px V, Tahoma':'bold 58px monospace';
  paper.direction=fa?'rtl':'ltr';paper.textAlign=fa?'right':'left';paper.fillStyle='#123f3c';
  let rows=[''];
  // Reserve space for each whole word so it never jumps mid-keystroke.
  for(const [index,word] of text.split(' ').entries()){
   const row=rows.at(-1),width=paper.measureText((row+' '+(allWords[index]||word)).trim()).width;
   if(width>859)rows.push(word);else rows[rows.length-1]=(row+' '+word).trim();
  }
  rows=rows.slice(-3);
  feed=rows.length-1;
  for(let i=0;i<3;i++){paper.fillStyle='#d5ece7';paper.fillRect(60,181+i*95,835,4);paper.fillStyle='#163735';paper.fillText(rows[i]||'',fa?900:60,162+i*95)}
  const end=paper.measureText(rows.at(-1)).width;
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
 });
 const resize=()=>{renderer.setSize(container.clientWidth,container.clientHeight,false);last=0};
 const ro=new ResizeObserver(resize);ro.observe(container);resize();
 const observer=new IntersectionObserver(entries=>active=entries[0].isIntersecting);observer.observe(container);
 // Each stroke drives a wing, its key and the next letters on the paper.
 // Fast speech groups letters into a single tap. Keep the audio clock so
 // a dropped frame, a pause or replay can never put the paper out of sync.
 const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k));
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const down=V(0,-1,0);
 const tops=keys.map(key=>key.localToWorld(V(0,.119,0)));
 const depression=keyboard.localToWorld(V(0,-.084,0)).sub(keyboard.localToWorld(V()));
 const idle=[],speech=[];
 const pattern=[12,17,2,6,13,17,11,18,2,7,12,16,3,7,13,18,12,7,1,17];
 let idleTime=0,idleEnd=0,rest=0,lastTap=-1;
 const segmenter=Intl.Segmenter?new Intl.Segmenter():null;
 const split=text=>segmenter?Array.from(segmenter.segment(text),part=>part.segment):Array.from(text);
 let phrase,previewWords,spokenWords;
 function buildScores(duration){
   idle.length=speech.length=idleEnd=0;
   phrase=clip.preview||'We choose to go to the Moon in this decade and do the other things.';
   function strike(score,at,text){
     if(score.length && at-score.at(-1).at<.127){
       score.at(-1).text=text;
       return;
     }
     const index=pattern[score.length%pattern.length];
     const target=tops[index];
     score.push({at,text,index,target});
   }
   previewWords=phrase.split(' ');
   const letters=split(phrase);
   let typed='';
   for(const [i,c] of letters.entries()){
     typed+=c;
     if(c===' '){idleEnd+=.095;continue}
     strike(idle,idleEnd,typed);
     idleEnd+=.165+.027*Math.sin(i*2.24)+(/[.,،]/.test(c)?.29:0);
   }
   idleTime=idle[Math.floor(idle.length*.56)].at;idleEnd+=1.65;
   const words=clip.cues.flatMap(([,line,times])=>line.split(' ').map((word,i)=>({word,at:times[i]})));
   typed='';
   spokenWords=words.map(({word})=>word);
   words.forEach(({word,at},i)=>{
     const parts=split(word);
     const span=Math.min((words[i+1]?.at??duration)-at,.095*parts.length);
     const n=Math.max(1,Math.round(span/.158));
     if(i)typed+=' ';
     for(let j=0;j<n;j++){
       const end=Math.ceil(parts.length*(j+1)/n);
       strike(speech,at+span*j/n,typed+parts.slice(0,end).join(''));
     }
     typed+=word;
   });
 }
 function type(score,clock,dt,hop,paused){
   const current=score.findLastIndex(e=>e.at<=clock);
   const since=clock-(score[current]?.at??-1);
   const looping=score===idle;
   const until=(score[current+1]?.at??(looping?idleEnd:Infinity))-clock;
   const pause=paused||reduced.matches;
   rest=reduced.matches?0:smooth(rest,pause||Math.min(since,until)>.32?1:0,7,dt);
   const lean=current%2?1:-1;
   const impulse=pause?0:Math.exp(-(((since-.04)/.078)**2));
   const breath=Math.sin(t*2.36);
   bird.position.y=3.11+.018*breath+.33*hop-.016*impulse;
   body.rotation.x=.235-.167*rest+.026*breath+.016*impulse;
   body.rotation.y=-.286+.058*Math.sin(t*1.38)-.28*rest;
   body.rotation.z=reduced.matches?-.035:smooth(body.rotation.z,-.034*lean*(1-rest)+.029*Math.sin(t*1.9)-.126*hop,12,dt);
   body.updateMatrix();
   keys.forEach(key=>key.position.y=.146);
   const contact=score[current];
   if(contact&&contact!==lastTap){lastTap=contact;step=t}
   wings.forEach(({wing,base,tip,target,axis,d},i)=>{
     // From release to contact, follow a shallow arc between reachable
     // keys on the same side. Longer word breaks become a hovering pose.
     const j=current-((current-i)&1),before=score[j];
     const wrap=looping&&!score[j+2];
     const after=wrap?score[i]:score[j+2];
     const past=clock-(before?.at??-1),future=(after?.at??Infinity)+(wrap?idleEnd:0)-clock;
     const near=past<future?before:after;
     const travel=before&&after?ease((past-.045)/(past+future-.09)):0;
     target.copy((before||after).target);
     if(after&&before)target.lerp(after.target,travel);
     const age=Math.min(past,future);
     const press=paused?0:(1-hop)*(1-ease((age-.009)/.058));
     const lift=paused?.57:ease((age-.06)/.118);
     target.addScaledVector(depression,press);
     target.y+=.359*lift+.48*hop+.028*breath*lift;
     target.x+=d*.09*lift;
     if(near)keys[near.index].position.y-=.084*press;
     // Smoothly settle after playback changes, without lag at impact.
     if(tip.lengthSq() && (paused||tip.distanceToSquared(target)>.76)){
       tip.lerp(target,1-Math.exp(-dt*13));
     }else tip.copy(target);
     wing.position.copy(base).applyMatrix4(body.matrix);
     axis.copy(tip).sub(bird.position).sub(wing.position);
     wing.scale.y=axis.length();
     wing.quaternion.setFromUnitVectors(down,axis.normalize());
   });
   return contact?.text||'';
 }
 const fps=[];
 let resolution=renderer.getPixelRatio();
 function animate(now){
  requestAnimationFrame(animate);
  if(!active||document.hidden)return;
  const state=clip.frame(), moving=controls.update(), language=document.documentElement.lang;
  const dt=last?Math.min(.067,(now-last)*.001):.016;
  if(reduced.matches&&!moving&&!state.playing&&now-last<500&&oldLang===language)return;
  // Limit pixel cost on high-DPI devices with slow GPUs without throttling motion.
  if(last&&now-last<100&&fps.length<90&&!reduced.matches){
    fps.push(now-last);
    if(fps.length===90 && fps.reduce((a,b)=>a+b,0)/90>26 && resolution>1){
      renderer.setPixelRatio(1);resolution=1;
    }
  }
  last=now;
  if(!reduced.matches)t+=dt;
  if(language!==oldLang){buildScores(state.duration);oldLang=language;prev=''}
  const play=state.playing;
  energy=smooth(energy,play?state.level:.13+.075*Math.sin(t*2),play?10:5,dt);
  const lev=energy;
  const preview=!state.time&&!play;
  if(preview&&!reduced.matches)idleTime=(idleTime+dt)%idleEnd;
  const elapsed=Math.max(0,t-jump),hop=elapsed<.76?Math.sin(elapsed/.76*pi)**2:0;
  const still=preview||reduced.matches;
  const progress=type(still?idle:speech,still?idleTime:state.time,dt,hop,!still&&!play);
  const text=reduced.matches?(preview?phrase:state.full):progress;
  const blink=Math.pow(Math.max(0,Math.cos((t-3.76)*1.313)),300);
  eyes.forEach(o=>o.scale.y=1-.94*blink);
  beak.children[0].position.y=-.053-.022*hop;
  mic.rotation.x=-.145+.042*Math.sin(t*1.5)+lev*.065;
  live.emissiveIntensity=play?.93+lev:.14;
  dots.forEach((d,i)=>d.scale.y=(.57+lev*1.15)*(.38+.51*Math.cos(t*4.1-i*.76)**2+.55*Math.sin(i*.43)**2));
  sparks.forEach((s,i)=>{s.rotation.y=Math.sin(t*1.4+i*2)*.61;s.rotation.z=.22*Math.cos(t*1.15+i);s.position.y=s.userData.base+.052*Math.sin(t*1.6+i)});
  drawPaper(text,!reduced.matches&&(t-step<.36||t%1.18<.65),preview?previewWords:spokenWords);
  sheet.scale.y=reduced.matches?1:smooth(sheet.scale.y,.942+.023*feed+.015*Math.exp((step-t)*14),14,dt);
  carriage.position.x=reduced.matches?carriageTarget:smooth(carriage.position.x,carriageTarget,19,dt);
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',()=>{
   active=false;observer.disconnect();ro.disconnect();
   const img=new Image();img.alt='';
   img.src=document.documentElement.lang==='fa'?'fallback-fa.png?v=3':'fallback.png?v=3';document.body.classList.add('still');container.replaceChildren(img);
 });
 container.replaceChildren(canvas);
 animate(performance.now());
}
