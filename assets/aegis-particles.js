/* A living, unbound cloud. Speech displaces the whole volume, not a fixed emblem. */
"use strict";
window.AegisParticles = (() => {
  const vertex = `
    precision highp float;
    attribute vec4 aSeed;
    attribute vec4 aLight;
    uniform float uTime,uDpr,uEnergy,uPulse,uImpact,uCorrupt,uHack,uRadiance;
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
      float speech=uEnergy*(.25+.36*sin(t*5.0+shell*2.4));
      speech+=uImpact*(.16+.12*sin(shell*5.2-t*5.0));
      p*=1.0+breath+speech;
      // Dust escapes from different parts of the cloud, then flows back in.
      float wave=sin(t*5.1-aSeed.z*5.0+seed*.7)*.5+.5;
      float escape=uPulse*pow(aLight.w,2.5)*wave;
      p+=dir*escape*.85;
      p+=flow(p*2.2,t*1.8)*uEnergy*.13;
      // Infection twists the living folds, then shears them into displaced slices.
      float hurt=smoothstep(.0,.9,uCorrupt);
      p.xy=rot(hurt*(p.y*2.5+sin(t*.85+p.z*4.0)*.8))*p.xy;
      p.x+=hurt*(sin(p.y*7.5+t*1.7)*.32+sign(p.x)*pow(abs(p.y),1.4)*.2);
      p.y+=hurt*sin(p.x*5.4-t*.9)*.26;
      p.y*=1.0+hurt*.35;
      p.x*=1.0-hurt*.16;
      float slice=floor((p.y+1.5)*8.0);
      float tear=sin(slice*11.1+floor(t*8.0));
      p.x+=hurt*hurt*step(.5,abs(tear))*tear*.28;
      p+=dir*pow(uCorrupt,3.0)*pow(seed,7.0)*.85;
      p.xz=rot(uPointer.x*.18)*p.xz;
      p.yz=rot(-uPointer.y*.12)*p.yz;
      float perspective=2.8/(2.8+p.z*.35);
      vec2 screen=p.xy*perspective;
      float density=.58+.42*sin(aSeed.x*16.0+aSeed.y*9.0+t*.4);
      float depth=clamp((.95-p.z)*.65,.15,1.0);
      float opacity=(.18+aLight.y*.48)*density*depth;
      opacity*=mix(1.0,.22,smoothstep(.82,1.0,aSeed.z));
      opacity*=.78+.22*sin(seed*73.0+t*(.9+seed));
      float glint=pow(max(0.0,sin(seed*113.0+t*(1.0+seed*.7)-shell*4.0)),24.0)*smoothstep(.86,.99,aLight.z);
      vec3 cool=mix(vec3(.025,.17,.54),vec3(.22,.64,1.0),depth);
      cool=mix(cool,vec3(.68,.92,1.0),pow(aLight.z,6.0)*.55+glint*.4);
      float threshold=shell*.64+sin(aSeed.x*13.0+aSeed.y*7.0)*.13;
      float infection=smoothstep(threshold,threshold+.24,uCorrupt*1.5+uHack*.23)*uHack;
      cool=mix(cool,mix(vec3(.68,.005,.045),vec3(1.0,.08,.17),depth),uHack*.12+infection*.88);
      if(seed>.982)cool=mix(cool,vec3(.04,.8,.95),hurt*.7);
      float broken=sin(floor(t*14.0)+seed*31.0);
      opacity*=1.0-uCorrupt*step(.5,broken)*.7;
      float core=1.0-smoothstep(.15,.86,shell);
      cool=mix(cool,mix(vec3(.66,.92,1.0),vec3(1.0,.38,.42),infection),core*uRadiance*.32);
      vColor=cool;vAlpha=(opacity*(2.65+uEnergy*1.05+uImpact*.65)+glint*.65)*(1.0+uRadiance*.85);
      float size=.55+pow(aLight.z,5.0)*1.15+glint*(.5+uEnergy*.7);
      gl_PointSize=max(1.0,size*uDpr*perspective);
      gl_Position=vec4(screen.x/2.6,-screen.y/2.6,0.0,1.0);
    }`;
  const fragment=`precision mediump float;varying vec3 vColor;varying float vAlpha;
    void main(){float d=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.15,1.0,d))*vAlpha;if(a<.005)discard;gl_FragColor=vec4(vColor,a);}`;
  function create(target,{lightStrength=1}={}){
    const off=document.createElement("canvas");
    const compact=matchMedia("(max-width:760px)").matches;
    let gl=null;try{gl=off.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:"low-power"});}catch{}
    let seed=125173;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const capacity=compact?38000:64000, data=new Float32Array(capacity*8);
    for(let i=0;i<data.length;i++)data[i]=random();
    let program, uniforms, lost=false, side=0, energy=0,pulse=0,impact=0,lastVoice=0,px=0,py=0,tx=0,ty=0,last=0,count=capacity,slow=0;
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
      uniforms=Object.fromEntries(["Time","Dpr","Energy","Pulse","Impact","Corrupt","Hack","Radiance","Pointer"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);return true;
    }
    if(gl&&!init())gl=null;
    if(gl){off.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;});off.addEventListener("webglcontextrestored",()=>{lost=!init();});}
    addEventListener("pointermove",e=>{if(e.pointerType!=="touch"){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;}},{passive:true});
    const fallback=(cx,x,y,R,t,c,hack,radiance)=>{
      cx.save();cx.globalCompositeOperation="lighter";
      for(let i=0;i<2600;i++){
        const at=i*8,a=data[at]*Math.PI*2,r=Math.sqrt(data[at+2]);
        let xx=Math.cos(a)*r*.66,yy=Math.sin(a)*r*.66;
        xx+=Math.sin(yy*3+t*.47)*.25;yy+=Math.sin(xx*4-t*.39)*.22;
        xx+=c*Math.sin(yy*7.5+t*1.7)*.32;yy+=c*Math.sin(xx*5.4-t*.9)*.26;
        xx+=c*c*Math.sin(Math.floor((yy+1.5)*8)*11.1+Math.floor(t*8))*.23;
        yy*=1+c*.35;
        const expand=1+energy*(.25+.24*Math.sin(t*5+r*2))+pulse*Math.pow(data[at+7],3)*.3+impact*.16;
        const al=Math.min(1,(.2+data[at+5]*.65)*(1-r*.6)*(1+radiance*.8));
        const red=hack?.12+.88*Math.max(0,Math.min(1,(c*1.5+.23-r*.64)*4)):0;
        const light=(1-r)*radiance;
        cx.fillStyle=`rgba(${Math.min(255,Math.round(65+190*red+light*110))},${Math.min(255,Math.round(175-155*red+light*75))},${Math.min(255,Math.round(255-215*red+light*70))},${al})`;
        cx.fillRect(x+xx*R*expand,y+yy*R*expand,.7+data[at+6],.7+data[at+6]);
      }cx.restore();
    };
    return {draw(cx,{x,y,R,t,voice,surge=0,corrupt,hacking=corrupt>0,calm,dpr}){
      const now=performance.now(),elapsed=now-last,dt=Math.min(.05,(elapsed||16)/1000);last=now;
      const e=calm?0:voice;
      impact=calm?0:Math.max(impact*Math.exp(-dt*9),(e-lastVoice)*1.6,surge*.55);lastVoice=e;
      energy+=(e-energy)*(1-Math.exp(-dt*8));pulse+=(e-pulse)*(1-Math.exp(-dt*3.2));
      // Light has its own heartbeat. It swells and fades even when the volume is still.
      const phase=(t%1.85+1.85)%1.85;
      const beat=Math.exp(-Math.pow((phase-.24)/.15,2))+.38*Math.exp(-Math.pow((phase-.57)/.20,2));
      const radiance=lightStrength*(calm ? .16 : Math.min(1.8,.08+beat*(.8+energy*.9)+impact*.42));
      target.dataset.radiance=radiance.toFixed(2);
      px+=(tx-px)*.04;py+=(ty-py)*.04;
      target.dataset.renderer=gl&&!lost?"organic-particles":"organic-canvas";
      if(!gl||lost){fallback(cx,x,y,R,calm?4.2:t,corrupt,hacking,radiance);return true;}
      if(elapsed>29&&elapsed<100)slow++;else slow=Math.max(0,slow-1);
      if(slow>100&&count>22000){count=Math.max(22000,Math.round(count*.8));slow=0;}
      const ratio=Math.min(dpr,compact?1.75:2),extent=R*5.2,n=Math.round(extent*ratio);
      if(side!==n){side=n;off.width=off.height=n;gl.viewport(0,0,n,n);}
      gl.useProgram(program);gl.clear(gl.COLOR_BUFFER_BIT);
      for(const [k,v]of Object.entries({Time:calm?4.2:t,Dpr:ratio,Energy:energy,Pulse:pulse,Impact:impact,Corrupt:corrupt,Hack:hacking?1:0,Radiance:radiance}))gl.uniform1f(uniforms[k],v);
      gl.uniform2f(uniforms.Pointer,calm?0:px,calm?0:py);gl.drawArrays(gl.POINTS,0,count);
      cx.save();cx.globalCompositeOperation="lighter";
      cx.globalAlpha=Math.min(1,radiance*.65);cx.filter="blur(22px) brightness(3)";cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);
      cx.globalAlpha=radiance*.42;cx.filter="blur(4px) brightness(1.8)";cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);
      cx.globalAlpha=.28+energy*.08;cx.filter="blur(9px)";cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);
      cx.filter="none";cx.globalAlpha=1;cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);cx.restore();
      target.dataset.particles=String(count);return true;
    }};
  }
  return {create};
})();
