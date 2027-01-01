
const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
class E {
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.listeners={};this.hidden=false;this.parentElement=null;this.textContent='';}
  append(...els){for(const e of els){e.parentElement=this;this.children.push(e);}}
  insertBefore(el,before){el.parentElement=this;const i=this.children.indexOf(before);if(i<0)this.children.push(el);else this.children.splice(i,0,el);}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,f){this.listeners[k]=f}
  remove(){this.parentElement.children=this.parentElement.children.filter(x=>x!==this)}
  querySelector(s){if(s.startsWith('a[href='))return old;return null}
}
const body=new E('body'),section=new E('section'),row=new E('div'),old=new E('a');old.href='https://script.google.com/macros/s/AKfycbxBll6ZeRpIo9bq4tK_CpqZufJvF9KilmgQNDzyFaPHo2zR132jtQQRkLluUif5Vqlf/exec';row.append(old);section.append(row);
const command=new E('main');command.hidden=true;let mutation;class MutationObserver{constructor(fn){mutation=fn;}observe(){}}
const listeners={},win={addEventListener:(k,f)=>listeners[k]=f};win.top=win;
const location={origin:'https://rodrigodanielfranco94-png.github.io',hash:'#home'};
const sandbox={window:win,document:{body,getElementById:id=>id==='website-leads'?section:id==='command'?command:null,createElement:tag=>new E(tag)},location,URL,MutationObserver,clearTimeout(){},setTimeout(){return 1}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'..','elite-leads-embed.js'),'utf8'),sandbox);
const [title,copy,controls,status,host]=section.children[0].children;const [open,close,stop,test,fallback]=controls.children;const toast=body.children[0], [toastTitle,toastText,toastActions]=toast.children;const [view,dismiss]=toastActions.children;
assert.equal(host.children.length,0);
assert.match(old.href,/accounts\.google\.com/);
command.hidden=false;location.hash='#command';mutation();assert.equal(host.children.length,1);assert.equal(host.hidden,true);
open.listeners.click();assert.equal(host.hidden,false);
const frame=host.children[0],frameWindow={};frame.contentWindow=frameWindow;
let sent=[];const child={parent:frameWindow,postMessage:(m,o)=>sent.push({m,o})};
const outsider={postMessage:(m,o)=>sent.push({m,o})};outsider.parent=outsider;
const nonce='a'.repeat(36);
listeners.message({origin:'https://evil.example.com',source:child,data:{type:'elite-leads:hello',nonce}});
listeners.message({origin:'https://x-script.googleusercontent.com.evil.example.com',source:child,data:{type:'elite-leads:hello',nonce}});
listeners.message({origin:'https://x-script.googleusercontent.com',source:outsider,data:{type:'elite-leads:hello',nonce}});
assert.equal(sent.length,0);
listeners.message({origin:'https://x-script.googleusercontent.com',source:child,data:{type:'elite-leads:hello',nonce:'short'}});
assert.equal(sent.length,0);
listeners.message({origin:'https://x-script.googleusercontent.com',source:child,data:{type:'elite-leads:hello',nonce}});
assert.equal(sent.length,1);assert.equal(sent[0].m.nonce,nonce);assert.equal(sent[0].m.type,'elite-leads:authorize');
listeners.message({origin:'https://x-script.googleusercontent.com',source:child,data:{type:'elite-leads:ready',nonce:'b'.repeat(36)}});
assert.doesNotMatch(status.textContent,/Bandeja privada abierta/);
listeners.message({origin:'https://x-script.googleusercontent.com',source:child,data:{type:'elite-leads:ready',nonce}});
assert.match(status.textContent,/Bandeja privada abierta/);
const inbox=(total,active=true,source=child,origin='https://x-script.googleusercontent.com',n=nonce)=>listeners.message({origin,source,data:{type:'elite-leads:inbox',nonce:n,active,total}});
inbox(0);assert.equal(toast.hidden,true);assert.match(status.textContent,/NICO conectado/);assert.equal(test.hidden,false);
inbox(1);assert.equal(toast.hidden,false);assert.match(toastText.textContent,/Llegó una nueva solicitud/);
dismiss.listeners.click();assert.equal(toast.hidden,true);
inbox(1);assert.equal(toast.hidden,true);
inbox(99,true,outsider);inbox(99,true,child,'https://other-script.googleusercontent.com');inbox(99,true,child,'https://x-script.googleusercontent.com','b'.repeat(36));assert.equal(toast.hidden,true);
inbox(0,false);assert.equal(test.hidden,true);assert.equal(toast.hidden,true);
inbox(3);assert.match(toastText.textContent,/Llegaron 2 nuevas solicitudes/);
dismiss.listeners.click();test.listeners.click();assert.match(toastTitle.textContent,/prueba/);assert.match(toastText.textContent,/PRUEBA/);dismiss.listeners.click();
close.listeners.click();assert.equal(host.children.length,1);assert.equal(host.hidden,true);assert.equal(open.hidden,false);
command.hidden=true;location.hash='#home';mutation();assert.equal(host.children.length,1);
inbox(4);assert.equal(toast.hidden,false);view.listeners.click();assert.equal(location.hash,'#command');assert.equal(host.hidden,false);assert.equal(toast.hidden,true);
stop.listeners.click();assert.equal(host.children.length,0);assert.equal(open.hidden,false);assert.equal(test.hidden,true);assert.equal(toast.hidden,true);
inbox(5);assert.equal(toast.hidden,true);
command.hidden=true;location.hash='#home';mutation();command.hidden=false;location.hash='#command';mutation();assert.equal(host.children.length,0);
open.listeners.click();listeners.pagehide();assert.equal(host.children.length,0);
assert.match(fallback.href,/accounts\.google\.com/);
console.log('OK: lazy load, verified handshake, aggregate alerts, deduplication, test button, hide/navigation, disconnect and forged message rejection');
