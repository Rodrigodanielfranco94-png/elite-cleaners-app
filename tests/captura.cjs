const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync("admin.html","utf8");
const code=src.slice(src.indexOf("function nicoMeasurePaper("),src.indexOf("function eliteReceiptArchive("));
assert(src.includes('handleReceipt(file,"guided")'));
function sample({dark=false,blank=false,cut=false}={}){
 const width=200,height=360,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const inside=x>51&&x<149&&y>(cut?-1:32)&&y<328;
  const text=!blank&&y%13<3&&x>63&&x<137;
  data[(y*width+x)*4+1]=inside&&!dark&&!text?226:45;
 }
 return {data,width,height};
}
const img=sample(),detect=eval(code+";nicoMeasurePaper");
const prev=detect(img).gray;
assert(detect(img,prev).rect);
for(const opt of [{dark:true},{blank:true},{cut:true}])assert(!detect(sample(opt),prev).rect);
assert(!detect(img,new Uint8Array(prev.length)).rect);
let tick,stopped=0,photo,now=0,denied=false,native=false,rotated=false;
const track={stop(){stopped++}},navigator={mediaDevices:{getUserMedia:async()=>{
 if(denied)throw Error();
 return {getTracks:()=>[track],getVideoTracks:()=>[track]};
}}};
const nodes=new Map(),q=k=>nodes.get(k);
const ctx={setTransform(){},translate(){},rotate(){rotated=true},drawImage(){},getImageData:()=>img};
const document={createElement:()=>({style:{},querySelector(k){
 if(!nodes.has(k))nodes.set(k,{style:{},videoWidth:1920,videoHeight:1080,clientWidth:760,clientHeight:400,readyState:4,play:async()=>{}});
 return nodes.get(k);
},showModal(){this.open=this.isConnected=true},close(){this.open=false},remove(){},getContext:()=>ctx,toBlob:cb=>cb(new Blob(["test"],{type:"image/jpeg"}))}),
 body:{append(){}},addEventListener(){},removeEventListener(){}};
const performance={now:()=>now},window=document,setInterval=f=>tick=f,clearInterval=()=>{tick=null};
const open=eval(code+";nicoGuide");
(async()=>{
 await open(f=>photo=f,()=>native=true);
 for(let i=0;i<7;i++)tick();
 await Promise.resolve();
 assert(rotated);assert.equal(stopped,1);assert(!photo);assert.equal(q("[data-main]").textContent,"Usar foto");
 q("[data-main]").onclick();assert.equal(photo.type,"image/jpeg");
 await open(()=>assert.fail(),()=>{});
 now=19000;tick();assert.equal(q("[data-retry]").hidden,false);
 await q("[data-retry]").onclick();assert.equal(stopped,2);
 tick();q("[data-main]").onclick();await Promise.resolve();assert.equal(stopped,3);
 q("[data-close]").onclick();
 denied=true;await open(()=>assert.fail(),()=>native=true);assert.equal(q("[data-retry]").hidden,false);
 q("[data-native]").onclick();assert(native);
 console.log("OK: stability, lighting, clipping, landscape, preview, timeout, retry, manual capture, permissions and camera shutdown");
})().catch(e=>{console.error(e);process.exitCode=1});
