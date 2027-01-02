/* Elite Smart Scan: local image-quality analysis, no network requests. */
(function(root){
"use strict";
function analyze(data,w,h){
 if(!data||w<3||h<3||data.length!==w*h*4)throw new Error("Invalid frame");
 const gray=new Float32Array(w*h);let sum=0,bright=0,dark=0;
 for(let i=0;i<gray.length;i++){const k=i*4;const v=.299*data[k]+.587*data[k+1]+.114*data[k+2];gray[i]=v;sum+=v;if(v>248)bright++;if(v<35)dark++;}
 let lap=0,lap2=0,n=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;const v=4*gray[i]-gray[i-1]-gray[i+1]-gray[i-w]-gray[i+w];lap+=v;lap2+=v*v;n++;}
 const mean=sum/gray.length,sharpness=lap2/n-(lap/n)**2;
 const issue=mean<65||dark/gray.length>.65?"lighting":mean>245?"overexposed":sharpness<45?"blur":null;
 return {mean,sharpness,brightFraction:bright/gray.length,issue,ready:!issue};
}
const api={analyze};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EliteSmartScan=api;
})(typeof globalThis!=="undefined"?globalThis:this);
