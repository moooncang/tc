/* AEGIS: the original tick ring, arcs, gyroscopes, hexagons and pupil,
   rendered as moving grains. This renderer does not own the intro timeline. */
"use strict";
window.AegisParticles = (() => {
  const vertex = `
    precision highp float;
    attribute vec4 aData;
    attribute vec4 aGrain;
    uniform float uTime, uDpr, uVoice, uSurge, uCorrupt, uMotion;
    uniform vec2 uPointer;
    varying vec3 vColor;
    varying float vAlpha;
    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;
    mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    void main() {
      float group = aData.x, u = aData.y, v = aData.z, w = aData.w;
      float seed = aGrain.x, t = uTime, a = u * TAU, z = 0.0;
      float brightness = 1.0, spread = .009;
      vec2 p = vec2(0.0);
      if (group < .5) {
        float tick = floor(u * 72.0);
        a = tick * TAU / 72.0 + t * .08;
        float length = mod(tick, 6.0) < .5 ? .06 : .029;
        p = vec2(cos(a), sin(a)) * (1.0 - v * length);
        spread = .0026; brightness = .66;
      } else if (group < 1.5) {
        a = floor(u * 4.0) * PI * .5 + .12 + fract(u * 4.0) * (PI * .5 - .24) - t * .15;
        p = vec2(cos(a), sin(a)) * .88;
        spread = .012; brightness = .78;
      } else if (group < 2.5) {
        float arc = floor(u * 3.0), f = fract(u * 3.0);
        a = arc < .5 ? t * .25 + f * .9 : arc < 1.5 ? -t * .18 + 2.4 + f * .45 : t * .25 + 3.6 + f * .25;
        p = vec2(cos(a), sin(a)) * (1.1 + (v - .5) * .025);
        spread = .006; brightness = .85;
      } else if (group < 5.5) {
        float i = group - 3.0;
        float phase = t * (.55 + i * .07) + i * TAU / 3.0;
        a += t * (.13 + seed * .018);
        z = sin(a) * sin(phase) * .72;
        p = turn(i * TAU / 6.0 + t * .1) * vec2(cos(a), sin(a) * cos(phase)) * .72;
        brightness = .46 + .38 * (z + .72) / 1.44;
        spread = .01 + .007 * (1.0 - abs(cos(phase)));
      } else if (group < 7.5) {
        float side = floor(u * 6.0), f = fract(u * 6.0), inner = step(6.5, group);
        float rot = t * .3 * (1.0 - inner * 2.0);
        float a0 = side * TAU / 6.0 + rot, a1 = a0 + TAU / 6.0;
        p = mix(vec2(cos(a0),sin(a0)), vec2(cos(a1),sin(a1)), f) * mix(.43,.34,inner);
        spread = .007; brightness = mix(.75,.45,inner);
      } else if (group < 8.5) {
        float lat = acos(2.0 * v - 1.0), pulse = .15 + .02 * sin(t * 2.2) + .06 * uVoice;
        a += t * .3;
        vec3 sphere = vec3(sin(lat)*cos(a), cos(lat), sin(lat)*sin(a));
        sphere.xz = turn(t * .18) * sphere.xz;
        p = sphere.xy * pulse * (.72 + w * .8);
        z = sphere.z * pulse;
        spread = .007;
        brightness = .7 + .6 * max(0.0,sphere.z);
      } else if (group < 9.5) {
        a = t * .9 + floor(u * 3.0) * TAU / 3.0;
        p = vec2(cos(a),sin(a)) * .57;
        spread = .009; brightness = .7;
      } else {
        float r = .25 + pow(v,.55) * 1.2;
        a += t * (.018 + w * .035);
        p = vec2(cos(a),sin(a)) * r;
        z = (w - .5) * .8;
        spread = .04; brightness = .1 + .12 * w;
      }
      // Coherent drift keeps the dust attached to the original silhouette.
      vec2 drift = vec2(sin(t*.8 + seed*51.0 + a*3.0), cos(t*.63 + seed*79.0 - a*2.0));
      p += (vec2(v-.5,w-.5)*2.0 + drift*.35*uMotion) * spread;
      p += uPointer * z * .055;
      float c = uCorrupt, beat = floor(t*18.0);
      float fracture = hash(floor(group) + beat);
      p += c*c * vec2((fracture-.5)*.42, sin(seed*91.0+t*9.0)*.045);
      p *= 1.0 + c*c * (hash(seed*53.0)-.5) * .25;
      float flicker = .73 + .27*sin(t*(1.2+seed)+seed*123.0);
      float alpha = brightness * (.3 + aGrain.y*.65) * flicker;
      if (group > 7.5 && group < 8.5) {
        float blink = mod(t,5.3)<.12 ? .15 : 1.0;
        float pupil = length(p / vec2(.033, (.15+.06*uVoice)*.72*blink));
        alpha *= smoothstep(.8,1.15,pupil);
      }
      alpha *= 1.0 - step(1.0-c*.23,fracture)*c*.9;
      vec3 ice = mix(vec3(.34,.66,.89),vec3(.86,.95,1.0),aGrain.z);
      ice = mix(ice,vec3(1.0,.18,.26),c*(.45+.55*step(.24,fracture)));
      if(c>.35 && seed>.88) ice = mix(ice,vec3(.16,1.0,.87),c*.8);
      vColor = ice;
      vAlpha = alpha * (1.0 + uSurge*.2);
      float size = .42 + pow(aGrain.w,3.0)*.9;
      if(aGrain.w>.995 && group<9.5) size = 1.8;
      gl_PointSize = max(1.0,size*uDpr);
      gl_Position = vec4(p.x/1.65,-p.y/1.65,0.0,1.0);
    }
  `;
  const fragment = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.0;
      float grain = (1.0-smoothstep(.35,1.0,d)) * .9;
      if (grain<.01) discard;
      gl_FragColor = vec4(vColor,grain*vAlpha);
    }
  `;
  function create(target) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", {alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:"low-power"});
    if (!gl) return null;
    const compact = matchMedia("(max-width:760px)").matches;
    const capacity = compact ? 22000 : 36000;
    let seed = 12203;
    const random = () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
    const weights = [2400,3600,1800,3600,3600,3600,1600,1200,6200,500,7900];
    const sum = weights.reduce((a,b)=>a+b,0), data = new Float32Array(capacity*8);
    for (let i=0;i<capacity;i++) {
      let n=random()*sum, group=0;
      while(n>weights[group] && group<weights.length-1) n-=weights[group++];
      data[i*8]=group;
      for(let k=1;k<8;k++) data[i*8+k]=random();
    }
    let program, uniforms, buffer, lost=false, side=0, previous=0, slow=0, count=capacity;
    function init() {
      const shaders=[];
      for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) { gl.deleteShader(shader); shaders.forEach(s=>gl.deleteShader(s)); return false; }
        shaders.push(shader);
      }
      program=gl.createProgram();shaders.forEach(s=>gl.attachShader(program,s));gl.linkProgram(program);
      shaders.forEach(s=>gl.deleteShader(s));
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {gl.deleteProgram(program);return false;}
      gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      for(const [name,offset] of [["aData",0],["aGrain",16]]) { const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,4,gl.FLOAT,false,32,offset); }
      uniforms=Object.fromEntries(["Time","Dpr","Voice","Surge","Corrupt","Motion","Pointer"].map(n=>[n,gl.getUniformLocation(program,"u"+n)]));
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
      target.dataset.renderer="particle-webgl";target.dataset.particles=String(count);
      return true;
    }
    if(!init()) return null;
    canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;target.dataset.renderer="canvas-fallback";});
    canvas.addEventListener("webglcontextrestored",()=>{lost=!init();});
    let px=0,py=0,tx=0,ty=0;
    const pointer=e=>{if(e.pointerType!=="touch"){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;}};
    addEventListener("pointermove",pointer,{passive:true});
    const halo=document.createElement("canvas");halo.width=halo.height=256;
    const h=halo.getContext("2d"), gradient=h.createRadialGradient(128,128,0,128,128,128);
    gradient.addColorStop(0,"rgba(120,205,255,.13)");gradient.addColorStop(.3,"rgba(75,155,220,.04)");gradient.addColorStop(1,"rgba(35,85,140,0)");
    h.fillStyle=gradient;h.fillRect(0,0,256,256);
    return {
      draw(cx,{x,y,R,t,voice,surge,corrupt,calm,dpr}) {
        if(lost || document.hidden) return false;
        const now=performance.now(), elapsed=now-previous; previous=now;
        if(elapsed>25 && elapsed<150) slow++;else slow=Math.max(0,slow-1);
        if(slow>70 && count>14000){count=Math.max(14000,Math.round(count*.75));slow=0;target.dataset.particles=String(count);}
        const ratio=Math.min(dpr,compact?1.75:2), extent=R*3.3, next=Math.max(64,Math.round(extent*ratio));
        if(side!==next){side=next;canvas.width=canvas.height=side;gl.viewport(0,0,side,side);}
        px+=(tx-px)*.04;py+=(ty-py)*.04;
        gl.useProgram(program);gl.clear(gl.COLOR_BUFFER_BIT);
        for(const [key,value] of Object.entries({Time:calm?3.4:t,Dpr:ratio,Voice:voice,Surge:surge,Corrupt:corrupt,Motion:calm?0:1})) gl.uniform1f(uniforms[key],value);
        gl.uniform2f(uniforms.Pointer,calm?0:px,calm?0:py);gl.drawArrays(gl.POINTS,0,count);
        cx.save();cx.globalCompositeOperation="lighter";cx.globalAlpha=1-corrupt*.7;
        cx.drawImage(halo,x-R*1.4,y-R*1.4,R*2.8,R*2.8);
        cx.globalAlpha=1;cx.drawImage(canvas,x-extent/2,y-extent/2,extent,extent);cx.restore();
        return true;
      }
    };
  }
  return {create};
})();
