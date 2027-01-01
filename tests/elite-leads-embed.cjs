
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
const section=new E('section'),row=new E('div'),old=new E('a');old.href='https://script.google.com/macros/s/AKfycbxBll6ZeRpIo9bq4tK_CpqZufJvF9KilmgQNDzyFaPHo2zR132jtQQRkLluUif5Vqlf/exec';row.append(old);section.append(row);
const listeners={},win={addEventListener:(k,f)=>listeners[k]=f};win.top=win;
const location={origin:'https://rodrigodanielfranco94-png.github.io',hash:'#command'};
const sandbox={window:win,document:{getElementById:id=>id==='website-leads'?section:id==='command'?{}:null,createElement:tag=>new E(tag)},location,URL,clearTimeout(){},setTimeout(){return 1}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'..','elite-leads-embed.js'),'utf8'),sandbox);
const [title,copy,controls,status,host]=section.children[0].children;const [open,close,fallback]=controls.children;
assert.equal(host.children.length,0);
assert.match(old.href,/accounts\.google\.com/);
open.listeners.click();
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
close.listeners.click();assert.equal(host.children.length,0);assert.equal(open.hidden,false);
open.listeners.click();location.hash='#home';listeners.hashchange();assert.equal(host.children.length,0);
assert.match(fallback.href,/accounts\.google\.com/);
console.log('OK: lazy load, valid handshake, spoofed origin/source/nonce rejected, fallback, close, navigation cleanup');
