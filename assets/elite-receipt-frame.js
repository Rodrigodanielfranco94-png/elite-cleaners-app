/* Conservative receipt framing heuristic for light paper on darker surfaces. */
(function(root){
"use strict";
function locate(data,w,h){
 if(w<16||h<16||data.length!==w*h*4)return null;
 const mask=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
 for(let i=0;i<mask.length;i++){let k=i*4;mask[i]=(.299*data[k]+.587*data[k+1]+.114*data[k+2]>165&&Math.max(data[k],data[k+1],data[k+2])-Math.min(data[k],data[k+1],data[k+2])<65)?1:0;}
 let best=null;
 for(let i=0;i<mask.length;i++){
 if(!mask[i]||seen[i])continue;
 let head=0,tail=1,x0=w,y0=h,x1=0,y1=0;queue[0]=i;seen[i]=1;
 while(head<tail){const p=queue[head++],x=p%w,y=Math.floor(p/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
 for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&mask[q]&&!seen[q]){seen[q]=1;queue[tail++]=q;}}
 const bw=x1-x0+1,bh=y1-y0+1,area=bw*bh;
 if(area<w*h*.12||tail/area<.48||bw<12||bh<12||x0<3||y0<3||x1>=w-3||y1>=h-3)continue;
 if(!best||tail>best.pixels)best={x:x0/w,y:y0/h,width:bw/w,height:bh/h,pixels:tail};
 }
 return best;
}
function stable(a,b,t=.025){return !!a&&!!b&&["x","y","width","height"].every(k=>Math.abs(a[k]-b[k])<=t);}
const api={locate,stable};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EliteReceiptFrame=api;
})(typeof globalThis!=="undefined"?globalThis:this);
