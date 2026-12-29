import {turntable} from './turn.js?v=2';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export function studio(container,clip,reduced){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.8,3.8,3.28,-3.28,.1,60);
 camera.position.set(0,6.02,14);camera.lookAt(0,2.16,0);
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
 const bird=group(model,1.103,2.62,-1.07);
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
  const wing=group(body,d*1.15,-.34,.45);wings.push(wing);
  wing.rotation.z=d*.68;wing.rotation.x=-.54;
  ball(wing,0,-.35,0,.375,.73,.47,aqua);
  if(d===1)for(let j=-2;j<=2;j++){
   const a=.68+j*.192,h=[.089,.20,.299,.197,.095][j+2];
   const mark=box(wing,Math.sin(a)*.372,-.33,Math.cos(a)*.47,.045,h,.045,.022,ink);
   mark.rotation.y=a;
  }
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
 for(const side of [-1,1]){ball(body,side*.43,-1.38,.23,.29,.14,.33,gold)}
 // Typewriter
 const machine=group(model,-.183,.06,1.57);machine.rotation.y=-.17;
 box(machine,0,.12,0,3.68,.24,1.96,.11,ink);
 box(machine,0,.348,0,3.93,.502,2.15,.198,sea);
 box(machine,0,.435,0,3.89,.436,2.16,.178,aqua);
 box(machine,0,.614,-.56,3.75,.724,1.057,.205,'#51d9b7');
 box(machine,0,.639,.393,3.455,.142,1.15,.07,dark);
 box(machine,0,.968,-.63,3.36,.146,.553,.07,ink);
 cyl(machine,0,1.048,-.74,.138,3.79,dark,'x');
 for(const d of [-1,1]){
  cyl(machine,d*1.89,1.05,-.74,.085,.4,chrome,'x');
  cyl(machine,d*2.04,1.05,-.74,.19,.181,ink,'x');
  cyl(machine,d*2.134,1.05,-.74,.122,.024,brass,'x');
 }
 const keys=[];
 for(let j=0;j<3;j++){
   for(let i=0;i<10;i++){
    if(j===2&&i>=3&&i<7)continue;
    const x=(i-4.5)*.315;
    const key=group(machine,x,.742+(.012*(2-j)),.076+j*.31);
    keys.push(key);
    cyl(key,0,0,0,.125,.111,sea);cyl(key,0,.055,0,.141,.07,j===0&&(i===0||i===9)?coral:cream);ball(key,0,.085,0,.14,.029,.14,j===0&&(i===0||i===9)?coral:cream);
   }
 }
 box(machine,0,.80,.696,1.21,.128,.241,.06,coral);
 box(machine,0,.372,1.083,1.01,.196,.03,.015,ink);
 for(const d of [-1,1])cyl(machine,d*.415,.37,1.102,.028,.019,brass,'z');
 const [brand,brandCtx]=canvasTexture(360,90);
 brandCtx.font='800 64px J,sans-serif';brandCtx.fillStyle='#ffefd0';brandCtx.textAlign='center';brandCtx.fillText('Choghok',180,68);
 mesh(machine,new T.PlaneGeometry(.667,.175),new T.MeshBasicMaterial({map:brand,transparent:true}),0,.38,1.106);
 const sheet=group(machine,0,1.05,-.622);
 const [tex,paper]=canvasTexture(960,480);
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 const pg=new T.PlaneGeometry(2.85,1.425,1,42);
 const pp=pg.attributes.position;
 for(let i=0;i<pp.count;i++){let f=(pp.getY(i)+.7125)/1.425;pp.setZ(i,-.075*f*f+.051*Math.sin(f*pi*2))}
 pg.computeVertexNormals();
 mesh(sheet,pg,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.87}),0,.71,0);
 cyl(machine,0,1.059,-.52,.065,3.22,chrome,'x');
 const carriage=box(machine,0,1.085,-.426,.36,.163,.15,.055,brass);
 box(machine,0,.82,-.016,2.6,.105,.026,.013,sea);
 let carriageTarget=0,feed=0,prev='';
 function drawPaper(text,typing){
  const fa=document.documentElement.lang==='fa';
  if(prev===text+typing+fa)return;
  prev=text+typing+fa;
  paper.fillStyle='#fffdf0';paper.fillRect(0,0,960,480);
  for(let i=0;i<10;i++){paper.fillStyle='#ebdfc5';paper.beginPath();paper.arc(29+i*100,33,9,0,pi*2);paper.fill()}
  paper.font=fa?'700 66px V, Tahoma':'bold 58px monospace';
  paper.direction=fa?'rtl':'ltr';paper.textAlign=fa?'right':'left';paper.fillStyle='#123f3c';
  let rows=[''];
  for(const word of text.split(' ')){
   let current=rows.at(-1),newRow=(current+' '+word).trim();
   if(paper.measureText(newRow).width>859)rows.push(word);else rows[rows.length-1]=newRow;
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
   const b=box(model,-2.12+i*.165,3.10+Math.sin(i*.46)*.185,0,.09,.36,.09,.043,i===2||i===5?coral:sea);
   dots.push(b);
 }
 const star=new T.Shape();
 star.moveTo(0,1);star.quadraticCurveTo(.085,.11,.72,0);star.quadraticCurveTo(.085,-.11,0,-1);star.quadraticCurveTo(-.085,-.11,-.72,0);star.quadraticCurveTo(-.085,.11,0,1);
 const sparks=[[-2.88,3.32,.21,brass],[-.59,4.09,.176,coral],[2.83,3.61,.21,gold],[2.945,3.22,.086,sea],[-1.05,3.86,.071,sea]].map(([x,y,r,m])=>{
  const a=mesh(model,new T.ExtrudeGeometry(star,{depth:.14,bevelEnabled:true,bevelSize:.05,bevelThickness:.08,bevelSegments:4}),m,x,y,-.8);a.scale.setScalar(r);a.userData.base=y;return a;
 });
 const canvas=renderer.domElement,ray=new T.Raycaster();
 let active=true,last=0,t=0,jump=-4,energy=0,step=0,keyIndex=0,previousText='',oldLang='',idleTime=0;
 const controls=turntable(canvas,camera,2.16,e=>{
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  if(ray.intersectObject(stand,true).length)clip.toggle();
  else if(ray.intersectObject(bird,true).length)jump=t;
 });
 const resize=()=>{renderer.setSize(container.clientWidth,container.clientHeight,false);last=0};
 const ro=new ResizeObserver(resize);ro.observe(container);resize();
 const observer=new IntersectionObserver(entries=>active=entries[0].isIntersecting);observer.observe(container);
 // Type a few letters between each pair of word onsets. The audio is the master clock.
 function typed(state){
   if(reduced.matches||!state.word)return state.full;
   const ix=clip.cues.findLastIndex(([at])=>at<=state.time);
   const at=clip.cues[ix][2],i=at.findLastIndex(a=>a<=state.time);
   if(i<0)return state.full;
   const word=state.word,dt=state.time-at[i];
   const span=Math.min(.36,word.length*.055,(at[i+1]??clip.cues[ix+1]?.[0]??state.duration)-at[i]);
   return state.full.slice(0,-word.length)+word.slice(0,1+Math.floor(word.length*dt/Math.max(.01,span)));
 }
 let idlePhrase='';
 const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k));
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
  if(oldLang!==language){
    oldLang=language;
    idlePhrase=clip.preview||'We choose to go to the Moon in this decade and do the other things.';
    idleTime=idlePhrase.length*.52;previousText='';prev='';
  }
  const play=state.playing;
  energy=smooth(energy,play?state.level:.13+.075*Math.sin(t*2),play?10:5,dt);
  const lev=energy;
  const idle=!state.time&&!play;
  if(idle&&!reduced.matches)idleTime=(idleTime+dt*7.2)%(idlePhrase.length+25);
  const text=idle?idlePhrase.slice(0,reduced.matches?idlePhrase.length:Math.floor(idleTime)):typed(state);
  const typing=text!==previousText;
  if(typing){step=t;keyIndex=(text.charCodeAt(text.length-1)||0)%keys.length;previousText=text}
  const elapsed=Math.max(0,t-jump),hop=elapsed<.76?Math.sin(elapsed/.76*pi)**2:0;
  bird.position.y=2.62+.046*Math.sin(2.25*t)+.1*lev+.32*hop;
  bird.rotation.z=.035*Math.sin(1.47*t)-.125*hop;
  bird.rotation.x=.056+.041*Math.sin(2.52*t)+.12*lev;
  body.rotation.y=-.58+.085*Math.sin(t*1.17);
  const blink=Math.pow(Math.max(0,Math.cos((t-3.76)*1.313)),300);
  eyes.forEach(o=>o.scale.y=1-.94*blink);
  beak.children[0].position.y=-.053-.12*lev*(.52+.48*Math.sin(t*17));
  wings.forEach((w,i)=>w.rotation.x=-.58-.088*Math.sin(t*2.38+i*pi)-.28*lev-.38*hop);
  mic.rotation.x=-.145+.042*Math.sin(t*1.5)+lev*.065;
  live.emissiveIntensity=play?.93+lev:.14;
  dots.forEach((d,i)=>d.scale.y=(.57+lev*1.15)*(.38+.51*Math.cos(t*4.1-i*.76)**2+.55*Math.sin(i*.43)**2));
  sparks.forEach((s,i)=>{s.rotation.y=Math.sin(t*1.4+i*2)*.61;s.rotation.z=.22*Math.cos(t*1.15+i);s.position.y=s.userData.base+.052*Math.sin(t*1.6+i)});
  drawPaper(text,!reduced.matches&&(t-step<.36||t%1.18<.65));
  sheet.scale.y=smooth(sheet.scale.y,.932+.034*feed,11,dt);
  carriage.position.x=smooth(carriage.position.x,carriageTarget,19,dt);
  keys.forEach((k,i)=>k.position.y=smooth(k.position.y,.745+(2-Math.floor(i/10))*.012-(!reduced.matches&&i===keyIndex&&t-step<.072?.081:0),29,dt));
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',()=>{
   active=false;observer.disconnect();ro.disconnect();
   const img=new Image();img.alt='';
   img.src=document.documentElement.lang==='fa'?'fallback-fa.png?v=2':'fallback.png';document.body.classList.add('still');container.replaceChildren(img);
 });
 container.replaceChildren(canvas);
 animate(performance.now());
}
