/* Granular city volumes: the timeline and the map share one material and geography. */
"use strict";
(() => {
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const compact = matchMedia("(max-width:760px)").matches;
  const zones = ["citadel", "factory", "carnival", "mile", "zero", "under", "east"];
  let seed = 261103;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const vertices = [];
  function point(x, y, z, region, shade, kind = 0) {
    vertices.push(x, y, z, region, shade, random(), kind, .5 + random());
  }
  function block(x, z, w, d, height, region, kind = 0, base = 0) {
    const n = Math.ceil((w * d + height * (w + d)) * 38000);
    for (let i = 0; i < n; i++) {
      const face = random(), a = random(), b = random();
      if (face < .35) point(x + (a - .5) * w, base + height, z + (b - .5) * d, region, .62 + random() * .38, kind);
      else if (face < .67) point(x + (a - .5) * w, base + b * height, z + d / 2, region, .25 + random() * .3, kind);
      else point(x + w / 2, base + b * height, z + (a - .5) * d, region, .35 + random() * .4, kind);
    }
  }
  // Uneven shorelines and building heights leave a dense, irregular silhouette.
  for (let row = -17; row <= 17; row++) for (let col = -17; col <= 17; col++) {
    const x = col * .055, z = row * .055, r = Math.hypot(x, z * 1.02);
    if (Math.abs(x) < .06 || Math.abs(z) < .06 || r > .96 + random() * .17 || random() < .12) continue;
    const region = x > .57 && z > .57 ? 6 : (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
    const profile = [1, .55, .48, 1.35, 1, 1, .35][region];
    const h = .018 + Math.pow(random(), 2.6) * .19 * (1.18 - r * .55) * profile;
    block(x, z, .021 + random() * .024, .022 + random() * .023, h, region);
    if (random() > .85) block(x, z, .014, .013, h * .4, region, 0, h);
  }
  // A few substantial landmarks give each quarter its own silhouette.
  block(-.42,-.44,.20,.14,.055,0);
  block(-.42,-.44,.12,.10,.24,0,0,.055);
  block(-.50,-.44,.035,.07,.19,0);
  block(-.34,-.44,.035,.07,.19,0);
  for(let i=0;i<4;i++)block(.30+i*.07,-.40,.04,.16,.07,1);
  for(let i=0;i<3;i++)block(.34+i*.07,-.49,.014,.014,.23-i*.025,1);
  for(let i=0;i<3;i++)block(.31+i*.1,.36,.055,.07,.30+i*.045,3);
  for(let i=0;i<2400;i++){
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.14;
    point(-.42+Math.cos(a)*r,.03+(.14-r)*.8,.4+Math.sin(a)*r,2,.3+random()*.5);
  }
  // The AEGIS tower is a tapered volume, not a diagram marker.
  for (let i = 0; i < 8; i++) block(0, 0, .11 - i * .009, .10 - i * .008, .085, 4, 1, i * .082);
  for (let i = 0; i < 400; i++) point((random() - .5) * .012, .65 + random() * .17, (random() - .5) * .012, 4, 1, 1);
  // Crosswall has weight and thickness; its fragments divide the four territories.
  for (let i = -30; i <= 30; i++) {
    if (Math.abs(i) < 4) continue;
    block(i * .031, 0, .028, .018, .04, 4, 2);
    block(0, i * .031, .018, .028, .04, 4, 2);
  }
  for (let i = 0; i < 17000; i++) {
    const x = (random() - .5) * 2.25, z = (random() - .5) * 2.2, r = Math.hypot(x, z);
    if (r > 1.1 || Math.abs(x) < .045 || Math.abs(z) < .045) continue;
    point(x, -.005 - random() * .025, z, (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0), .15 + random() * .5, 3);
  }
  // Subterranean currents wander between chambers, without a repeating square grid.
  for (let branch = 0; branch < 17; branch++) for (let i = 0; i < 580; i++) {
    const a = random() * 2 - 1, width = (random() - .5) * .025;
    const bend = Math.sin(a * 3 + branch * .8) * .13 + (branch / 16 - .5) * 1.5;
    const x = branch % 2 ? a : bend + width, z = branch % 2 ? bend + width : a;
    point(x, -.1 + (random() - .5) * .045, z, 5, .3 + random() * .7, 4);
  }
  const data = new Float32Array(vertices);
  const vertex = `
    precision highp float;
    attribute vec4 aPosition;
    attribute vec4 aMaterial;
    uniform float uTime,uDpr,uSplit,uTower,uRuin,uBlast,uUnder,uSelected,uMap,uExposure;
    uniform vec2 uTilt;
    varying vec3 vColor;
    varying float vAlpha;
    vec3 palette(float q){
      if(q<.5)return vec3(1.0,.23,.29);
      if(q<1.5)return vec3(.31,.93,.63);
      if(q<2.5)return vec3(.94,.32,.72);
      if(q<3.5)return vec3(1.0,.74,.29);
      if(q>4.5&&q<5.5)return vec3(1.0,.4,.12);
      if(q>5.5)return vec3(.2,.82,.73);
      return vec3(.68,.78,.83);
    }
    void main(){
      vec3 p=aPosition.xyz;
      float q=aPosition.w, shade=aMaterial.x, seed=aMaterial.y, kind=aMaterial.z;
      float alpha=1.0;
      if(kind<.5||abs(kind-3.0)<.1){
        p.xz+=sign(p.xz)*uSplit*.065;
        p.y+=uSplit*sin(uTime*.34+q*1.7)*.009;
      }
      if(abs(kind-1.0)<.1){
        p.y*=uTower*(1.0-uRuin*.79);
        p.xz+=uRuin*vec2(sin(seed*145.0),cos(seed*89.0))*.08*(p.y+.2);
        alpha*=uTower;
      }
      if(abs(kind-2.0)<.1)alpha*=uSplit;
      float distance=length(p.xz);
      float blast=uBlast*(.2+seed*.8)*max(.0,1.1-distance);
      p+=vec3(sin(seed*32.0),.4+seed,cos(seed*39.0))*blast*.45;
      if(abs(kind-3.0)<.1){
        p.y+=sin(seed*61.0+uTime*.5)*.008;
        alpha*=.6;
      }
      if(kind>3.5){alpha*=uUnder;p.y+=sin(uTime*.5+seed*50.0)*.008;}
      else {alpha*=1.0-uUnder*.86;p.y+=uUnder*.38;}
      p.x+=uTilt.x*p.y*.22;
      p.z+=uTilt.y*p.y*.15;
      float xx=p.x+p.z*.10;
      float yy=p.z*.76-p.y*.92+.12;
      float selected=1.0-step(.1,abs(q-uSelected));
      vec3 cold=mix(vec3(.14,.31,.45),vec3(.77,.89,.98),shade);
      float colored=uSplit*(.26+selected*uMap*.44);
      vColor=mix(cold,palette(q)*(.45+shade*.65),colored);
      vColor=mix(vColor,vec3(1.0,.12,.2),uBlast*.8);
      if(kind>3.5)vColor=mix(vec3(.48,.24,.12),vec3(1.0,.67,.37),shade);
      float shimmer=.86+.14*sin(seed*90.0+uTime*(.4+seed));
      vAlpha=alpha*shimmer*(.33+shade*.55)*(1.0+selected*uMap*.42);
      if(abs(kind-1.0)<.1){vColor=mix(vColor,vec3(.65,.87,1.0),1.0-uRuin);vAlpha*=1.7-uRuin*.7;}
      if(kind>3.5)vAlpha*=2.5;
      if(seed>.982){vAlpha*=1.7;vColor=mix(vColor,vec3(.86,.94,1.0),.3);}
      vAlpha*=uExposure;
      gl_PointSize=max(1.0,(.57+pow(seed,12.0)*1.0)*uDpr);
      gl_Position=vec4(xx/1.27,-yy/1.27,0.0,1.0);
    }`;
  const fragment = `precision mediump float;varying vec3 vColor;varying float vAlpha;
    void main(){float d=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.1,1.0,d))*vAlpha;if(a<.008)discard;gl_FragColor=vec4(vColor,a);}`;

  function cityRenderer(canvas, isMap) {
    const cx = canvas.getContext("2d"), off = document.createElement("canvas");
    let gl; try { gl = off.getContext("webgl", { alpha:true, antialias:false, powerPreference:"low-power" }); } catch {}
    let program, uniforms, lost = false;
    function init() {
      const shader = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; } return s;
      };
      const v = shader(gl.VERTEX_SHADER, vertex), f = shader(gl.FRAGMENT_SHADER, fragment);
      if (!v || !f) return false;
      program = gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
      gl.deleteShader(v);gl.deleteShader(f);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      for(const [name,offset] of [["aPosition",0],["aMaterial",16]]){
        const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,offset);
      }
      uniforms=Object.fromEntries(["Time","Dpr","Split","Tower","Ruin","Blast","Under","Selected","Map","Tilt","Exposure"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
      return true;
    }
    if (gl && !init()) gl = null;
    if (gl) {
      off.addEventListener("webglcontextlost", e => {e.preventDefault();lost=true;});
      off.addEventListener("webglcontextrestored", () => {lost=!init();});
    }
    const state={Split:isMap?1:0,Tower:isMap?1:0,Ruin:isMap?1:0,Blast:0,Under:0};
    let size=0;
    return (time,dt,source,tilt) => {
      const step=isMap?4:Number(source.dataset.step||0), under=isMap&&source.dataset.level==="under";
      const targets={Split:step>=3?1:0,Tower:step>0?1:0,Ruin:step>=3?1:0,Blast:step===2?1:0,Under:under?1:0};
      for(const k in state)state[k]+= (targets[k]-state[k])*(reduce.matches?1:1-Math.exp(-dt*3));
      const width=canvas.clientWidth, dpr=Math.min(devicePixelRatio||1,compact?1.5:2), n=Math.round(width*dpr);
      if(!n)return;
      if(size!==n){size=n;canvas.width=canvas.height=off.width=off.height=n;if(gl)gl.viewport(0,0,n,n);}
      cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,width,width);
      const selected=isMap?zones.indexOf(source.querySelector('.zone[aria-pressed="true"]')?.dataset.zone):-1;
      if(gl&&!lost){
        gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);
        for(const [k,v]of Object.entries({...state,Time:time,Dpr:dpr,Selected:selected,Map:isMap?1:0,Exposure:Math.min(1,Math.pow(width/520,1.5))}))gl.uniform1f(uniforms[k],v);
        gl.uniform2f(uniforms.Tilt,tilt.x,tilt.y);gl.drawArrays(gl.POINTS,0,data.length/8);
        cx.save();cx.globalCompositeOperation="lighter";
        cx.globalAlpha=.25;cx.filter="blur(6px)";cx.drawImage(off,0,0,width,width);
        cx.filter="none";cx.globalAlpha=1;cx.drawImage(off,0,0,width,width);cx.restore();
        canvas.dataset.renderer="particle-volume";
      } else {
        // Same geography remains readable if a device cannot create a WebGL context.
        cx.fillStyle="#b8d9ed";
        for(let i=0;i<data.length;i+=64){
          let x=data[i], y=data[i+1], z=data[i+2];const kind=data[i+6];
          if(kind>3.5&&!under||kind<3.5&&under)continue;
          if(kind===1)y*=state.Tower*(1-state.Ruin*.79);
          if(kind===2&&step<3)continue;
          if(kind===0||kind===3){x+=Math.sign(x)*state.Split*.065;z+=Math.sign(z)*state.Split*.065;}
          cx.globalAlpha=.3+data[i+4]*.7;
          cx.fillRect((.5+(x+z*.1)/2.54)*width,(.5+(z*.76-y*.92+.12)/2.54)*width,.8,.8);
        }
        cx.globalAlpha=1;canvas.dataset.renderer="canvas-volume";
      }
    };
  }

  const jobs=[];
  function mount(host, draw) {
    if(!host)return;
    const canvas=host.querySelector("canvas");if(!canvas)return;
    const tilt={x:0,y:0}, job={host,visible:false,draw:draw(canvas),tilt};
    jobs.push(job);
    host.addEventListener("pointermove",e=>{const r=host.getBoundingClientRect();tilt.x=(e.clientX-r.left)/r.width-.5;tilt.y=(e.clientY-r.top)/r.height-.5;},{passive:true});
    host.addEventListener("pointerleave",()=>{tilt.x=tilt.y=0;});
  }
  const dia=document.querySelector(".dia"), map=document.querySelector("#map"), reach=document.querySelector(".reach");
  mount(dia,canvas=>{const render=cityRenderer(canvas,false);return(t,dt,tilt)=>render(t,dt,dia.closest("#timeline"),tilt);});
  mount(map,canvas=>{const render=cityRenderer(canvas,true);return(t,dt,tilt)=>render(t,dt,map,tilt);});
  mount(reach,canvas=>{
    const cx=canvas.getContext("2d"), field=window.AegisParticles.create(canvas);let rank=4, previous=4, burst=0, size=0;
    return(t,dt)=>{
      const next=Number(reach.dataset.rank||0);
      if(previous!==next){burst=1;previous=next;}
      rank+=(next-rank)*(reduce.matches?1:1-Math.exp(-dt*4));burst*=Math.exp(-dt*2);
      const w=canvas.clientWidth,dpr=Math.min(devicePixelRatio||1,2),n=Math.round(w*dpr);
      if(!n)return;if(size!==n){size=n;canvas.width=canvas.height=n;}
      cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,w,w);
      field.draw(cx,{x:w/2,y:w/2,R:w*(.20+rank*.06),t,voice:burst*.7,surge:0,corrupt:0,calm:reduce.matches,dpr});
    };
  });
  let raf=0,last=0;
  function schedule(){if(!raf&&!document.hidden&&jobs.some(j=>j.visible))raf=requestAnimationFrame(frame);}
  function frame(now){
    raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
    for(const job of jobs)if(job.visible)job.draw(reduce.matches?4.2:now/1000,dt,reduce.matches?{x:0,y:0}:job.tilt);
    if(!reduce.matches)schedule();
  }
  const observer=new IntersectionObserver(entries=>{for(const e of entries){const j=jobs.find(j=>j.host===e.target);j.visible=e.isIntersecting;}schedule();},{rootMargin:"80px"});
  for(const job of jobs)observer.observe(job.host);
  const changes=new MutationObserver(schedule);
  for(const host of [document.querySelector("#timeline"),map,reach])if(host)changes.observe(host,{attributes:true,attributeFilter:["data-step","data-level","data-rank","aria-pressed"],subtree:host===map});
  new ResizeObserver(schedule).observe(document.body);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else{last=0;schedule();}});
  reduce.addEventListener("change",schedule);
})();
