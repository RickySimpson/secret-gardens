(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover: hover) and (pointer: fine)'), mobile=matchMedia('(max-width: 760px)');
 const hero=document.querySelector('.hero'),veil=document.querySelector('.depth-veil'),toggle=document.querySelector('.motion-toggle');
 const scenes=[...document.querySelectorAll('[data-scene]')].map(el=>({el,top:0,height:0,visible:false}));
 const layers=[...document.querySelectorAll('[data-depth]')].map(el=>({el,coeff:el.dataset.depth.split(',').map(Number),scene:scenes.find(s=>s.el===el.closest('[data-scene]'))}));
 let paused=false;try{paused=sessionStorage.getItem('sg-motion-paused')==='true'}catch{}
 let raf=0,lastTime=0,currentX=0,currentY=0,targetX=0,targetY=0,currentScroll=window.scrollY,targetScroll=window.scrollY;
 const debug={frames:0,running:false,reduced:reduced.matches,paused,layerCount:layers.length};window.__depthDebug=debug;
 function enabled(){return !paused&&!reduced.matches&&!document.hidden&&!document.querySelector('.gallery').open}
 function measure(){for(const s of scenes){const r=s.el.getBoundingClientRect();s.top=r.top+window.scrollY;s.height=r.height}synchronize()}
 function stop(){cancelAnimationFrame(raf);raf=0;lastTime=0;debug.running=false}
 function reset(){stop();currentX=currentY=targetX=targetY=0;currentScroll=targetScroll=window.scrollY;for(const l of layers){l.el.style.transform='';l.el.style.willChange=''}veil.style.opacity=''}
 function synchronize(){debug.reduced=reduced.matches;debug.paused=paused;document.body.classList.toggle('motion-paused',paused||reduced.matches);toggle.hidden=false;toggle.disabled=reduced.matches;toggle.setAttribute('aria-pressed',String(paused||reduced.matches));toggle.querySelector('span').textContent=reduced.matches?'Reduced motion':paused?'Enable motion':'Pause motion';toggle.setAttribute('aria-label',reduced.matches?'Motion is reduced by your system preference':paused?'Enable depth motion':'Pause depth motion');if(!enabled())reset();else schedule()}
 function schedule(){if(!enabled()){if(debug.reduced!==reduced.matches)synchronize();return}if(raf)return;debug.running=true;raf=requestAnimationFrame(tick)}
 function tick(time){raf=0;if(!enabled()){synchronize();return}const dt=lastTime?Math.min(time-lastTime,50):16;lastTime=time;const ease=1-Math.exp(-dt/115);currentX+=(targetX-currentX)*ease;currentY+=(targetY-currentY)*ease;currentScroll+=(targetScroll-currentScroll)*ease;const mobileScale=mobile.matches?.32:1;
  for(const l of layers){if(!l.scene.visible)continue;const s=l.scene;const isHero=s.el===hero;const progress=isHero?Math.max(0,Math.min(currentScroll/s.height,1)):Math.max(-1,Math.min((currentScroll+innerHeight*.5-s.top-s.height*.5)/(innerHeight+s.height)*2,1));const [mx,my,sy,angle]=l.coeff;const px=isHero?currentX:0,py=isHero?currentY:0;const y=(py*my+progress*sy)*mobileScale;const x=px*mx*mobileScale;const rotation=isHero?px*angle:progress*angle; l.el.style.transform=`translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) rotateY(${rotation.toFixed(3)}deg)`;}
  if(scenes[0].visible)veil.style.opacity=(Math.min(currentScroll/scenes[0].height,1)*.24).toFixed(3);debug.frames++;
  const moving=Math.abs(targetX-currentX)>.001||Math.abs(targetY-currentY)>.001||Math.abs(targetScroll-currentScroll)>.1;
  if(moving&&scenes.some(s=>s.visible)){raf=requestAnimationFrame(tick)}else{stop();for(const l of layers)l.el.style.willChange=''}
 }
 const observer=new IntersectionObserver(entries=>{for(const e of entries){const s=scenes.find(s=>s.el===e.target);s.visible=e.isIntersecting}schedule()},{rootMargin:'60px'});scenes.forEach(s=>observer.observe(s.el));
 hero.addEventListener('pointermove',e=>{if(!enabled()||!fine.matches||e.pointerType==='touch')return;const r=hero.getBoundingClientRect();targetX=Math.max(-1,Math.min((e.clientX-r.left)/r.width*2-1,1));targetY=Math.max(-1,Math.min((e.clientY-r.top)/r.height*2-1,1));for(const l of layers)if(l.scene.el===hero)l.el.style.willChange='transform';schedule()},{passive:true});
 hero.addEventListener('pointerleave',()=>{targetX=targetY=0;schedule()},{passive:true});
 addEventListener('scroll',()=>{targetScroll=window.scrollY;schedule()},{passive:true});
 addEventListener('resize',measure,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{targetScroll=window.scrollY;measure()}});
 // Expanded service details change the positions of the scenes below them.
 document.addEventListener('toggle',event=>{if(event.target.matches('details'))measure()},{capture:true});
 reduced.addEventListener('change',synchronize);fine.addEventListener('change',()=>{targetX=targetY=0;schedule()});mobile.addEventListener('change',()=>{measure();if(!mobile.matches)closeMenu()});
 toggle.addEventListener('click',()=>{paused=!paused;try{sessionStorage.setItem('sg-motion-paused',String(paused))}catch{}synchronize()});
 const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#main-nav');
 function closeMenu(restore=false){menu.setAttribute('aria-expanded','false');nav.classList.remove('is-open');if(restore)menu.focus()}
 menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open)});
 nav.addEventListener('click',e=>{if(e.target.closest('a,button'))closeMenu();const link=e.target.closest('a[href^="#"]');if(link){const target=document.getElementById(link.hash.slice(1));if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true})}}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true')closeMenu(true)});
 document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu()});
 const gallery=document.querySelector('.gallery'),galleryTrigger=document.querySelector('[data-open-gallery]');
 galleryTrigger.addEventListener('click',()=>{gallery.querySelector('img').loading='eager';gallery.showModal();stop()});
 document.querySelector('.close-gallery').addEventListener('click',()=>gallery.close());
 gallery.addEventListener('close',()=>{if(getComputedStyle(menu).display!=='none')menu.focus();else galleryTrigger.focus();schedule()});
 gallery.addEventListener('click',e=>{if(e.target===gallery){const r=gallery.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gallery.close()}});
 document.fonts.ready.then(measure);addEventListener('load',measure,{once:true});measure();
})();


