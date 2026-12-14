const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scene=document.querySelector('.gesto');
const [dial,seams,traces,lines]=['dial','seams','traces','scribble'].map(k=>scene.querySelector('.'+k));
const [topLine,lowerLine]=lines.querySelectorAll('path');
const {sin,cos,exp,hypot}=Math;
const layers=new Image(),pigment=new Image();
layers.src='layers.webp';pigment.src='paint.webp';
// Blend channel pairs separately to keep fine chrome highlights smooth.
function blend(a,b,f){
  const g=256-f;
  return ((((a&0xff00ff)*g+(b&0xff00ff)*f)>>>8)&0xff00ff) |
    ((((a>>>8)&0xff00ff)*g+((b>>>8)&0xff00ff)*f)&0xff00ff00);
}
const compact=matchMedia("(max-width: 660px)").matches;
const size=compact?416:624,unit=size/1.3;
const fields=[];
let visible=false,frame=0,last=0,point=null,pressure=0,vx=0,vy=0;
const wake=[];
function material(name,x,y,w,h,angle,crop,viscosity,gain){
  const node=scene.querySelector('.'+name),canvas=document.createElement('canvas');
  canvas.className='flow'+(name==='metal'?' alloy':'');
  canvas.width=canvas.height=size;
  node.after(canvas);
  const ctx=canvas.getContext('2d'),buf=document.createElement('canvas');
  buf.width=buf.height=size;
  const src=buf.getContext('2d',{willReadFrequently:true});

  const paint=name==='orange'||name==='blue';
  const phase=fields.length*2.17;

  function capture(){
    src.setTransform(unit,0,0,unit,unit*.15,unit*.15);
    src.clearRect(-.15,-.15,1.3,1.3);
    src.translate(x+w/2,y+h/2);src.rotate(angle*Math.PI/180);
    if(name==='blue')src.scale(-1,1);
    const wet=node.querySelector('canvas');
    if(wet)src.drawImage(wet,-.62*w,-.7*h,1.24*w,1.4*h);
    else src.drawImage(paint?pigment:layers,...crop,-w/2,-h/2,w,h);
    return new Uint32Array(src.getImageData(0,0,size,size).data.buffer);
  }
  fields.push(makeFlow(ctx,capture,name,phase,viscosity,gain,()=>({point,pressure,wake,revision:node.querySelector("canvas")?.paintVersion})));
}
function makeFlow(ctx,capture,name,phase,viscosity,gain,state){
  const size=ctx.canvas.width,unit=size/1.3,cell=8,cols=size/cell+1;
  const paint=name==='orange'||name==='blue';
  const image=ctx.createImageData(size,size);
  const grid=new Float32Array(cols*cols*2);
  let pixels,revision;
  function render(t,dt){
    const current=state(),{point,pressure,wake}=current;
    if(!pixels||revision!==current.revision){pixels=capture();revision=current.revision}
    const follow=1-exp(-dt/viscosity);
    const amp=paint?.065:name==='metal'?.017:.031;
    // Inverse flow field. Each brush stroke leaves a curling wake in the texture.
    for(let j=0,k=0;j<cols;j++){
      const b=(j*cell-.15*unit)/unit;
      for(let i=0;i<cols;i++,k+=2){
        const a=(i*cell-.15*unit)/unit;
        let dx=0,dy=0;
        for(const q of wake){
          const u=a-q.x,v=b-q.y;
          const weight=q.strength*exp(-(u*u+v*v)*q.focus);
          dx+=weight*(q.dx-v*q.spin);
          dy+=weight*(q.dy+u*q.spin);
        }
        if(point){
          const u=a-point.x,v=b-point.y,r=u*u+v*v;
          const push=pressure*exp(-r*13);
          const curl=sin(t*2.3+phase+8*r);
          dx+=push*(u*.81-v*.48*curl);
          dy+=push*(v*.81+u*.48*curl);
        }
        const strain=Math.min(1,5*hypot(dx,dy)+pressure*.18);
        const fold=sin(15*a+9*b+phase+2.6*t+sin(17*b-2*t));
        dx=gain*dx+amp*strain*fold;
        dy=gain*dy+amp*strain*(cos(17*b-10*a+phase+2*t+fold)+(paint?.8:0));
        const bound=1/(1+3.1*hypot(dx,dy));
        grid[k]+=(dx*bound*unit-grid[k])*follow;
        grid[k+1]+=(dy*bound*unit-grid[k+1])*follow;
      }
    }
    // Interpolate the grid across each scanline, leaving the silhouette free to deform.
    const dest=new Uint32Array(image.data.buffer);
    for(let row=0,out=0;row<size;row++){
      const f=(row%cell)/cell;
      let k=Math.floor(row/cell)*cols*2;
      for(let col=0;col<size;col+=cell,k+=2){
        const l=k+cols*2;
        let x=grid[k]*(1-f)+grid[l]*f,y=grid[k+1]*(1-f)+grid[l+1]*f;
        const sx=1-(grid[k+2]*(1-f)+grid[l+2]*f-x)/cell;
        const sy=-(grid[k+3]*(1-f)+grid[l+3]*f-y)/cell;
        x=col-x;y=row-y;
        for(let n=0;n<cell;n++,x+=sx,y+=sy)
        {
          if(x<0||y<0||x>=size-1||y>=size-1){dest[out++]=0;continue}
          const ix=x|0,iy=y|0,z=iy*size+ix;
          const a=pixels[z],b=pixels[z+1],c=pixels[z+size],d=pixels[z+size+1];
          if(!(a|b|c|d)){dest[out++]=0;continue}
          const fx=((x-ix)*256)|0,fy=((y-iy)*256)|0;
          dest[out++]=blend(blend(a,b,fx),blend(c,d,fx),fy);
        }
      }
    }
    ctx.putImageData(image,0,0);
  }
  return {render,clear(){grid.fill(0)}};
}
Promise.all([layers.decode(),pigment.decode()]).then(()=>{
  material('scrap',0,.03,.72,.83,0,[627,0,627,627],.127,.72);
  material('orange',.03,.39,.94,.33,-29,[0,900,1269,340],.084,1.55);
  material('blue',-.02,.37,1.04,.36,-25,[0,484,1269,360],.045,1.9);
  material('fan',.55,.46,.48,.48,-8,[0,627,627,627],.09,.94);
  material('metal',0,0,1,1,0,[0,0,627,627],.18,.59);
});
function stroke(e){
  if(reduced.matches||e.pointerType==='touch'&&e.type==='pointerenter')return;
  const box=scene.getBoundingClientRect();
  const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
  if(point){
    const dx=x-point.x,dy=y-point.y,len=hypot(dx,dy);
    if(len>.003){
      leaveWake(wake,point,dx,dy,len);
      vx+=dx;vy+=dy;
    }
  }
  point={x,y};
}
function release(){point=null}
for(const type of ['pointerenter','pointerdown','pointermove'])scene.addEventListener(type,stroke);
for(const type of ['pointerleave','pointercancel'])scene.addEventListener(type,release);
scene.addEventListener('pointerup',e=>{if(e.pointerType==='touch')release()});
function animate(ms){
  if(ms-last<14){frame=requestAnimationFrame(animate);return}
  const dt=Math.min(.06,(ms-last)/1000),t=ms/1000;last=ms;
  pressure+=((point?1:0)-pressure)*(1-exp(-dt*8));
  vx*=exp(-dt*5);vy*=exp(-dt*5);
  for(const q of wake){q.strength*=exp(-dt*3.2);q.focus*=exp(-dt*.62);q.y+=dt*.045}
  while(wake.length&&wake[0].strength<.018)wake.shift();
  const active=fields.length===5&&(point||pressure>.004||wake.length);
  if(active)for(const field of fields)field.render(t,dt);
  scene.classList.toggle('flowing',!!active);
  const u=155*Math.tanh(vx*4)+19*sin(1.36*t),v=145*Math.tanh(vy*4)+17*cos(1.13*t);
  dial.style.transform='rotate('+(1.5*sin(t*.65)+u*.04)+'deg)';
  seams.style.transform='translate('+(-u*.1)+'px,'+(v*.12)+'px)';
  traces.style.transform='rotate('+(v*.05+2*sin(1.25*t))+'deg)';
  drawScent(t,u*.014,v*.013);
  topLine.setAttribute('d',`M75 186C119 126 ${367+u} ${-67+v} 286 73S${-110-u} ${364+v} 62 208S${236+u} 110 127 200Q262 ${120-v} 148 246`);
  lowerLine.setAttribute('d',`M183 467Q${347-u} 344 269 421C217 481 ${518+u} ${329-v} 367 460S315 ${482+v} 470 444Q539 421 473 391`);
  frame=requestAnimationFrame(animate);
}
function syncMotion(){
  cancelAnimationFrame(frame);
  if(reduced.matches||!visible||document.hidden){
    release();wake.length=0;vx=vy=pressure=0;
    for(const f of fields)f.clear();
    scene.classList.remove('flowing');
    drawScent(0,0,0);return;
  }
  frame=requestAnimationFrame(animate);
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncMotion()}).observe(scene);
document.addEventListener('visibilitychange',syncMotion);
reduced.addEventListener('change',syncMotion);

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

