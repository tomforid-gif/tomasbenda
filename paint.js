(() => {
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const pigment=new Image();
  pigment.src='paint.webp';
  const random=(a,b)=>a+Math.random()*(b-a);
  const smooth=x=>Math.min(1,Math.max(0,x));
  const ease=x=>1-(1-smooth(x))**3;
  function paint(el){
    const dot=el.classList.contains('dot');
    const label=el.closest('.ink');
    const blue=!label && !!el.closest('.blue');
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const W=dot?260:1000,H=270,padX=dot?125:120,padY=dot?130:54;
    const scale=dot?0.65:label?0.55:matchMedia("(max-width:660px)").matches?.76:1.15;
    canvas.width=(W+2*padX)*scale;canvas.height=(H+2*padY)*scale;
    ctx.setTransform(scale,0,0,scale,padX*scale,padY*scale);
    const crop=dot?[360,0,496,450]:blue?[0,484,1269,360]:[0,900,1269,340];
    let first=true,running=false,startTime=0,frame,timer,visible=false,last=0;
    let ridges,streams,drops,duration;
    const fluid=(label||el.closest(".portrait,.signoff"))?wetStroke(el,canvas,label):null;
    const hue=blue?'#1013e9':'#ff4500';
    function seed(){
      duration=random(820,1550);
      // A ragged advancing edge. Nearby bristles travel together, individual tips split.
      const phase=random(0,6.28);
      ridges=Array.from({length:136},(_,i)=>Math.sin(i*.17+phase)*32+Math.sin(i*.48)*12+random(-18,18));
      streams=Array.from({length:label?7:14},()=>{
        const a=random(-1,1);
        return {x:random(535,800),y:(blue?141:130)+a*47,dy:random(-55,52)-(blue?50:16),end:random(906,1090),bend:random(-33,28),delay:random(.08,.38),r:random(2,13)};
      });
      drops=Array.from({length:dot?13:label?10:29},()=>{
        const angle=random(0,Math.PI*2);
        const x=dot?130+80*Math.cos(angle):random(510,900);
        const y=dot?135+80*Math.sin(angle):random(80,158);
        const dx=dot?Math.cos(angle)*random(64,148):random(80,1100-x);
        const dy=dot?Math.sin(angle)*random(64,147):random(-.95,1)*(label?100:156);
        return {x,y,dx,dy,delay:random(.12,.58),r:random(2,11),life:random(.2,.41)};
      });
    }
    function draw(now){
      if(!running)return;
      canvas.paintVersion=now;
      if(!startTime)startTime=now;
      const t=(now-startTime)/duration;
      ctx.clearRect(-padX,-padY,W+2*padX,H+2*padY);
      ctx.fillStyle=hue;
      const fade=1-smooth((t-1.42)/.55);
      if(!dot){
        for(const s of streams){
          const q=ease((t-s.delay)/.57);
          if(!q)continue;
          ctx.globalAlpha=fade*.88;
          const x=s.x+q*(s.end-s.x), y=s.y+q*s.dy;
          ctx.beginPath();ctx.moveTo(s.x,s.y-s.r);
          ctx.quadraticCurveTo((s.x+x)/2,(s.y+y)/2+s.bend*q-s.r*.45,x,y);
          ctx.quadraticCurveTo((s.x+x)/2,(s.y+y)/2+s.bend*q+s.r*.4,s.x,s.y+s.r);
          ctx.fill();
        }
      }
      ctx.globalAlpha=1;
      ctx.save();
      if(first && !dot && t<.69){
        const front=(label?170:580)+(label?960:550)*ease(t/.69);
        ctx.beginPath();ctx.moveTo(0,0);
        ridges.forEach((v,i)=>ctx.lineTo(front+v+35*Math.sin(i*.07+8*t),i*2));
        ctx.lineTo(0,H);ctx.clip();
      }
      ctx.drawImage(pigment,...crop,0,0,W,H);
      ctx.restore();
      for(const d of drops){
        const f=smooth((t-d.delay)/d.life);
        if(!f)continue;
        const q=1-(1-f)**2;
        ctx.globalAlpha=fade;
        ctx.beginPath();
        ctx.ellipse(d.x+d.dx*q,d.y+d.dy*q+15*f*f,d.r*(1.9-.9*f),d.r*.82,Math.atan2(d.dy,d.dx),0,2*Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha=1;
      if(t<2)frame=requestAnimationFrame(draw);
      else {first=false;running=false;timer=setTimeout(play,random(2300,6400))}
    }
    function play(){
      if(!visible||running||quiet.matches||document.hidden)return;
      clearTimeout(timer);seed();running=true;startTime=0;last=performance.now();
      if(!canvas.isConnected)el.append(canvas);
      el.classList.add('wet');label?.classList.add('wet-label');
      frame=requestAnimationFrame(draw);
      fluid?.splash();
    }
    function stop(){
      fluid?.reset();
      clearTimeout(timer);cancelAnimationFrame(frame);running=false;
      first=true;canvas.remove();el.classList.remove('wet');label?.classList.remove('wet-label');
    }
    const sync=()=>{if(!visible||quiet.matches||document.hidden)stop();else play()};
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(el);
    quiet.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    const area=label||el.closest('figure')||el;
    area.addEventListener('pointerenter',play);
    area.addEventListener('pointermove',()=>{if(performance.now()-last>2800)play()});
  }
  pigment.decode().then(()=>document.querySelectorAll('.brush,.dot').forEach(paint)).catch(()=>{});
})();
