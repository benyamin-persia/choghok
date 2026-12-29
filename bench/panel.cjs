const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const elements={},classes={toggle(){},remove(){}};
const get=id=>elements[id]??={style:{},textContent:'',scrollTop:0,scrollHeight:1000,clientHeight:100};
let copied;
const ctx={
 URLSearchParams,location:{search:'?code=fa&device=true'},
 document:{getElementById:get,documentElement:{},body:{classList:classes}},
 window:{addEventListener(){},matchMedia:()=>({matches:true})},
 Panel:{resize(){},copy(s){copied=s;return true}},
 requestAnimationFrame(){},clearTimeout(){},setTimeout(){}
};
const source=name=>fs.readFileSync('app/src/main/assets/'+name+'.js','utf8');
vm.runInNewContext(source('live')+source('panel').split('async function run()')[0],ctx);
ctx.sample=Array.from({length:100},(_,i)=>'خط '+(i+1)).join('\n');
vm.runInNewContext('transcript=sample;updateCount();preview(sample.slice(-240))',ctx);
assert.ok(get('preview').textContent.length<ctx.sample.length);
for(const button of ['quickCopy','copy']){
 copied=null;
 get(button).onclick();
 assert.equal(copied,ctx.sample);
}
console.log('Both buttons copy all 100 lines from a truncated preview');
