(()=>{
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const pigment=new Image();
 const rand=(a,b)=>a+Math.random()*(b-a);
 const clamp=x=>Math.min(1,Math.max(0,x));
 const mobile=matchMedia('(max-width:660px)').matches;
 function install(el){
   const dot=el.classList.contains('dot'),label=el.closest('.ink'),hero=el.closest('.gesto');
   const blue=!label&&!!el.closest('.blue');
   const hue=blue?'#1013e9':'#ff4500';
   const crop=dot?[360,0,496,450]:blue?[0,484,1269,360]:[0,900,1269,340];
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   if(!ctx)return;
   canvas.setAttribute('aria-hidden','true');
   const w=dot?260:1000,h=270,pad=dot?125:label?116:hero?314:205,py=dot?130:label?70:170;
   const scale=dot?.55:label?.42:mobile?.72:1.1;
   canvas.width=Math.ceil((w+2*pad)*scale);canvas.height=Math.ceil((h+2*py)*scale);
   canvas.style.cssText='left:'+(-100*pad/w)+'%;top:'+(-100*py/h)+'%;width:'+(100+200*pad/w)+'%;height:'+(100+200*py/h)+'%';
   ctx.setTransform(scale,0,0,scale,pad*scale,py*scale);
   let raf,timer,visible=false,running=false,previous=0,first=true;
   function play(boost=false){
     if(!visible||quiet.matches||document.hidden||running)return;
     clearTimeout(timer);
     running=true;
     const duration=rand(790,1210),reach=pad*(boost?.94:rand(.57,.91));
     const bend=rand(-1,1)*(label?28:102);
     const phase=rand(0,6.28);
     const ridge=Array.from({length:136},(_,i)=>Math.sin(i*.17+phase)*26+Math.sin(i*.57)*11+rand(-14,14));
     const hairs=Array.from({length:label?32:78},(_,i)=>{
       const y=rand(-1,1);
       return {y,start:rand(340,620),end:1000+reach*(1-y*y)-rand(0,95),width:i%5?rand(.6,3):rand(4,11),alpha:rand(.4,.96),split:rand(-27,27)};
     });
     const drops=Array.from({length:dot?19:label?17:52},()=>{
       const a=rand(0,Math.PI*2),x=dot?130:rand(665,935);
       return {x,y:dot?135:rand(75,170),dx:dot?Math.cos(a)*rand(80,224):rand(60,990+pad-x),
         dy:dot?Math.sin(a)*rand(80,225):rand(-1,1)*(label?122:216),delay:rand(.46,.79),r:rand(1,3)+Math.random()**4*9,life:rand(.21,.56)};
     });
     let begin;
     function draw(now){
       if(now-previous<(mobile?32:16)){raf=requestAnimationFrame(draw);return}
       previous=now;begin??=now;
       const t=(now-begin)/duration,q=clamp(t),fade=1-clamp((t-1.42)/.55);
       const front=-75+(w+reach+138)*(.5-.5*Math.cos(Math.PI*q)+.033*Math.sin(2*Math.PI*q));
       ctx.clearRect(-pad,-py,w+2*pad+1,h+2*py+1);
       ctx.globalAlpha=1;
       ctx.fillStyle=hue;
       if(dot)ctx.drawImage(pigment,...crop,0,0,w,h);
       else{
         if(!first){ctx.globalAlpha=.72+.28*q;ctx.drawImage(pigment,...crop,0,0,w,h)}
         ctx.save();
         ctx.beginPath();ctx.moveTo(-2,0);
         ridge.forEach((v,i)=>ctx.lineTo(front+v+19*Math.sin(i*.07+8*t),i*2));
         ctx.lineTo(-2,h);ctx.clip();
         ctx.globalAlpha=1;ctx.drawImage(pigment,...crop,0,0,w,h);
         ctx.restore();
         // Pressure peaks in the middle. Split the tips along independent curved tracks.
         for(const br of hairs){
           const end=Math.min(br.end,front+br.split);
           if(end<=br.start)continue;
           ctx.globalAlpha=fade*br.alpha;
           ctx.beginPath();
           for(const side of [1,-1]){
             for(let i=0;i<=12;i++){
               const x=br.start+(end-br.start)*(side===1?i:12-i)/12;
               const u=(x-br.start)/(br.end-br.start),pressure=Math.sin(Math.PI*u)**.66;
               const y=133+br.y*(15+42*pressure)+bend*u*u+br.split*u+8*Math.sin(6*u+phase)+side*br.width*pressure;
               ctx.lineTo(x,y);
             }
           }
           ctx.fill();
         }
       }
       ctx.globalAlpha=fade;
       for(const d of drops){
         const f=clamp((t-d.delay)/d.life);
         if(!f)continue;
         const k=1-(1-f)**2;
         ctx.beginPath();ctx.ellipse(d.x+d.dx*k,d.y+d.dy*k+24*f*f,d.r*(2.5-1.6*f),d.r*.8,Math.atan2(d.dy,d.dx),0,Math.PI*2);ctx.fill();
       }
       if(t<2)raf=requestAnimationFrame(draw);
       else{running=false;first=false;timer=setTimeout(()=>play(),rand(1800,4300))}
     }
     if(!canvas.isConnected)el.append(canvas);
     el.classList.add('wet');label?.classList.add('wet-label');
     raf=requestAnimationFrame(draw);
   }
   function sync(){
     clearTimeout(timer);cancelAnimationFrame(raf);running=false;
     if(!visible||quiet.matches||document.hidden){
       canvas.remove();el.classList.remove('wet');label?.classList.remove('wet-label');return;
     }
     timer=setTimeout(()=>play(),blue?640:50);
   }
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(el);
   quiet.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
   const area=label||el.closest('figure')||el;
   area.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')play(true)});
   area.addEventListener('click',()=>play(true));
 }
 pigment.src='paint.webp';
 pigment.decode().then(()=>document.querySelectorAll('.brush,.dot').forEach(install));
})();