function leaveWake(wake,point,dx,dy,len){
      const count=Math.ceil(len/.075);
      for(let i=0;i<count;i++){
        const s=(i+.5)/count;
        wake.push({x:point.x+s*dx,y:point.y+s*dy,dx:dx/count,dy:dy/count,
          spin:(Math.random()-.5)*len/count*5,strength:1.55,focus:15+Math.random()*15});
      }
      wake.splice(0,Math.max(0,wake.length-18));
}
// The same fluid field in brush-local coordinates, including mirrored strokes.
function wetStroke(el,source,label){
  const area=label?.closest('section') || el.closest('.portrait,.signoff');
  const blue=el.closest('.blue')!==null;
  const output=document.createElement('canvas'),buffer=document.createElement('canvas');
  const side=label?(compact?224:304):size;
  output.width=output.height=buffer.width=buffer.height=side;
  output.style.cssText='left:-15%;width:130%;top:-80%;height:260%';
  const src=buffer.getContext('2d',{willReadFrequently:true});
  const state={wake:[],point:null,pressure:0};
  const flow=makeFlow(output.getContext('2d'),()=>{
    src.clearRect(0,0,side,side);
    src.drawImage(source,side*.03/1.3,side*.3/1.3,side*1.24/1.3,side*.7/1.3);
    return new Uint32Array(src.getImageData(0,0,side,side).data.buffer);
  },blue?'blue':'orange',Math.random()*6.28,blue?.045:.084,blue?1.9:1.55,()=>{state.revision=source.paintVersion;return state});
  let raf=0,previous=0;
  function reset(){
    cancelAnimationFrame(raf);raf=0;previous=0;
    state.wake.length=0;state.point=null;state.pressure=0;
    flow.clear();output.remove();source.style.visibility='';
  }
  function tick(now){
    raf=0;
    if(now-previous<14)return start();
    if(!source.isConnected||reduced.matches||document.hidden)return reset();
    const dt=Math.min(.06,(now-previous)/1000);previous=now;
    state.pressure+=((state.point?1:0)-state.pressure)*(1-exp(-8*dt));
    for(const q of state.wake){q.strength*=exp(-dt*3.2);q.focus*=exp(-dt*.62);q.y+=dt*.045}
    while(state.wake.length&&state.wake[0].strength<.018)state.wake.shift();
    if(!state.point&&state.pressure<.004&&!state.wake.length)return reset();
    flow.render(now/1000,dt);
    if(!output.isConnected){source.style.visibility='hidden';el.append(output)}
    raf=requestAnimationFrame(tick);
  }
  function start(){if(!raf)raf=requestAnimationFrame(tick)}
  function move(e){
    if(!source.isConnected||reduced.matches)return;
    const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
    const angle=(parseFloat(style.rotate)||0)+(label?0:parseFloat(getComputedStyle(el.parentElement).rotate)||0);
    const inverse=new DOMMatrix().rotate(angle).multiply(new DOMMatrix(style.transform==='none'?undefined:style.transform)).inverse();
    const p=inverse.transformPoint({x:e.clientX-rect.left-rect.width/2,y:e.clientY-rect.top-rect.height/2});
    const x=p.x/el.offsetWidth+.5,y=p.y/el.offsetHeight*.5+.5;
    if(x<-.1||x>1.1||Math.abs(y-.5)>(label?1.55:.64)){state.point=null;return}
    const next={x,y:label?Math.max(.32,Math.min(.68,y)) : y};
    if(state.point){
      const dx=x-state.point.x,dy=next.y-state.point.y,len=hypot(dx,dy);
      if(len>.003)leaveWake(state.wake,state.point,dx,dy,len);
    }
    state.point=next;start();
  }
  for(const name of ['pointermove','pointerdown'])area.addEventListener(name,move);
  for(const name of ['pointerleave','pointercancel','pointerup'])area.addEventListener(name,()=>state.point=null);
  return {reset,splash(){
    const x=.36+.23*Math.random(),dy=(Math.random()-.5)*.11;
    leaveWake(state.wake,{x,y:.5},.145,dy,.15);start();
  }};
}
