(()=>{
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scene=document.querySelector('.gesto');
const compact=matchMedia('(max-width:660px)').matches;
// A spray which fans out from the polished edge and evaporates in air.
const mist=scene.querySelector('.scent').getContext('2d');
const dust=Array.from({length:compact?540:1050},()=>({
  at:Math.random(), speed:.13+Math.random()*.09,
  spread:Math.random()+Math.random()+Math.random()-1.5,
  size:.28+Math.random()**4*1.12,phase:Math.random()*6.28
}));
function drawScent(t,x,y){
  const c=mist;
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,260,210);
  c.save();c.translate(119+13*x,104+13*y);c.rotate(-.37+.07*Math.sin(t*.87)+.12*y);
  const breeze=Math.sin(t*.91)*9+8*y;
  const pulse=.5+.5*Math.cos(t*1.48);
  for(const d of dust){
    const u=(d.at+t*d.speed)%1;
    const h=(breeze+6*Math.sin(6*u+t))*u;
    const py=h+(d.spread*(6+53*u)+4*Math.sin(d.phase+3*t))*u;
    c.globalAlpha=Math.min(1,6*u)*(1-u**2)*(.64+.34*Math.cos(t*1.48-4*u));
    c.fillStyle=d.phase<.65?'#251d52':py>7?'#ff4c12':py<-5?'#eb4a96':'#f18a35';
    c.beginPath();c.arc(132*u,py,d.size,0,Math.PI*2);c.fill();
  }
  c.globalAlpha=1;
  c.translate(5,0);
  const light=c.createLinearGradient(-24,0,88,0);
  ['#fff0','#ed7b35','#fff','#fd68ae','#7281ff','#fff0'].forEach((col,i)=>light.addColorStop(i/5,col));
  c.fillStyle=light;
  c.beginPath();c.moveTo(-26,12);c.quadraticCurveTo(0,5,89,breeze*.5-5);c.quadraticCurveTo(25,1,-17,24);c.fill();
  c.scale(.69+.5*pulse,.69+.5*pulse);
  c.fillStyle='#ffab62';c.beginPath();c.moveTo(0,-16);c.quadraticCurveTo(1,-1,20,0);c.quadraticCurveTo(1,1,0,16);c.quadraticCurveTo(-1,1,-20,0);c.quadraticCurveTo(-1,-1,0,-16);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(0,0,2.4,0,Math.PI*2);c.fill();
  c.restore();
}
drawScent(0,0,0);

const tube=scene.querySelector('#tube');
const hand=document.createElementNS('http://www.w3.org/2000/svg','path');
hand.setAttribute('d','M201 230L201.4 47L202 33L203 47L203 230Z M198 229h8v13h-8Z M197 195a5 5 0 1 0 10 0a5 5 0 1 0 -10 0');
hand.setAttribute('fill','#ff4808');hand.setAttribute('stroke','#361808');hand.setAttribute('stroke-width','.65');
const clock=document.createElementNS('http://www.w3.org/2000/svg','svg');
clock.setAttribute('viewBox','0 0 550 550');clock.setAttribute('class','dial');
clock.append(hand);tube.closest('svg').before(clock);
let energy=0,aim=0,lean=0;
scene.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||reduced.matches)return;
 const rect=scene.getBoundingClientRect();
 aim=(e.clientX-rect.left)/rect.width-.5;energy=1;
},{passive:true});
scene.addEventListener('pointerleave',()=>aim=0);
scene.addEventListener('click',()=>energy=1.5);
function animateWhenVisible(el,render,reset){
 let visible=false,raf=0,prev=0;
 function step(ms){
   if(ms-prev>=(compact?32:21)){
     prev=ms;render(ms/1000);
   }
   raf=requestAnimationFrame(step);
 }
 function sync(){
   cancelAnimationFrame(raf);
   if(reduced.matches)reset();
   else if(visible&&!document.hidden)raf=requestAnimationFrame(step);
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(el);
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);
}
const original=tube.getAttribute('d');
const {sin,cos}=Math;
animateWhenVisible(scene,t=>{
 energy*=.95;lean+=(aim-lean)*.11;
 const a=sin(t*1.41)*24+sin(t*.54)*14+lean*82,
 b=cos(t*1.17+.6)*31+energy*16,c=sin(t*.84)*32-lean*52;
 tube.setAttribute('d',`M${9-a*.46} ${414+b*.45}C105 ${418-b} ${184+a} 310 ${127+a*.5} ${306-b*.6}C${66+a} ${302-b} ${40-c} 395 181 355C330 ${313+c} ${514+a} ${94+b} ${409+c*.7} ${108+b*.52}C${331+c} 118 ${249-a} ${292+b} 368 264C492 ${235+c} ${517+b} ${136-a} 470 176C422 ${218+a} 459 ${321-b} ${540+c*.53} ${293+a}`);
 const sec=new Date().getSeconds();
 hand.setAttribute('transform','rotate('+6*sec+' 202 195)');
 drawScent(t,lean,energy*.13);
},()=>{tube.setAttribute('d',original);hand.removeAttribute('transform');drawScent(0,0,0)});

// Ink stays where the pen laid it down. Only the next pass gets a new curve.
function pen(el){
 const strokes=[...el.querySelectorAll('path')].map((path,i)=>({
   path,base:path.getAttribute('d'),last:-1,offset:i*3.25
 }));
 animateWhenVisible(el,t=>{
   for(const s of strokes){
     const u=t+s.offset,n=Math.floor(u/7.6),f=u%7.6;
     if(s.last!==n){
       s.last=n;
       s.path.setAttribute('d',s.base.replace(/-?\d+(?:\.\d+)?/g,m=>String(+m+(Math.random()-.5)*25)+' '));
       s.len=s.path.getTotalLength();
       s.path.style.strokeDasharray=s.len+' '+(s.len+2);
     }
     const q=Math.min(1,f/1.49);
     s.path.style.strokeDashoffset=s.len*(1-q-.052*sin(4*Math.PI*q));
     s.path.style.opacity=Math.min(1,(7.6-f)*2);
   }
 },()=>strokes.forEach(s=>{s.last=-1;s.path.setAttribute('d',s.base);s.path.removeAttribute('style')}));
}
document.querySelectorAll('.scribble,.portrait .loops').forEach(pen);
})();
