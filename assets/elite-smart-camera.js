/* Local camera preview. Returns a File; never writes to storage or Firestore. */
(function(root){
"use strict";
root.eliteOpenSmartCamera=async function(){
 if(!navigator.mediaDevices?.getUserMedia||!root.EliteSmartScan||!root.EliteReceiptFrame)return null;
 let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}}});}catch(e){return null;}
 return new Promise(resolve=>{
 const panel=document.createElement("div");panel.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#101827;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px";
 const video=document.createElement("video");video.playsInline=true;video.muted=true;video.autoplay=true;video.style.cssText="width:100%;height:60vh;object-fit:contain";
 const status=document.createElement("div");status.setAttribute("role","status");status.textContent="Colocá el recibo completo sobre una superficie oscura.";
 const capture=document.createElement("button"),cancel=document.createElement("button");capture.textContent="Tomar foto manualmente";cancel.textContent="Cancelar";capture.disabled=true;
 const auto=document.createElement("input");auto.type="checkbox";auto.checked=true;const label=document.createElement("label");label.append(auto," Captura automática");
 const stage=document.createElement("div");stage.style.cssText="position:relative;width:100%;height:60vh;max-width:720px";
 const outline=document.createElement("div");outline.style.cssText="position:absolute;pointer-events:none;border:3px solid #fbbf24;border-radius:8px;box-sizing:border-box;left:15%;top:8%;width:70%;height:84%";
 stage.append(video,outline);panel.append(stage,status,label,capture,cancel);
 function showFrame(f,ready){
 const vw=video.videoWidth,vh=video.videoHeight;if(!vw||!vh)return;
 const sw=stage.clientWidth,sh=stage.clientHeight,scale=Math.min(sw/vw,sh/vh),w=vw*scale,h=vh*scale;
 const b=f||{x:.15,y:.08,width:.7,height:.84};
 Object.assign(outline.style,{left:((sw-w)/2+b.x*w)+"px",top:((sh-h)/2+b.y*h)+"px",width:b.width*w+"px",height:b.height*h+"px",borderColor:ready&&f?"#22c55e":"#fbbf24"});
 }document.body.append(panel);
 let timer,done=false,busy=false,last=null,count=0;
 const sample=document.createElement("canvas"),ctx=sample.getContext("2d",{willReadFrequently:true});
 function finish(file){if(done)return;done=true;clearInterval(timer);stream.getTracks().forEach(t=>t.stop());panel.remove();window.removeEventListener("pagehide",close);resolve(file);}
 let reviewURL=null;
 function close(){if(reviewURL)URL.revokeObjectURL(reviewURL);finish(null);}
 async function review(original,frame){
 clearInterval(timer);stream.getTracks().forEach(t=>t.stop());
 let cropped=original;
 try{if(frame&&root.EliteReceiptCrop)cropped=await root.EliteReceiptCrop.crop(original,frame);}catch(e){}
 if(done)return;
 const img=document.createElement("img");img.style.cssText="max-width:100%;max-height:65vh;object-fit:contain";
 const full=document.createElement("button"),use=document.createElement("button"),toggle=document.createElement("button");
 full.textContent="Usar foto completa";use.textContent="Usar recorte";toggle.textContent="Comparar original y recorte";
 let shown=cropped;
 function preview(){if(reviewURL)URL.revokeObjectURL(reviewURL);reviewURL=URL.createObjectURL(shown);img.src=reviewURL;}
 function choose(file){if(reviewURL)URL.revokeObjectURL(reviewURL);finish(file);}
 full.onclick=()=>choose(original);use.onclick=()=>choose(cropped);toggle.onclick=()=>{shown=shown===original?cropped:original;preview();};
 use.hidden=toggle.hidden=cropped===original;
 status.textContent="Verificá que se vean todos los productos y el total.";
 panel.replaceChildren(img,status,full,use,toggle,cancel);preview();
 }
 window.addEventListener("pagehide",close);cancel.onclick=close;
 function snap(){if(done||busy||!video.videoWidth)return;busy=true;const frame=count>=5?last:null;try{const c=document.createElement("canvas");c.width=video.videoWidth;c.height=video.videoHeight;c.getContext("2d").drawImage(video,0,0);c.toBlob(b=>{if(!b){busy=false;status.textContent="No se pudo capturar. Intentá otra vez.";return;}review(new File([b],"recibo-"+Date.now()+".jpg",{type:"image/jpeg"}),frame);},"image/jpeg",.94);}catch(e){busy=false;status.textContent="No se pudo capturar.";}}
 capture.onclick=snap;video.srcObject=stream;
 video.play().then(()=>{if(done)return;timer=setInterval(()=>{if(done||busy||!video.videoWidth)return;capture.disabled=false;try{sample.width=160;sample.height=Math.max(16,Math.round(160*video.videoHeight/video.videoWidth));ctx.drawImage(video,0,0,sample.width,sample.height);const d=ctx.getImageData(0,0,sample.width,sample.height).data;const q=root.EliteSmartScan.analyze(d,sample.width,sample.height),f=root.EliteReceiptFrame.locate(d,sample.width,sample.height);count=q.ready&&f?(root.EliteReceiptFrame.stable(last,f)?count+1:1):0;last=f;showFrame(f,q.ready);status.textContent=q.issue==="lighting"?"Buscá más luz":q.issue==="overexposed"?"Evitá el reflejo":q.issue==="blur"?"Mantené el teléfono firme":!f?"Encuadrá el recibo completo":"Mantené el recibo estable";if(auto.checked&&count>=5)snap();}catch(e){status.textContent="Usá la captura manual.";clearInterval(timer);}},250);}).catch(close);
 });
};
})(window);
