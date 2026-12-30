import {Vector3,Quaternion} from 'three';

// Accumulate rotations in camera coordinates. No translation, no pole constraint.
export function turntable(canvas,camera,centerY=0,tap=()=>{},desk=false){
 const target=new Quaternion(),view=new Quaternion(),spin=new Quaternion();
 const home=camera.quaternion.clone(),center=new Vector3(0,centerY,0);
 let distance=camera.position.distanceTo(center);
 const up=new Vector3(0,1,0), right=new Vector3(1,0,0);
 const axis=new Vector3(),pointers=new Map();
 let zoom=1,need=true,dragged=false,previous=0;
 // Start the idle delay on the last input or after all fingers have lifted.
 const fromView=new Quaternion(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let opening=desk,openedAt;
 const startView=new Quaternion();
 const inverseHome=home.clone().invert();
 const homePitch=Math.asin(new Vector3(0,0,1).applyQuaternion(home).y);
 let deadline=Infinity,returnAt=null,fromZoom=1;
 function interact(){
   if(opening){opening=false;target.copy(view);zoom=camera.zoom}
   if(returnAt!==null){
     target.copy(view);zoom=camera.zoom;returnAt=null;
   }
   deadline=(desk||pointers.size)?Infinity:performance.now()+3000;
 }
 function rotate(x,y){
   interact();
   const len=Math.hypot(x,y);
   if(!len)return;
   if(desk){
     // Orbit the desk without rolling the text upside down or going below it.
     const q=home.clone().multiply(target);
     const offset=new Vector3(0,0,1).applyQuaternion(q);
     const yaw=Math.atan2(offset.x,offset.z)-x;
     const elevation=Math.max(.2,Math.min(1.51,Math.asin(offset.y)+y));
     q.setFromAxisAngle(up,yaw).multiply(spin.setFromAxisAngle(right,-elevation));
     target.copy(home).invert().multiply(q);need=true;return;
   }
   spin.setFromAxisAngle(axis.set(-y,-x,0).normalize(),len);
   target.multiply(spin).normalize();need=true;
 }
 function magnify(factor){interact();zoom=Math.max(desk ? .48 : .8,Math.min(desk?2.6:1.13,zoom*factor));need=true}
 function reset(now=performance.now()){
   opening=false;deadline=Infinity;
   fromView.copy(view);fromZoom=camera.zoom;
   target.identity();zoom=1;need=true;returnAt=now;
 }
 const gap=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
 canvas.style.touchAction='none';canvas.style.cursor='grab';
 canvas.tabIndex=0;
 canvas.title='Drag to rotate · Scroll to zoom · Double-click to reset';
 canvas.setAttribute('aria-label','3D Choghok. Rotate with arrow keys, zoom with + or −, press 0 to reset');
 if(document.documentElement.lang==='fa'){
   canvas.title='با کشیدن بچرخان، با اسکرول زوم کن و با دو کلیک به حالت اول برگرد';
   canvas.setAttribute('aria-label','چغک سه‌بعدی. با کلیدهای جهت بچرخان، با مثبت و منفی زوم کن و با صفر به حالت اول برگرد');
 }
 canvas.onpointerdown=e=>{
   if(e.button!==0)return;
   if(!pointers.size)dragged=false;else dragged=true;
   canvas.setPointerCapture(e.pointerId);
   canvas.style.cursor='grabbing';
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   interact();
 };
 canvas.onpointermove=e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;
   if(!dragged&&Math.hypot(dx,dy)<4)return;
   dragged=true;
   const old=pointers.size===2?gap():0;
   p.x=e.clientX;p.y=e.clientY;
   if(pointers.size===1){
     const s=(desk?3.5:5.8)/Math.min(canvas.clientWidth,canvas.clientHeight);
     rotate(dx*s,dy*s);
   }else if(old>2)magnify(gap()/old);
 };
 let click;
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(!pointers.delete(e.pointerId))return;
   if(!pointers.size){canvas.style.cursor='grab';interact()}
   if(e.type==='pointerup'&&!dragged){
     clearTimeout(click);click=setTimeout(()=>tap(e),220)
   }
 };
 canvas.ondblclick=e=>{e.preventDefault();clearTimeout(click);reset()};
 canvas.addEventListener('wheel',e=>{
   e.preventDefault();magnify(Math.exp(-Math.sign(e.deltaY)*Math.min(.075,Math.abs(e.deltaY)*(e.deltaMode?.03:.00085))));
 },{passive:false});
 canvas.onkeydown=e=>{
   const args={ArrowUp:[0,-.21],ArrowDown:[0,.21],ArrowLeft:[-.21,0],ArrowRight:[.21,0]}[e.key];
   if(args)rotate(...args);
   else if(e.key==='+'||e.key==='=')magnify(1.09);
   else if(e.key==='-')magnify(.92);
   else if(e.key==='0'||e.key==='Home')reset();
   else return;
   e.preventDefault();
 };
 const update=(now=performance.now(),ready=true)=>{
   const dt=Math.min(.055,(now-previous)/1000);previous=now;
   if(!pointers.size&&now>=deadline)reset(deadline);
   if(!need&&!opening)return false;
   if(opening){
     if(ready)openedAt??=now;
     const p=openedAt===undefined?0:Math.min(1,(now-openedAt)/3000);
     const ease=1-(1-p)**3*(1+3*p);
     const yaw=-1.08*(1-ease);
     const pitch=.36+(homePitch-.36)*ease;
     startView.setFromAxisAngle(up,yaw).multiply(spin.setFromAxisAngle(right,-pitch));
     view.copy(inverseHome).multiply(startView);
     camera.zoom=.91+.09*ease;
     if(p===1){opening=false;view.identity()}
   }else if(returnAt!==null){
     const p=reduced.matches?1:Math.min(1,Math.max(0,(now-returnAt)/700));
     const ease=p*p*(3-2*p);
     view.slerpQuaternions(fromView,target,ease);
     camera.zoom=fromZoom+(1-fromZoom)*ease;
     if(p===1)returnAt=null;
   }else{
     view.slerp(target,1-Math.exp(-dt*(pointers.size?28:13)));
     camera.zoom+=(zoom-camera.zoom)*(1-Math.exp(-dt*14));
   }
   camera.quaternion.copy(home).multiply(view);
   camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(center);
   camera.updateProjectionMatrix();
   need=returnAt!==null||view.angleTo(target)>.0001||Math.abs(camera.zoom-zoom)>.0001;
   return true;
 };
 return {update,reset,resize(d){distance=d;need=true},get dragging(){return pointers.size>0}};
}
