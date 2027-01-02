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
 panel.append(video,status,label,capture,cancel);document.body.append(panel);
 let timer,done=false,busy=false,last=null,count=0;
 const sample=document.createElement("canvas"),ctx=sample.getContext("2d",{willReadFrequently:true});
 function finish(file){if(done)return;done=true;clearInterval(timer);stream.getTracks().forEach(t=>t.stop());panel.remove();window.removeEventListener("pagehide",close);resolve(file);}
 function close(){finish(null);}
 window.addEventListener("pagehide",close);cancel.onclick=close;
 function snap(){if(done||busy||!video.videoWidth)return;busy=true;try{const c=document.createElement("canvas");c.width=video.videoWidth;c.height=video.videoHeight;c.getContext("2d").drawImage(video,0,0);c.toBlob(b=>{if(!b){busy=false;status.textContent="No se pudo capturar. Intentá otra vez.";return;}finish(new File([b],"recibo-"+Date.now()+".jpg",{type:"image/jpeg"}));},"image/jpeg",.94);}catch(e){busy=false;status.textContent="No se pudo capturar.";}}
 capture.onclick=snap;video.srcObject=stream;
 video.play().then(()=>{if(done)return;timer=setInterval(()=>{if(done||busy||!video.videoWidth)return;capture.disabled=false;try{sample.width=160;sample.height=Math.max(16,Math.round(160*video.videoHeight/video.videoWidth));ctx.drawImage(video,0,0,sample.width,sample.height);const d=ctx.getImageData(0,0,sample.width,sample.height).data;const q=root.EliteSmartScan.analyze(d,sample.width,sample.height),f=root.EliteReceiptFrame.locate(d,sample.width,sample.height);count=q.ready&&f?(root.EliteReceiptFrame.stable(last,f)?count+1:1):0;last=f;status.textContent=q.issue==="lighting"?"Buscá más luz":q.issue==="overexposed"?"Evitá el reflejo":q.issue==="blur"?"Mantené el teléfono firme":!f?"Encuadrá el recibo completo":"Mantené el recibo estable";if(auto.checked&&count>=5)snap();}catch(e){status.textContent="Usá la captura manual.";clearInterval(timer);}},250);}).catch(close);
 });
};
})(window);
