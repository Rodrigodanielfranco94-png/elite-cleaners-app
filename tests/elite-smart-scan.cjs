const assert=require("node:assert/strict");
const {analyze}=require("../assets/elite-smart-scan.js");
const {locate,stable}=require("../assets/elite-receipt-frame.js");
const {bounds}=require("../assets/elite-receipt-crop.js");
const w=100,h=120;
function frame(fn){const d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;d.fill(fn(x,y),i,i+3);d[i+3]=255;}return d;}
assert.equal(analyze(frame(()=>20),w,h).issue,"lighting");
assert.equal(analyze(frame(()=>255),w,h).issue,"overexposed");
assert.equal(analyze(frame(()=>120),w,h).issue,"blur");
const paper=frame((x,y)=>x>=20&&x<80&&y>=10&&y<110?230:60);
const f=locate(paper,w,h);
assert.ok(f);assert.equal(f.x,.2);assert.equal(f.y,10/120);
assert.equal(stable(f,{...f,x:.21}),true);
assert.equal(stable(f,{...f,x:.3}),false);
assert.equal(locate(frame(()=>230),w,h),null);
const b=bounds(f,w,h);
assert.ok(b.x<=20&&b.y<=10&&b.x+b.width>=80&&b.y+b.height>=110);
assert.equal(bounds({...f,x:-1},w,h),null);
console.log("Smart Scan synthetic tests passed");
