/* Independent particle currents; light travels through the field from local sources. */
"use strict";
window.AegisParticles = (() => {
  const vertex = `
    precision highp float;
    attribute vec4 aSeed;
    attribute vec4 aLight;
    uniform float uTime,uDpr,uEnergy,uPulse,uImpact,uCorrupt,uHack,uRadiance,uBloom;
    uniform vec4 uWaves[8];
    uniform float uStrength[8];
    uniform vec4 uAccents[8],uAccentStyle[8];
    uniform vec2 uPointer;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vEmission;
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
      vec3 rest=dir*shell*.94;
      rest.y*=.88;
      // Every grain follows a different phase and speed through overlapping currents.
      // There is deliberately no whole-cloud scaling or rotation.
      float speed=.18+aLight.w*.28;
      float phase=seed*6.2831853;
      vec3 p=rest+flow(rest*1.5+vec3(phase*.17),t*(.65+seed*.5))*.20;
      vec3 current=flow(rest*2.8+vec3(2.1,4.7,.6),t*(.8+aLight.w*.65)+phase);
      p+=current*(.055+.07*aLight.y);
      p+=vec3(sin(phase+t*speed*2.3),cos(phase*1.7-t*speed*1.4),sin(phase*.8+t*speed))*(.035+.08*aLight.w);
      // A loose population drifts away in filaments and later joins another flow.
      float filament=smoothstep(.70,1.0,aLight.w);
      p+=vec3(sin(rest.y*3.0+t*.31+phase*.3),sin(rest.x*2.5-t*.23+phase*.4),cos(rest.y*3.3+t*.27))*filament*.17;
      vec3 focusA=vec3(.53*sin(t*.43),.36*cos(t*.37),.18*sin(t*.31));
      vec3 focusB=vec3(-.45*cos(t*.31+1.7),.42*sin(t*.47+.4),-.12);
      float illumination=.55*exp(-dot(p-focusA,p-focusA)/.035)+.38*exp(-dot(p-focusB,p-focusB)/.045);
      for(int i=0;i<8;i++){
        vec3 delta=p-uWaves[i].xyz;
        float dist=length(delta*vec3(1.0,1.13,.86));
        float warped=dist+.045*sin(p.x*6.0+p.y*4.0+p.z*3.0);
        float front=exp(-pow((warped-uWaves[i].w)/.105,2.0))*uStrength[i];
        // The wave lights and gently entrains only the particles it reaches.
        illumination+=front;
        p+=delta/max(dist,.08)*front*.026;
      }
      // Typed glyphs add brief local actions on top of the unchanged drifting field.
      vec3 action=vec3(0.0);
      float accentLight=0.0;
      for(int i=0;i<8;i++){
        float age=uAccents[i].w,power=uAccentStyle[i].z;
        vec3 delta=p-uAccents[i].xyz;
        float d=length(delta),local=exp(-d*d/.34);
        float attack=(1.0-exp(-age*75.0))*exp(-age*7.5);
        float rebound=exp(-pow((age-.23)/.10,2.0))*.20;
        float kick=(attack-rebound)*power;
        vec3 axis=vec3(uAccentStyle[i].xy,.12);
        vec3 radial=delta/max(d,.12);
        float mode=uAccentStyle[i].w;
        vec3 move=radial*.62+axis*.20;
        if(mode>.5&&mode<1.5)move=axis*.90+vec3(-delta.y,delta.x,0.0)*.30;
        if(mode>1.5&&mode<2.5)move=vec3(-delta.y,delta.x,delta.z*.3)*1.6+axis*.22;
        if(mode>2.5)move=-radial*.65+axis*.16;
        action+=move*kick*local;
        float front=exp(-pow((d-age*2.3-.06)/.095,2.0))*exp(-age*5.0);
        accentLight+=(front*.95+local*attack*.85)*power;
      }
      p+=action/(1.0+length(action)*.8);
      float light=min(2.2,min(1.7,illumination)+accentLight)*uRadiance;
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
      float density=.67+.33*sin(aSeed.x*16.0+aSeed.y*9.0);
      float depth=clamp((1.15-p.z)*.58,.18,1.0);
      float opacity=(.18+aLight.y*.41)*density*depth;
      opacity*=mix(1.0,.20,smoothstep(.72,1.0,aSeed.z));
      float threshold=shell*.64+sin(aSeed.x*13.0+aSeed.y*7.0)*.13;
      float infection=smoothstep(threshold,threshold+.24,uCorrupt*1.5+uHack*.23)*uHack;
      vec3 cool=mix(vec3(.018,.12,.34),vec3(.12,.41,.72),depth);
      vec3 hot=mix(vec3(.16,.65,1.0),vec3(.74,.96,1.0),min(1.0,light));
      cool=mix(cool,hot,min(.94,light*.82));
      cool=mix(cool,mix(vec3(.44,.008,.035),vec3(1.0,.19,.26),min(1.0,light)),infection);
      opacity*=1.0-uCorrupt*step(.5,sin(floor(t*14.0)+seed*31.0))*.7;
      vColor=cool;
      vAlpha=opacity*(1.6+light*2.8);
      vEmission=opacity*light*2.2;
      float size=.55+pow(aLight.z,5.0)*.85+light*.18;
      gl_PointSize=max(1.0,size*uDpr*perspective);
      gl_Position=vec4(screen.x/2.6,-screen.y/2.6,0.0,1.0);
    }`;
  const fragment=`precision mediump float;uniform float uBloom;varying vec3 vColor;varying float vAlpha;varying float vEmission;
    void main(){float d=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.15,1.0,d))*mix(vAlpha,vEmission,uBloom);if(a<.005)discard;gl_FragColor=vec4(vColor,a);}`;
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
      uniforms=Object.fromEntries(["Time","Dpr","Energy","Pulse","Impact","Corrupt","Hack","Radiance","Bloom","Pointer"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
      uniforms.Waves=gl.getUniformLocation(program,"uWaves[0]");uniforms.Strength=gl.getUniformLocation(program,"uStrength[0]");
      uniforms.Accents=gl.getUniformLocation(program,"uAccents[0]");uniforms.AccentStyle=gl.getUniformLocation(program,"uAccentStyle[0]");
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);return true;
    }
    if(gl&&!init())gl=null;
    if(gl){off.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;});off.addEventListener("webglcontextrestored",()=>{lost=!init();});}
    addEventListener("pointermove",e=>{if(e.pointerType!=="touch"){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;}},{passive:true});
    const waves=[],waveData=new Float32Array(32),strengthData=new Float32Array(8);
    const accents=[],accentData=new Float32Array(32),accentStyle=new Float32Array(32);
    let nextWave=-1,lastWave=-1,lastSurge=0,glyphEvents=0;
    function accent({kind="glyph",word=0,index=0,strength=1,at=performance.now()/1000}={}){
      const angle=word*2.399963+Math.floor(index/3)*.17;
      const mode=kind==="end"?3:kind==="start"||kind==="cut"?0:word%3;
      const power=({glyph:.46,word:1.02,start:1.7,end:1.12,cut:2.05}[kind]||.46)*strength;
      const x=Math.cos(angle)*.36,y=Math.sin(angle)*.30,z=Math.sin(angle*1.3)*.13;
      if(accents.length===8)accents.shift();
      accents.push({x,y,z,born:at,power,mode,dx:Math.cos(angle+.6),dy:Math.sin(angle+.6)});
      // Word accents send a fast, bright front through nearby grains as they move.
      if(kind!=="glyph"){
        if(waves.length===8)waves.shift();
        waves.push({x,y,z,born:at-.025,power:power*.8,speed:1.65});
      }
      target.dataset.glyphEvents=String(++glyphEvents);
      target.dataset.lastAccent=kind;
    }
    function accentAt(x,y,z){
      let dx=0,dy=0,light=0;
      for(let j=0;j<8;j++){
        const i=j*4,age=accentData[i+3],power=accentStyle[i+2],xx=x-accentData[i],yy=y-accentData[i+1],zz=z-accentData[i+2],d=Math.hypot(xx,yy,zz),local=Math.exp(-d*d/.34);
        const attack=(1-Math.exp(-age*75))*Math.exp(-age*7.5),kick=(attack-.20*Math.exp(-Math.pow((age-.23)/.10,2)))*power*local;
        const ax=accentStyle[i],ay=accentStyle[i+1],mode=accentStyle[i+3],rx=xx/Math.max(d,.12),ry=yy/Math.max(d,.12);
        let mx=rx*.62+ax*.20,my=ry*.62+ay*.20;
        if(mode===1){mx=ax*.90-yy*.30;my=ay*.90+xx*.30;}
        if(mode===2){mx=-yy*1.6+ax*.22;my=xx*1.6+ay*.22;}
        if(mode===3){mx=-rx*.65+ax*.16;my=-ry*.65+ay*.16;}
        dx+=mx*kick;dy+=my*kick;
        light+=(Math.exp(-Math.pow((d-age*2.3-.06)/.095,2))*Math.exp(-age*5)*.95+local*attack*.85)*power;
      }
      const clamp=1+Math.hypot(dx,dy)*.8;return {dx:dx/clamp,dy:dy/clamp,light};
    }
    function emit(t,power=1){
      if(waves.length===8)waves.shift();
      waves.push({x:(random()-.5)*1.2,y:(random()-.5)*1.0,z:(random()-.5)*.8,born:t,power,speed:.40+random()*.23});
      lastWave=t;
    }
    function waveLight(x,y,z){
      let light=0;
      for(let j=0;j<8;j++){
        const i=j*4,d=Math.hypot(x-waveData[i],(y-waveData[i+1])*1.13,(z-waveData[i+2])*.86);
        light+=Math.exp(-Math.pow((d-waveData[i+3])/.105,2))*strengthData[j];
      }
      return Math.min(1.7,light)*lightStrength;
    }
    const fallback=(cx,x,y,R,t,c,hack)=>{
      cx.save();cx.globalCompositeOperation="lighter";
      for(let i=0;i<3400;i++){
        const at=i*8,a=data[at]*Math.PI*2,r=Math.sqrt(data[at+2]),phase=data[at+4]*Math.PI*2;
        let xx=Math.cos(a)*r*.9,yy=Math.sin(a)*r*.78;
        xx+=Math.sin(yy*3+t*(.25+data[at+7]*.3)+phase)*.16;
        yy+=Math.sin(xx*4-t*(.22+data[at+5]*.25)+phase*1.7)*.14;
        const action=accentAt(xx,yy,(data[at+1]-.5)*.6);
        const light=waveLight(xx,yy,(data[at+1]-.5)*.6)+action.light*lightStrength;
        xx+=action.dx;yy+=action.dy;
        xx+=c*Math.sin(yy*7.5+t*1.7)*.32;yy+=c*Math.sin(xx*5.4-t*.9)*.26;
        xx+=c*c*Math.sin(Math.floor((yy+1.5)*8)*11.1+Math.floor(t*8))*.23;
        yy*=1+c*.35;
        const al=Math.min(1,(.15+data[at+5]*.5)*(1-r*.6)*(1+light*2));
        const red=hack?.12+.88*Math.max(0,Math.min(1,(c*1.5+.23-r*.64)*4)):0;
        cx.fillStyle=`rgba(${Math.min(255,Math.round(30+210*red+light*100))},${Math.min(255,Math.round(110-90*red+light*100))},${Math.min(255,Math.round(190-160*red+light*65))},${al})`;
        cx.fillRect(x+xx*R,y+yy*R,.6+data[at+6],.6+data[at+6]);
      }cx.restore();
    };
    return {accent,resetAccents(){accents.length=0;accentData.fill(0);accentStyle.fill(0);},draw(cx,{x,y,R,t,voice,surge=0,corrupt,hacking=corrupt>0,calm,dpr}){
      const now=performance.now(),elapsed=now-last,dt=Math.min(.05,(elapsed||16)/1000);last=now;
      const e=calm?0:voice;
      impact=calm?0:Math.max(impact*Math.exp(-dt*9),(e-lastVoice)*1.6,surge*.55);lastVoice=e;
      energy+=(e-energy)*(1-Math.exp(-dt*8));pulse+=(e-pulse)*(1-Math.exp(-dt*3.2));
      // Irregular local wave sources replace a synchronized whole-screen heartbeat.
      const waveTime=calm?4.2:t;
      if(nextWave<0){emit(waveTime-.45,.95);emit(waveTime-1.4,.7);nextWave=waveTime+.6;}
      if(!calm){
        if(surge>.4&&lastSurge<=.4)emit(t,1.2);
        if(t>=nextWave){emit(t,.95+energy*.8);nextWave=t+.55+random()*.65-energy*.25;}
        else if(impact>.4&&t-lastWave>.28)emit(t,.8+impact*.35);
      }
      lastSurge=surge;
      waveData.fill(0);strengthData.fill(0);
      waves.forEach((w,i)=>{const age=Math.max(0,waveTime-w.born);waveData.set([w.x,w.y,w.z,age*w.speed],i*4);strengthData[i]=w.power*Math.exp(-age*.48)*Math.min(1,age*5);});
      accentData.fill(0);accentStyle.fill(0);
      if(!calm)accents.forEach((a,i)=>{
        const age=Math.max(0,t-a.born);
        if(age<.75){accentData.set([a.x,a.y,a.z,age],i*4);accentStyle.set([a.dx,a.dy,a.power,a.mode],i*4);}
      });
      const radiance=lightStrength;
      target.dataset.lightMotion="local-traveling-waves";
      px+=(tx-px)*.04;py+=(ty-py)*.04;
      target.dataset.renderer=gl&&!lost?"organic-particles":"organic-canvas";
      if(!gl||lost){fallback(cx,x,y,R,calm?4.2:t,corrupt,hacking);return true;}
      if(elapsed>29&&elapsed<100)slow++;else slow=Math.max(0,slow-1);
      if(slow>100&&count>22000){count=Math.max(22000,Math.round(count*.8));slow=0;}
      const ratio=Math.min(dpr,compact?1.75:2),extent=R*5.2,n=Math.round(extent*ratio);
      if(side!==n){side=n;off.width=off.height=n;gl.viewport(0,0,n,n);}
      gl.useProgram(program);gl.clear(gl.COLOR_BUFFER_BIT);
      for(const [k,v]of Object.entries({Time:calm?4.2:t,Dpr:ratio,Energy:energy,Pulse:pulse,Impact:impact,Corrupt:corrupt,Hack:hacking?1:0,Radiance:radiance}))gl.uniform1f(uniforms[k],v);
      gl.uniform2f(uniforms.Pointer,calm?0:px,calm?0:py);
      gl.uniform4fv(uniforms.Waves,waveData);gl.uniform1fv(uniforms.Strength,strengthData);
      gl.uniform4fv(uniforms.Accents,accentData);gl.uniform4fv(uniforms.AccentStyle,accentStyle);
      cx.save();cx.globalCompositeOperation="lighter";
      // Only luminous wavefront grains are blurred. The rest of the field stays crisp.
      gl.uniform1f(uniforms.Bloom,1);gl.drawArrays(gl.POINTS,0,count);
      cx.globalAlpha=.7;cx.filter="blur(7px)";cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);
      cx.globalAlpha=.45;cx.filter="blur(2px)";cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);
      gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(uniforms.Bloom,0);gl.drawArrays(gl.POINTS,0,count);
      cx.filter="none";cx.globalAlpha=1;cx.drawImage(off,x-extent/2,y-extent/2,extent,extent);cx.restore();
      target.dataset.particles=String(count);return true;
    }};
  }
  return {create};
})();