// Existing appointment and newsletter behavior.
document.querySelectorAll('[data-service]').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelector('#service').value = link.dataset.service;
  });
});

const form = document.querySelector('#appointment');
const replyMethod = document.querySelector('#reply-method');

function updateReplyFields() {
  const phone = replyMethod.value === 'phone';
  for (const method of ['email', 'phone']) {
    const active = (method === 'phone') === phone;
    const input = document.querySelector('#reply-' + method);
    document.querySelector('#' + method + '-field').hidden = !active;
    input.disabled = !active;
    input.required = active;
  }
}

replyMethod.addEventListener('change', updateReplyFields);
// Formspree resets the form after success; sync controls after native reset completes.
form.addEventListener('reset', () => setTimeout(updateReplyFields, 0));
updateReplyFields();
document.querySelector('#year').textContent = new Date().getFullYear();

// Leave usable guidance in place if the third-party signup never loads.
const newsletterEmbed = document.querySelector('#newsletter-embed');
const newsletterFallback = document.querySelector('#newsletter-fallback');
function newsletterReady() {
  const email = newsletterEmbed.querySelector('input[type="email"]');
  const submit = newsletterEmbed.querySelector('button[type="submit"], input[type="submit"]');
  return Boolean(email && submit);
}
if (newsletterReady()) {
  newsletterFallback.hidden = true;
} else {
  const newsletterObserver = new MutationObserver(() => {
    if (newsletterReady()) {
      newsletterFallback.hidden = true;
      newsletterObserver.disconnect();
    }
  });
  newsletterObserver.observe(newsletterEmbed, { childList: true, subtree: true });
}
