/* PC111 notice presentation: visible feedback and per-kind opt-out until this document reloads.
 * Memory only. No role checks, receiver commands, network requests or cooldown authority. */
(()=>{'use strict';if(window.DNXNotices)return;
const muted=new Set(),records=new Map();let sequence=0,bridgeBusy=false,lastBridge=null,waitTimer=null,revealPending=false;
function text(value){const t=document.createElement('template');t.innerHTML=String(value??'');return(t.content.textContent||'').replace(/\s+/g,' ').trim()}
function keyFor(value){return text(value).toLocaleLowerCase('de').replace(/\d+(?:[.,:]\d+)*/g,'#').slice(0,600)||'message'}
function suppressed(key){return muted.has(String(key))}
function informational(root){return /^dnx-(visitor-screen|user-tune)-overlay$/.test(root.id)}
function priority(root){return root.id==='dnx-visitor-screen-overlay'?10:root.id==='dnx-user-tune-overlay'?20:30}
function release(root){if(!root)return;try{if(root.matches(':popover-open'))root.hidePopover()}catch(_){}if(!revealPending){revealPending=true;requestAnimationFrame(()=>{revealPending=false;for(const e of records.keys())if(informational(e)&&visible(e))raise(e)})}}
function visible(root){if(!root.isConnected||root.hidden||root.style.display==='none')return false;const required=records.get(root)?.required;return !required||root.classList.contains(required)}
function raise(root){if(!visible(root))return;if([...records.keys()].some(e=>e!==root&&priority(e)>priority(root)&&visible(e)&&e.matches(':popover-open')))return;const modal=document.querySelector('dialog[open][aria-modal="true"],dialog[open]:modal');if(modal&&!modal.contains(root))return;
 root.style.setProperty('z-index','2147483647','important');
 if(typeof root.showPopover==='function'){try{root.setAttribute('popover','manual');if(!root.matches(':popover-open'))root.showPopover();return}catch(_){}}
 if(root.parentElement===document.body&&root!==document.body.lastElementChild)document.body.append(root)
}
function attach(root,key,close){if(!root)return false;key=String(key);root.dataset.dnxNoticeKind=key;
 if(suppressed(key)){close();release(root);return false}
 let r=records.get(root);if(!r){r={key,close,required:root.id==='openwebrx-message-bubble'?'shown':/^dnx-(visitor-screen|user-tune)-overlay$/.test(root.id)?'dnx-visible':null};records.set(root,r);root.classList.add('dnx-notice-managed');
 const observer=new MutationObserver(()=>{if(!visible(root)){release(root);if(root.id==='openwebrx-message-bubble'&&root.style.display!=='none')root.style.display='none'}});observer.observe(root,{attributes:true,attributeFilter:['style','class','hidden']});r.observer=observer;
 }r.key=key;r.close=close;
 let options=root.querySelector(':scope > .dnx-notice-options');if(!options){options=document.createElement('div');options.className='dnx-notice-options';const label=document.createElement('label'),check=document.createElement('input'),caption=document.createElement('span');check.type='checkbox';check.className='dnx-notice-mute';check.id='dnx-notice-mute-'+(++sequence);caption.textContent='Diese Meldungsart bis zum Neuladen nicht mehr anzeigen';label.append(check,caption);options.append(label);for(const type of ['pointerdown','mousedown','click','keydown'])options.addEventListener(type,e=>e.stopPropagation());check.addEventListener('change',()=>{const current=records.get(root);if(!current)return;if(check.checked)muted.add(current.key);else muted.delete(current.key)});root.append(options)}
 options.querySelector('input').checked=false;
 let closeButton=root.querySelector(':scope > .dnx-screen-close')||options.querySelector('.dnx-notice-close');if(!closeButton){closeButton=document.createElement('button');closeButton.type='button';closeButton.className='dnx-notice-close';closeButton.textContent='Schließen ×';closeButton.addEventListener('click',()=>{records.get(root)?.close();release(root)});options.append(closeButton)}
 if(closeButton.parentElement===root&&options.nextSibling!==closeButton)root.insertBefore(options,closeButton);
 if(root.id==='dnx-user-tune-overlay'){const old=root.querySelector('.dnx-tune-close');if(old)old.style.display='none'}
 raise(root);return true
}
function show(key,title,message){let root=document.getElementById('dnx-notice-central');if(suppressed(key))return null;
 if(!root){root=document.createElement('section');root.id='dnx-notice-central';root.className='dnx-notice-card';root.setAttribute('role','alert');root.setAttribute('aria-live','assertive');root.innerHTML='<strong class="dnx-notice-heading"></strong><div class="dnx-notice-body"></div>';document.body.append(root)}
 root.querySelector('.dnx-notice-heading').textContent=String(title);root.querySelector('.dnx-notice-body').textContent=String(message);root.style.display='block';attach(root,key,()=>{root.style.display='none';release(root)});return root
}
function closeBubble(){const root=document.getElementById('openwebrx-message-bubble');if(window.UI?.bubbleTimeout){clearTimeout(UI.bubbleTimeout);UI.bubbleTimeout=null}if(root){root.classList.remove('shown');root.style.display='none';release(root)}}
function bridge(){const current=window.UI?.showBubble;if(typeof current!=='function'||current===lastBridge||current.__dnxNoticeBridge)return;const wrapped=function(message,...args){if(bridgeBusy)return current.call(this,message,...args);const kind='message:'+keyFor(message);if(suppressed(kind))return;bridgeBusy=true;try{const result=current.call(this,message,...args),root=document.getElementById('openwebrx-message-bubble');if(root){root.classList.add('dnx-notice-card');attach(root,kind,closeBubble);if(UI.bubbleTimeout)clearTimeout(UI.bubbleTimeout);UI.bubbleTimeout=setTimeout(closeBubble,8000)}return result}finally{bridgeBusy=false}};wrapped.__dnxNoticeBridge=true;lastBridge=wrapped;UI.showBubble=wrapped}
function waitNotice(event){const d=event.detail;if(!d?.guest||!['profile','tune','error'].includes(d.blocked))return;const k=d.blocked,remaining=k==='error'?0:Number(d[k]);if(k!=='error'&&(!Number.isFinite(remaining)||remaining<0))return;
 const key='guest-wait-'+k;if(suppressed(key))return;const title=k==='profile'?'Bitte mit dem Profilwechsel warten':k==='tune'?'Bitte mit dem Frequenzwechsel warten':'Aktion nicht übernommen';const until=performance.now()+remaining*1000;const render=()=>{const s=Math.max(0,Math.ceil((until-performance.now())/1000));return k==='error'?'Der Empfänger hat die Aktion nicht übernommen. Bitte den Gaststatus prüfen und erneut versuchen.':(s?'Noch '+s+' Sekunden warten. ':'Bitte kurz warten. ')+(k==='profile'?'Gäste können das Profil frühestens alle 120 Sekunden wechseln.':'Gäste können Frequenz oder Bookmark frühestens alle 30 Sekunden wechseln.')+' Häufiger bedienen? Registrieren und anmelden.'};
 const root=show(key,title,render());if(!root)return;if(waitTimer)clearInterval(waitTimer);waitTimer=setInterval(()=>{if(root.dataset.dnxNoticeKind!==key||root.style.display==='none'){clearInterval(waitTimer);waitTimer=null;return}root.querySelector('.dnx-notice-body').textContent=render();if(k!=='error'&&performance.now()>=until){root.style.display='none';release(root);clearInterval(waitTimer);waitTimer=null}},250)
}
const css=document.createElement('style');css.id='dnx-notice-style';css.textContent=`
.dnx-notice-managed{z-index:2147483647!important;margin:0!important;box-sizing:border-box!important}
.dnx-notice-managed[popover]{right:auto!important;bottom:auto!important}
.dnx-notice-card,#dnx-profil-waechter.dnx-notice-managed{position:fixed!important;left:50%!important;top:34%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%)!important;width:min(520px,calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;max-height:calc(100vh - 24px)!important;overflow:auto!important;padding:16px!important;border:2px solid #eebc59!important;border-radius:10px!important;background:#231c10!important;color:#ffedc2!important;opacity:1!important;text-align:center!important;font:14px/1.45 Arial,sans-serif!important;pointer-events:auto!important;box-shadow:0 10px 40px #000c!important;transition:none!important}
.dnx-notice-heading{display:block;font-size:16px;margin-bottom:10px}.dnx-notice-body{white-space:pre-wrap;overflow-wrap:anywhere}
.dnx-notice-options{display:flex!important;flex-direction:column!important;gap:8px!important;align-items:center!important;flex-shrink:0!important;max-width:100%!important;margin-top:12px!important;font:12px/1.35 Arial,sans-serif!important;color:#effff5!important;cursor:default!important}
.dnx-notice-options label{display:flex!important;gap:7px!important;align-items:flex-start!important;justify-content:center!important;cursor:pointer!important;white-space:normal!important;text-align:left!important}.dnx-notice-options input[type=checkbox]{appearance:auto!important;width:16px!important;height:16px!important;min-width:16px!important;flex:0 0 16px!important;margin:0!important;cursor:pointer!important;accent-color:#62d99a}
.dnx-notice-options button{display:inline-block!important;padding:5px 12px!important;min-height:28px!important;background:#123025!important;color:#fff!important;border:1px solid #8ec5aa!important;border-radius:5px!important;font:600 12px/17px Arial,sans-serif!important;cursor:pointer!important}.dnx-notice-options button:focus-visible,.dnx-notice-options input:focus-visible{outline:2px solid #fff!important;outline-offset:2px!important}
#dnx-visitor-screen-overlay.dnx-notice-managed,#dnx-user-tune-overlay.dnx-notice-managed{right:auto!important;bottom:auto!important;max-height:calc(100vh - 24px)!important;overflow:auto!important}
`;document.head.append(css);
window.DNXNotices=Object.freeze({version:'1',suppressed,attach,release,show,keyFor,snapshot:()=>({muted:[...muted],scope:'this-document-until-reload'})});window.addEventListener('dnx:guest-cooldown',waitNotice);document.addEventListener('close',()=>{for(const root of records.keys())if(visible(root))raise(root)},true);bridge();setInterval(bridge,500);
})();
