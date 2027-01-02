/* Non-destructive receipt crop helper. Coordinates normalized to source frame. */
(function(root){
"use strict";
function bounds(frame,w,h,pad=.06){
 if(!frame||![frame.x,frame.y,frame.width,frame.height,w,h,pad].every(Number.isFinite)||w<1||h<1||frame.width<=0||frame.height<=0||frame.x<0||frame.y<0||frame.x+frame.width>1.000001||frame.y+frame.height>1.000001||pad<0)return null;
 const x=Math.max(0,Math.floor((frame.x-frame.width*pad)*w)),y=Math.max(0,Math.floor((frame.y-frame.height*pad)*h));
 const right=Math.min(w,Math.ceil((frame.x+frame.width*(1+pad))*w)),bottom=Math.min(h,Math.ceil((frame.y+frame.height*(1+pad))*h));
 return {x,y,width:right-x,height:bottom-y};
}
async function crop(original,frame){
 const url=URL.createObjectURL(original);
 try{
 const img=new Image();img.src=url;await img.decode();
 const b=bounds(frame,img.naturalWidth,img.naturalHeight);if(!b)return original;
 const c=document.createElement("canvas");c.width=b.width;c.height=b.height;
 c.getContext("2d").drawImage(img,b.x,b.y,b.width,b.height,0,0,b.width,b.height);
 const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",.96));
 return blob?new File([blob],"recorte-"+original.name,{type:"image/jpeg"}):original;
 }finally{URL.revokeObjectURL(url);}
}
const api={bounds,crop};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.EliteReceiptCrop=api;
})(typeof globalThis!=="undefined"?globalThis:this);
