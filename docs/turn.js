import {Vector3,Quaternion} from 'three';

// Accumulate rotations in camera coordinates. No translation, no pole constraint.
export function turntable(canvas,camera,centerY=0,tap=()=>{}){
 const target=new Quaternion(),view=new Quaternion(),spin=new Quaternion();
 const home=camera.quaternion.clone(),center=new Vector3(0,centerY,0);
 let distance=camera.position.distanceTo(center);
 const axis=new Vector3(),pointers=new Map();
 let zoom=1,need=true,dragged=false,previous=0;
 function rotate(x,y){
   const len=Math.hypot(x,y);
   if(!len)return;
   spin.setFromAxisAngle(axis.set(-y,-x,0).normalize(),len);
   target.multiply(spin).normalize();need=true;
 }
 function magnify(factor){zoom=Math.max(.8,Math.min(1.13,zoom*factor));need=true}
 function reset(){target.identity();zoom=1;need=true}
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
 };
 canvas.onpointermove=e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;
   if(!dragged&&Math.hypot(dx,dy)<4)return;
   dragged=true;
   const old=pointers.size===2?gap():0;
   p.x=e.clientX;p.y=e.clientY;
   if(pointers.size===1){
     const s=5.8/Math.min(canvas.clientWidth,canvas.clientHeight);
     rotate(dx*s,dy*s);
   }else if(old>2)magnify(gap()/old);
 };
 let click;
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(!pointers.delete(e.pointerId))return;
   if(!pointers.size)canvas.style.cursor='grab';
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
 const update=(now=performance.now())=>{
   const dt=Math.min(.055,(now-previous)/1000);previous=now;
   if(!need)return false;
   view.slerp(target,1-Math.exp(-dt*(pointers.size?28:13)));
   camera.quaternion.copy(home).multiply(view);
   camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(center);
   camera.zoom+=(zoom-camera.zoom)*(1-Math.exp(-dt*14));
   camera.updateProjectionMatrix();
   need=view.angleTo(target)>.0001||Math.abs(camera.zoom-zoom)>.0001;
   return true;
 };
 return {update,reset,resize(d){distance=d;need=true},get dragging(){return pointers.size>0}};
}
