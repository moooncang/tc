/* A living, unbound cloud. Speech displaces the whole volume, not a fixed emblem. */
"use strict";
window.AegisParticles = (() => {
  const vertex = `
    precision highp float;
    attribute vec4 aSeed;
    attribute vec4 aLight;
    uniform float uTime,uDpr,uEnergy,uPulse,uCorrupt;
    uniform vec2 uPointer;
    varying vec3 vColor;
    varying float vAlpha;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 flow(vec3 p,float t){
      return vec3(sin(p.y*2.3+p.z*.8+t*.47)+.5*cos(p.z*4.1-t*.31),
        sin(p.z*2.1-p.x*.7-t*.39)+.5*cos(p.x*3.7+t*.28),
        sin(p.x*2.5+p.y*.9+t*.32)+.5*cos(p.y*4.3-t*.25));
    }
    void main(){
      float t=uTime, seed=aLight.x;
      float a=aSeed.x*6.2831853, z=aSeed.y*2.0-1.0;
      vec3 dir=vec3(sqrt(1.0-z*z)*cos(a),z,sqrt(1.0-z*z)*sin(a));
      float shell=pow(aSeed.z,.58);
      vec3 p=dir*shell*.74;
      // Two nested flows form folded, drifting veils with no geometric tracks.
      p+=flow(p*1.65,t)*(.16+.10*shell);
      p+=flow(p*3.0+vec3(2.1,4.7,.6),t*.72)*(.045+.035*shell);
      p.xz=rot(t*.105)*p.xz;
      p.xy=rot(.22*sin(t*.19))*p.xy;
      float breath=.045*sin(t*.85)+.03*sin(t*.47+1.4);
      float speech=uEnergy*(.22+.32*sin(t*5.0+shell*2.4));
      p*=1.0+breath+speech;
      // Dust escapes from different parts of the cloud, then flows back in.
      float wave=sin(t*5.1-aSeed.z*5.0+seed*.7)*.5+.5;
      float escape=uPulse*pow(aLight.w,2.5)*wave;
      p+=dir*escape*.68;
      p+=flow(p*2.2,t*1.8)*uEnergy*.13;
      p+=uCorrupt*uCorrupt*(dir*(.45+seed)+flow(p*4.0,t*3.0)*.26);
      p.xz=rot(uPointer.x*.18)*p.xz;
      p.yz=rot(-uPointer.y*.12)*p.yz;
      float perspective=2.8/(2.8+p.z*.35);
      vec2 screen=p.xy*perspective;
      float density=.58+.42*sin(aSeed.x*16.0+aSeed.y*9.0+t*.4);
      float depth=clamp((.95-p.z)*.65,.15,1.0);
      float opacity=(.18+aLight.y*.48)*density*depth;
      opacity*=mix(1.0,.22,smoothstep(.82,1.0,aSeed.z));
      opacity*=.78+.22*sin(seed*73.0+t*(.9+seed));
      vec3 cool=mix(vec3(.19,.42,.63),vec3(.78,.91,1.0),depth);
      cool=mix(cool,vec3(.94,.98,1.0),pow(aLight.z,5.0)*.55);
      cool=mix(cool,vec3(1.0,.12,.22),uCorrupt*(.4+.6*seed));
      if(seed>.92)cool=mix(cool,vec3(.14,.85,.83),uCorrupt);
      float broken=sin(floor(t*14.0)+seed*31.0);
      opacity*=1.0-uCorrupt*step(.5,broken)*.7;
      vColor=cool;vAlpha=opacity*(2.1+uEnergy*.7);
      float size=.52+pow(aLight.z,5.0)*1.15;
      gl_PointSize=max(1.0,size*uDpr*perspective);
      gl_Position=vec4(screen.x/1.9,-screen.y/1.9,0.0,1.0);
    }`;
  const fragment=`precision mediump float;varying vec3 vColor;varying float vAlpha;
    void main(){float d=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.15,1.0,d))*vAlpha;if(a<.005)discard;gl_FragColor=vec4(vColor,a);}`;
  function create(target){
    const off=document.createElement("canvas");
    const compact=matchMedia("(max-width:760px)").matches;
    let gl=null;try{gl=off.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:"low-power"});}catch{}
    let seed=125173;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const capacity=compact?38000:64000, data=new Float32Array(capacity*8);
    for(let i=0;i<data.length;i++)data[i]=random();
    let program, uniforms, lost=false, side=0, energy=0,pulse=0,px=0,py=0,tx=0,ty=0,last=0,count=capacity,slow=0;
    function init(){
      const shaders=[];
      for(const [kind,source]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);shaders.forEach(x=>gl.deleteShader(x));return false;}shaders.push(s);
      }
      program=gl.createProgram();shaders.forEach(s=>gl.attachShader(program,s));gl.linkProgram(program);shaders.forEach(s=>gl.deleteShader(s));
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
      gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      for(const [name,offset]of [["aSeed",0],["aLight",16]]){const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,4,gl.FLOAT,false,32,offset);}
      uniforms=Object.fromEntries(["Time","Dpr","Energy","Pulse","Corrupt","Pointer"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);return true;
    }
    if(gl&&!init())gl=null;
    if(gl){off.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;});off.addEventListener("webglcontextrestored",()=>{lost=!init();});}
    addEventListener("pointermove",e=>{if(e.pointerType!=="touch"){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;}},{passive:true});
    const fallback=(cx,x,y,R,t,c)=>{
      cx.save();cx.globalCompositeOperation="lighter";
      for(let i=0;i<2600;i++){
        const at=i*8,a=data[at]*Math.PI*2,r=Math.sqrt(data[at+2]);
        let xx=Math.cos(a)*r*.66,yy=Math.sin(a)*r*.66;
        xx+=Math.sin(yy*3+t*.47)*.25;yy+=Math.sin(xx*4-t*.39)*.22;
        const expand=1+energy*(.2+.16*Math.sin(t*8.2+r*2))+pulse*Math.pow(data[at+7],3)*.3;
        const al=(.12+data[at+5]*.55)*(1-r*.6);
        cx.fillStyle=c>.3?`rgba(255,65,90,${al})`:`rgba(165,215,245,${al})`;
        cx.fillRect(x+xx*R*expand,y+yy*R*expand,.7+data[at+6],.7+data[at+6]);
      }cx.restore();
    };
    return {draw(cx,{x,y,R,t,voice,surge,corrupt,calm,dpr}){
      const now=performance.now(),elapsed=now-last,dt=Math.min(.05,(elapsed||16)/1000);last=now;
      const e=calm?0:voice;
      energy+=(e-energy)*(1-Math.exp(-dt*8));pulse+=(e-pulse)*(1-Math.exp(-dt*3.2));
      px+=(tx-px)*.04;py+=(ty-py)*.04;
      target.dataset.renderer=gl&&!lost?"organic-particles":"organic-canvas";
      if(!gl||lost){fallback(cx,x,y,R,calm?4.2:t,corrupt);return true;}
      if(elapsed>29&&elapsed<100)slow++;else slow=Math.max(0,slow-1);
      if(slow>100&&count>22000){count=Math.max(22000,Math.round(count*.8));slow=0;}
      const ratio=Math.min(dpr,compact?1.75:2),extent=R*3.8,n=Math.round(extent*ratio);
      if(side!==n){side=n;off.width=off.height=n;gl.viewport(0,0,n,n);}
      gl.useProgram(program);gl.clear(gl.COLOR_BUFFER_BIT);
      for(const [k,v]of Object.entries({Time:calm?4.2:t,Dpr:ratio,Energy:energy,Pulse:pulse,Corrupt:corrupt}))gl.uniform1f(uniforms[k],v);
      gl.uniform2f(uniforms.Pointer,calm?0:px,calm?0:py);gl.drawArrays(gl.POINTS,0,count);
      cx.save();cx.globalCompositeOperation="lighter";
      cx.globalAlpha=.18;cx.filter="blur(11px)";cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);
      cx.filter="none";cx.globalAlpha=1;cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);cx.restore();
      target.dataset.particles=String(count);return true;
    }};
  }
  return {create};
})();
