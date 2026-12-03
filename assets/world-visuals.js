/* Granular city volumes: the timeline and the map share one material and geography. */
"use strict";
(() => {
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const compact = matchMedia("(max-width:760px)").matches;
  const zones = ["citadel", "factory", "carnival", "mile", "zero", "under", "east"];
  let seed = 261103;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const vertices = [], surfaces = [], contours = [];
  function solidVertex(list, p, region, shade, kind, seed) { list.push(...p,region,shade,seed,kind,1); }
  function face(corners, region, shade, kind, seed) {
    for(const i of [0,1,2,0,2,3])solidVertex(surfaces,corners[i],region,shade,kind,seed);
  }
  function edge(a,b,region,shade,kind,seed) {
    solidVertex(contours,a,region,shade,kind,seed);solidVertex(contours,b,region,shade,kind,seed);
  }
  function point(x, y, z, region, shade, kind = 0) {
    vertices.push(x, y, z, region, shade, random(), kind, .5 + random());
  }
  function block(x, z, w, d, height, region, kind = 0, base = 0) {
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y=base+height;
    const a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],e=[x0,y,z1];
    const f=[x0,base,z1],g=[x1,base,z1],h=[x1,base,z0];
    const seed=.5+.5*Math.sin(x*98.8+z*78.2+height*31);
    face([a,b,c,e],region,.85,kind,seed);
    face([e,c,g,f],region,.32,kind,seed);
    face([b,h,g,c],region,.58,kind,seed);
    for(const [p,q]of [[a,b],[b,c],[c,e],[e,a],[e,f],[c,g],[b,h]])edge(p,q,region,.8,kind,seed);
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
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
    const p=[-.42+Math.cos(a)*.14,.03,.4+Math.sin(a)*.14],q=[-.42+Math.cos(b)*.14,.03,.4+Math.sin(b)*.14],tip=[-.42,.142,.4];
    for(const v of [p,q,tip])solidVertex(surfaces,v,2,.45+Math.cos(a)*.2,0,.4);
    edge(p,q,2,.7,0,.4);if(i%4===0)edge(p,tip,2,.8,0,.4);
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
  for(let branch=0;branch<17;branch++)for(let i=0;i<48;i++){
    const at=n=>{
      const a=n/24-1,bend=Math.sin(a*3+branch*.8)*.13+(branch/16-.5)*1.5;
      return branch%2?[a,-.1,bend]:[bend,-.1,a];
    };
    const a=at(i),b=at(i+1),offset=branch%2?2:0;
    const c=[...b],d=[...a];c[offset]+=.018;d[offset]+=.018;
    face([a,b,c,d],5,.65,4,branch/17);edge(a,b,5,.7,4,branch/17);
  }
  const data = new Float32Array(vertices), surfaceData = new Float32Array(surfaces), contourData = new Float32Array(contours);
  const vertex = `
    precision highp float;
    attribute vec4 aPosition;
    attribute vec4 aMaterial;
    uniform float uTime,uDpr,uSplit,uTower,uRuin,uBlast,uUnder,uSelected,uMap,uExposure,uPass;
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
      if(uPass<.5){vAlpha*=uExposure*.50;}
      else {
        // A coherent translucent body and a precise roof/edge pass carry half the image.
        float material=uPass<1.5?.42:.38;
        vAlpha=alpha*material*(.55+shade*.45)*(1.0-uBlast*.96);
        vAlpha*=.92+.18*pow(.5+.5*sin(p.y*9.0-uTime*.8),12.0);
        vAlpha*=1.0+selected*uMap*.28;
      }
      gl_PointSize=max(1.0,(.57+pow(seed,12.0)*1.0)*uDpr);
      gl_Position=vec4(xx/1.27,-yy/1.27,0.0,1.0);
    }`;
  const fragment = `precision mediump float;uniform highp float uPass;varying vec3 vColor;varying float vAlpha;
    void main(){float a=vAlpha;if(uPass<.5){float d=length(gl_PointCoord-.5)*2.0;a*=1.0-smoothstep(.1,1.0,d);}else if(uPass<1.5){a*=.94+.06*sin(gl_FragCoord.y*2.0);}if(a<.008)discard;gl_FragColor=vec4(vColor,a);}`;

  function cityRenderer(canvas, isMap) {
    const cx = canvas.getContext("2d"), off = document.createElement("canvas");
    let gl; try { gl = off.getContext("webgl", { alpha:true, antialias:false, powerPreference:"low-power" }); } catch {}
    let program, uniforms, buffers, attributes, lost = false;
    function init() {
      const shader = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("City shader:",gl.getShaderInfoLog(s));gl.deleteShader(s); return null; } return s;
      };
      const v = shader(gl.VERTEX_SHADER, vertex), f = shader(gl.FRAGMENT_SHADER, fragment);
      if (!v || !f) return false;
      program = gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
      gl.deleteShader(v);gl.deleteShader(f);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {console.warn("City renderer:",gl.getProgramInfoLog(program));return false;}
      gl.useProgram(program);
      buffers=[data,surfaceData,contourData].map(array=>{const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW);return buffer;});
      attributes=["aPosition","aMaterial"].map(name=>gl.getAttribLocation(program,name));
      attributes.forEach(loc=>gl.enableVertexAttribArray(loc));
      uniforms=Object.fromEntries(["Time","Dpr","Split","Tower","Ruin","Blast","Under","Selected","Map","Tilt","Exposure","Pass"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
      return true;
    }
    if (gl && !init()) gl = null;
    if (gl) {
      off.addEventListener("webglcontextlost", e => {e.preventDefault();lost=true;});
      off.addEventListener("webglcontextrestored", () => {lost=!init();});
    }
    const state={Split:isMap?1:0,Tower:isMap?1:0,Ruin:isMap?1:0,Blast:0,Under:0};
    let size=0,fallbackKey="";
    return (time,dt,source,tilt) => {
      const step=isMap?4:Number(source.dataset.step||0), under=isMap&&source.dataset.level==="under";
      const targets={Split:step>=3?1:0,Tower:step>0?1:0,Ruin:step>=3?1:0,Blast:step===2?1:0,Under:under?1:0};
      for(const k in state)state[k]+= (targets[k]-state[k])*(reduce.matches?1:1-Math.exp(-dt*3));
      const width=canvas.clientWidth, dpr=Math.min(devicePixelRatio||1,compact?1.5:2), n=Math.round(width*dpr);
      if(!n)return;
      if(size!==n){size=n;canvas.width=canvas.height=off.width=off.height=n;if(gl)gl.viewport(0,0,n,n);}
      const selected=isMap?zones.indexOf(source.querySelector('.zone[aria-pressed="true"]')?.dataset.zone):-1;
      const key=`${step}-${under}-${selected}-${n}`;
      if((!gl||lost)&&fallbackKey===key)return;
      cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,width,width);
      if(gl&&!lost){
        gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);
        for(const [k,v]of Object.entries({...state,Time:time,Dpr:dpr,Selected:selected,Map:isMap?1:0,Exposure:Math.min(1,Math.pow(width/520,1.5))}))gl.uniform1f(uniforms[k],v);
        gl.uniform2f(uniforms.Tilt,tilt.x,tilt.y);
        for(const [pass,mode,count]of [[1,gl.TRIANGLES,surfaceData.length/8],[2,gl.LINES,contourData.length/8],[0,gl.POINTS,data.length/8]]){
          gl.uniform1f(uniforms.Pass,pass);gl.bindBuffer(gl.ARRAY_BUFFER,buffers[pass]);
          attributes.forEach((loc,i)=>gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,i*16));
          gl.blendFuncSeparate(gl.SRC_ALPHA,pass===1?gl.ONE_MINUS_SRC_ALPHA:gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(mode,0,count);
        }
        cx.save();cx.globalCompositeOperation="lighter";
        cx.globalAlpha=.14;cx.filter="blur(6px)";cx.drawImage(off,0,0,width,width);
        cx.filter="none";cx.globalAlpha=1;cx.drawImage(off,0,0,width,width);cx.restore();
        canvas.dataset.renderer="hybrid-hologram";
        fallbackKey="";
      } else {
        // A cached still keeps faces, edges and dust on devices without WebGL.
        const colors=["#df7986","#71c9a4","#bd80bc","#c8b48a","#9fb9c6","#ffac60","#68b7b0"];
        const visible=(array,i)=>!(array[i+6]===1&&step===0||array[i+6]===2&&step<3||array[i+6]===4&&!under);
        const project=(array,i)=>{
          let x=array[i],y=array[i+1],z=array[i+2];const kind=array[i+6],seed=array[i+5];
          if(kind===1)y*=targets.Tower*(1-targets.Ruin*.79);
          if(kind===0||kind===3){x+=Math.sign(x)*targets.Split*.065;z+=Math.sign(z)*targets.Split*.065;}
          const blast=targets.Blast*(.2+seed*.8)*Math.max(0,1.1-Math.hypot(x,z));
          x+=Math.sin(seed*32)*blast*.45;y+=(.4+seed)*blast*.45;z+=Math.cos(seed*39)*blast*.45;
          if(kind!==4)y+=targets.Under*.38;
          return[(.5+(x+z*.1)/2.54)*width,(.5+(z*.76-y*.92+.12)/2.54)*width];
        };
        const paint=(array,i,alpha)=>{
          cx.globalAlpha=alpha*(under&&array[i+6]!==4?.14:1);
          return step===2?"#ec304c":step>=3||array[i+6]===4?colors[array[i+3]]:"#8eb6d2";
        };
        if(step!==2){
          for(let i=0;i<surfaceData.length;i+=24){
            if(!visible(surfaceData,i))continue;
            cx.fillStyle=paint(surfaceData,i,.12+surfaceData[i+4]*.22);cx.beginPath();
            for(let j=0;j<3;j++){const p=project(surfaceData,i+j*8);if(j)cx.lineTo(...p);else cx.moveTo(...p);}cx.closePath();cx.fill();
          }
          cx.lineWidth=.65;
          for(let i=0;i<contourData.length;i+=16){
            if(!visible(contourData,i))continue;
            cx.strokeStyle=paint(contourData,i,.32);cx.beginPath();cx.moveTo(...project(contourData,i));cx.lineTo(...project(contourData,i+8));cx.stroke();
          }
        }
        for(let i=0;i<data.length;i+=64){
          if(!visible(data,i))continue;
          cx.fillStyle=paint(data,i,.15+data[i+4]*.35);const p=project(data,i);cx.fillRect(...p,.8,.8);
        }
        cx.globalAlpha=1;canvas.dataset.renderer="canvas-hologram";fallbackKey=key;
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
