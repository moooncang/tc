/* Ability scale: a lit city makes the difference between five ranks visible. */
"use strict";
(() => {
  const host=document.querySelector('.reach');
  if(!host)return;
  const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const colors=[[137,185,219],[107,221,213],[170,158,255],[239,189,118],[255,104,125]];
  const radii=[.12,.25,.43,.72,1.13];
  let seed=28491;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const buildings=[];
  for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
    if(x===0||z===0||random()<.15)continue;
    const px=x/5,pz=z/5;
    if(Math.hypot(px,pz)>1.16)continue;
    buildings.push({x:px,z:pz,w:.09+random()*.035,d:.09+random()*.035,h:.045+random()*.10,seed:random()});
  }
  buildings.sort((a,b)=>(a.x+a.z)-(b.x+b.z));
  const sparks=Array.from({length:100},()=>({angle:random()*Math.PI*2,r:random(),phase:random(),speed:.15+random()*.22}));
  let rank=Number(host.dataset.rank||4),previous=-1,changedAt=0,visible=false,raf=0,last=0;
  const rgba=(c,a)=>`rgba(${c.map(Math.round).join(',')},${Math.max(0,Math.min(1,a))})`;
  function frame(now){
    raf=0;
    const time=calm.matches?4:now/1000,dt=Math.min(.06,(now-last)/1000||.016);last=now;
    const next=Number(host.dataset.rank||0);
    if(next!==previous){previous=next;changedAt=time;}
    rank+=(next-rank)*(calm.matches?1:1-Math.exp(-dt*4.8));
    const age=calm.matches?5:time-changedAt,lo=Math.floor(rank),hi=Math.min(4,lo+1),f=rank-lo;
    const color=colors[lo].map((n,i)=>n+(colors[hi][i]-n)*f);
    const radius=radii[lo]+(radii[hi]-radii[lo])*f;
    const w=host.clientWidth,h=host.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const ground=h*.64,unit=w*.32;
    const project=(x,y,z)=>[w*.5+(x-z)*unit,ground+(x+z)*unit*.42-y*h];
    const path=points=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();};
    const halo=(x,y,rx,ry,c,alpha)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);
      const g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,rgba(c,alpha));g.addColorStop(.4,rgba(c,alpha*.4));g.addColorStop(1,rgba(c,0));
      ctx.fillStyle=g;ctx.fillRect(-rx,-rx,rx*2,rx*2);ctx.restore();
    };
    halo(w*.5,ground,unit*1.55,unit*.74,color,.10+rank*.015);
    // A solid terrain slab provides depth below the illuminated city, without a grid cage.
    const floor=[[-1.19,0,-1.03],[1.04,0,-1.19],[1.19,0,1.03],[-1.04,0,1.19]].map(p=>project(...p));
    path(floor);const floorLight=ctx.createLinearGradient(w*.2,h*.44,w*.8,h*.91);floorLight.addColorStop(0,'#0d1925');floorLight.addColorStop(1,'#060b13');ctx.fillStyle=floorLight;ctx.fill();
    ctx.save();ctx.clip();
    halo(w*.5,ground,unit*radius*1.4,unit*radius*.64,color,.33);
    for(const axis of [-.60,-.20,.20,.60]){
      const p=project(axis,0,-1.2),q=project(axis,0,1.2),r=project(-1.2,0,axis),s=project(1.2,0,axis);
      ctx.strokeStyle='#748b9b13';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.moveTo(...r);ctx.lineTo(...s);ctx.stroke();
    }
    ctx.restore();
    // Two traveling fronts respond once to each selection, then dissolve into the floor.
    for(let j=0;j<2;j++){
      const a=age-j*.24;
      if(a<0||a>2.2)continue;
      const r=Math.max(.01,Math.min(radius*1.30,a*radius*1.05));
      ctx.beginPath();ctx.ellipse(w*.5,ground,r*unit*1.42,r*unit*.60,0,0,Math.PI*2);
      ctx.strokeStyle=rgba(color,(1-a/2.2)*(.56-j*.16));ctx.lineWidth=2.2-j;ctx.shadowColor=rgba(color,.75);ctx.shadowBlur=12;ctx.stroke();ctx.shadowBlur=0;
    }
    for(const b of buildings){
      const distance=Math.hypot(b.x,b.z),inside=1/(1+Math.exp((distance-radius)*17));
      const shock=calm.matches?0:Math.exp(-Math.pow((distance-age*radius*1.05)/.13,2))*Math.exp(-age*.55);
      const light=inside*(.30+.09*Math.sin(time*.7+b.seed*8))+shock*.60;
      const height=b.h*(.91+rank*.025);
      const a=project(b.x-b.w/2,height,b.z-b.d/2),bb=project(b.x+b.w/2,height,b.z-b.d/2),c=project(b.x+b.w/2,height,b.z+b.d/2),d=project(b.x-b.w/2,height,b.z+b.d/2);
      const c0=project(b.x+b.w/2,0,b.z+b.d/2),d0=project(b.x-b.w/2,0,b.z+b.d/2),b0=project(b.x+b.w/2,0,b.z-b.d/2);
      const face=(pts,m)=>{path(pts);ctx.fillStyle=rgba(color.map((n,i)=>([7,12,19][i])+(n-[7,12,19][i])*(.025+m*.075+light*m)),1);ctx.fill();};
      face([bb,b0,c0,c],.47);face([d,c,c0,d0],.74);face([a,bb,c,d],1.0);
      if(shock>.10){path([a,bb,c,d]);ctx.fillStyle=rgba(color,shock*.33);ctx.shadowBlur=9;ctx.shadowColor=rgba(color,.7);ctx.fill();ctx.shadowBlur=0;}
      if(inside>.2){
        const wash=ctx.createLinearGradient(d[0],d[1],d0[0],d0[1]);
        wash.addColorStop(0,rgba(color,0));wash.addColorStop(.55,rgba(color,inside*.12));wash.addColorStop(1,rgba(color,inside*.03));
        path([d,c,c0,d0]);ctx.fillStyle=wash;ctx.fill();
      }
    }
    // Light rises through the insignia. Higher ranks have a wider and denser field.
    ctx.save();ctx.globalCompositeOperation='lighter';
    const beam=ctx.createLinearGradient(0,h*.20,0,ground);beam.addColorStop(0,rgba(color,0));beam.addColorStop(.70,rgba(color,.035+rank*.008));beam.addColorStop(1,rgba(color,.17));
    path([[w*.5-unit*radius*.30,ground],[w*.5-unit*radius*.12,h*.20],[w*.5+unit*radius*.12,h*.20],[w*.5+unit*radius*.30,ground]]);ctx.fillStyle=beam;ctx.fill();
    halo(w*.5,h*.30,w*.21,h*.19,color,.10+rank*.014);
    const count=22+Math.round(rank*18);
    for(let i=0;i<count;i++){
      const p=sparks[i],cycle=calm.matches?p.phase:(p.phase+time*p.speed)%1;
      const x=Math.cos(p.angle)*p.r*radius*.55,z=Math.sin(p.angle)*p.r*radius*.55;
      const point=project(x,cycle*(.13+rank*.055),z);
      ctx.fillStyle=rgba(color,Math.sin(cycle*Math.PI)*(.16+rank*.045));ctx.fillRect(point[0],point[1],1,1.3);
    }
    ctx.restore();
    canvas.dataset.renderer='rank-city';
    if(!calm.matches)schedule();
  }
  function schedule(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame);}
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=0;schedule();}else{cancelAnimationFrame(raf);raf=0;}},{rootMargin:'60px'}).observe(host);
  new MutationObserver(schedule).observe(host,{attributes:true,attributeFilter:['data-rank']});
  new ResizeObserver(schedule).observe(host);
  calm.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else{last=0;schedule();}});
})();
