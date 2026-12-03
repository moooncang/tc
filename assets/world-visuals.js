/* Granular city volumes: the timeline and the map share one material and geography. */
"use strict";
(() => {
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const compact = matchMedia("(max-width:760px)").matches;
  const zones = ["citadel", "factory", "carnival", "mile", "zero", "under", "east"];
  let seed = 261103;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const vertices=[],surfaces=[],contours=[];
  const density=14000;
  function solidVertex(list,p,region,shade,kind,seed){list.push(...p,region,shade,seed,kind,1);}
  function point(x,y,z,region,shade,kind=0){vertices.push(x,y,z,region,shade,random(),kind,1);}
  function edge(a,b,region,shade=.7,kind=0,seed=.5){solidVertex(contours,a,region,shade,kind,seed);solidVertex(contours,b,region,shade,kind,seed);}
  function triangle(a,b,c,region,shade,kind=0,seed=.5){
    for(const p of [a,b,c])solidVertex(surfaces,p,region,shade,kind,seed);
    const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
    const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
    for(let i=0;i<Math.ceil(area*density);i++){
      const r=Math.sqrt(random()),t=random(),p=a.map((n,j)=>n*(1-r)+b[j]*r*(1-t)+c[j]*r*t);
      point(...p,region,shade*(.65+random()*.35),kind);
    }
  }
  function panel(corners,region,shade,kind=0,seed=.5){triangle(corners[0],corners[1],corners[2],region,shade,kind,seed);triangle(corners[0],corners[2],corners[3],region,shade,kind,seed);}
  function block(x,z,w,d,height,region,kind=0,base=0,weight=1){
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y=base+height;
    const a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],e=[x0,y,z1],f=[x0,base,z1],g=[x1,base,z1],h=[x1,base,z0],j=[x0,base,z0];
    const seed=.5+.5*Math.sin(x*98.8+z*78.2+height*31);
    panel([a,b,c,e],region,.9*weight,kind,seed);panel([e,c,g,f],region,.48*weight,kind,seed);
    panel([a,e,f,j],region,.65*weight,kind,seed);panel([b,h,g,c],region,.3*weight,kind,seed);panel([a,j,h,b],region,.3*weight,kind,seed);
    for(const [p,q]of [[a,b],[b,c],[c,e],[e,a],[e,f],[c,g],[b,h],[a,j]])edge(p,q,region,.75*weight,kind,seed);
    // Facade joints and narrow lit windows give each volume an architectural scale.
    if(height>.065&&w>.065&&kind===0){
      for(let yy=base+.028;yy<y-.012;yy+=.033){
        edge([x0,yy,z1+.001],[x1,yy,z1+.001],region,.38*weight,kind,seed);
        for(let xx=x0+.014;xx<x1-.01;xx+=.028)if(random()>.24)
          panel([[xx,yy,z1+.002],[xx+.012,yy,z1+.002],[xx+.012,yy+.010,z1+.002],[xx,yy+.010,z1+.002]],region,.95*weight,kind,.98);
      }
      for(let zz=z0+.022;zz<z1;zz+=.035)edge([x0-.001,base,zz],[x0-.001,y,zz],region,.32*weight,kind,seed);
    }
  }
  function cylinder(x,z,r,h,region,kind=0,base=0,segments=20){
    const top=[x,base+h,z];
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
      const p=[x+Math.cos(a)*r,base+h,z+Math.sin(a)*r],q=[x+Math.cos(b)*r,base+h,z+Math.sin(b)*r];
      triangle(top,p,q,region,.83,kind,.3);panel([p,[p[0],base,p[2]],[q[0],base,q[2]],q],region,.4+.22*Math.cos(a),kind,.3);
      edge(p,q,region,.85,kind,.3);if(i%5===0)edge(p,[p[0],base,p[2]],region,.5,kind,.3);
    }
  }
  function roof(x,z,w,d,y,height,region){
    const a=[x-w*.62,y,z-d*.62],b=[x+w*.62,y,z-d*.62],c=[x+w*.62,y,z+d*.62],e=[x-w*.62,y,z+d*.62];
    const r=[x,y+height,z-d*.5],t=[x,y+height,z+d*.5];
    panel([a,r,t,e],region,.85);panel([r,b,c,t],region,.55);
    triangle(a,b,r,region,.4);triangle(e,t,c,region,.4);
    for(const [p,q]of [[a,e],[b,c],[a,r],[r,b],[e,t],[t,c],[r,t]])edge(p,q,region,.9);
  }
  function spire(x,z,r,h,region,kind=0,base=0,tipRatio=.65,segments=8){
    const corners=(y,rr)=>Array.from({length:segments},(_,i)=>[x+Math.cos(i*Math.PI*2/segments+Math.PI/8)*rr,y,z+Math.sin(i*Math.PI*2/segments+Math.PI/8)*rr]);
    const lower=corners(base,r),upper=corners(base+h,r*tipRatio);
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments,shade=.25+.52*(.5+.5*Math.cos(i*Math.PI*2/segments-.7));
      panel([lower[i],lower[j],upper[j],upper[i]],region,shade,kind,.18+i*.1);
      triangle([x,base+h,z],upper[i],upper[j],region,.72,kind,.5);
      edge(lower[i],upper[i],region,.95,kind,.18+i*.1);edge(upper[i],upper[j],region,.9,kind,.5);
      for(let y=base+.035;y<base+h-.015;y+=.043){
        const t=(y-base)/h,rr=r*(1-t*(1-tipRatio));const row=corners(y,rr);
        edge(row[i],row[j],region,.48,kind,.5);
      }
    }
  }
  function pipe(a,b,r,region){
    const v=b.map((x,i)=>x-a[i]),len=Math.hypot(...v),n=v.map(x=>x/len);
    const u=Math.abs(n[1])<.9?[n[2],0,-n[0]]:[1,0,0],ul=Math.hypot(...u);u.forEach((x,i)=>u[i]=x/ul);
    const w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
    const ring=(p,t)=>p.map((x,i)=>x+r*(Math.cos(t)*u[i]+Math.sin(t)*w[i]));
    for(let i=0;i<8;i++){const t=i*Math.PI/4,tt=(i+1)*Math.PI/4;panel([ring(a,t),ring(b,t),ring(b,tt),ring(a,tt)],region,.45);if(i%2===0)edge(ring(a,t),ring(b,t),region,.75);}
  }
  // Low street plates and dense perimeter fabric make the landmarks part of a city.
  for(let q=0;q<4;q++){
    const sx=q%2?1:-1,sz=q>1?1:-1;
    panel([[sx*.14,-.035,sz*.14],[sx*1.02,-.035,sz*.14],[sx*1.02,-.035,sz*.98],[sx*.14,-.035,sz*.98]],q,.08);
    for(let lane=0;lane<4;lane++){
      const v=.18+lane*.25;
      edge([sx*v,-.022,sz*.16],[sx*v,-.022,sz*.96],q,.20);
      edge([sx*.16,-.022,sz*v],[sx*1.0,-.022,sz*v],q,.20);
    }
    for(let i=0;i<13;i++){
      const x=sx*(.19+(i%7)*.125),z=sz*(i<7?.91:.18);
      if(Math.abs(x)<.3)continue;
      block(x,z,.065+random()*.025,.055+random()*.025,.04+random()*.095,q,0,0,.66);
    }
  }
  // Sparse, low perimeter blocks frame the landmarks instead of burying them.
  for(let q=0;q<4;q++){
    const sx=q%2?1:-1,sz=q>1?1:-1;
    for(let i=0;i<9;i++){
      const x=sx*(.22+(i%3)*.27),z=sz*(.22+Math.floor(i/3)*.28);
      if(i===4||i===5||i===7||q===2&&i===3||q===3&&i===8)continue;
      block(x,z,.10+random()*.035,.075+random()*.04,.035+random()*.025,q,0,0,.65);
    }
  }
  // CITADEL — broad fortress, bastions, a central keep and a ceremonial avenue.
  block(-.49,-.49,.48,.32,.055,0);
  block(-.49,-.50,.29,.19,.28,0,0,.055);
  spire(-.49,-.50,.12,.10,0,0,.335,.58,4);
  for(const x of [-.70,-.28])for(const z of [-.61,-.36])block(x,z,.085,.085,.20,0,0,.055);
  block(-.49,-.25,.08,.07,.07,0);block(-.49,-.25,.026,.028,.10,0,0,.07);
  block(-.49,-.25,.055,.025,.025,0,0,.15);block(-.49,-.25,.035,.035,.04,0,0,.175);
  edge([-.49,.435,-.5],[-.49,.54,-.5],0,1);
  panel([[-.49,.49,-.5],[-.38,.47,-.5],[-.38,.41,-.5],[-.49,.43,-.5]],0,.8);
  for(let i=0;i<5;i++)block(-.49,-.20-i*.018,.18-i*.012,.024,.009+i*.006,0);
  for(const x of [-.64,-.34]){block(x,-.5,.045,.25,.26,0);for(let j=0;j<3;j++)block(x,-.39-j*.09,.058,.028,.025,0,0,.26);}
  // FACTORY — long sheds, cylindrical tanks, tall chimneys and projected vapor.
  block(.51,-.66,.48,.15,.095,1);
  for(const x of [.32,.48,.64])roof(x,-.66,.14,.14,.095,.04,1);
  for(const [x,h]of [[.31,.32],[.48,.43],[.67,.28]]){
    cylinder(x,-.68,.026,h,1,0,.10,12);
    for(let i=0;i<420;i++){const rise=random()*.20;point(x+Math.sin(rise*8)*.04+(random()-.5)*rise*.38,h+.10+rise,-.68+(random()-.5)*rise*.3,1,.25,3);}
  }
  for(const x of [.31,.49,.68])cylinder(x,-.35,.074,.12,1);
  block(.52,-.20,.42,.055,.025,1);
  for(const x of [.31,.49,.68]){pipe([x,.075,-.35],[x,.075,-.56],.012,1);pipe([x,.075,-.56],[x,.17,-.56],.012,1);}
  pipe([.25,.17,-.56],[.73,.17,-.56],.011,1);
  for(const x of [.26,.73]){block(x,-.50,.016,.016,.23,1);edge([x,.23,-.75],[x,.23,-.25],1,.7);}
  block(.86,-.48,.11,.24,.20,1);block(.86,-.48,.08,.21,.035,1,0,.20);
  // CARNIVAL — a big top and a Ferris wheel are readable before individual buildings.
  cylinder(-.39,.58,.19,.045,2);
  const tip=[-.39,.265,.58];
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10,p=[-.39+Math.cos(a)*.205,.045,.58+Math.sin(a)*.205],q=[-.39+Math.cos(b)*.205,.045,.58+Math.sin(b)*.205];
    triangle(p,q,tip,2,i%2?.42:.94);edge(p,q,2,.75);if(i%4===0)edge(p,tip,2,.8);
  }
  edge(tip,[-.39,.34,.58],2,1);
  const wheel=[-.70,.24,.32],radius=.195;
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
    const at=(t,r)=>[wheel[0]+Math.cos(t)*r,wheel[1]+Math.sin(t)*r,wheel[2]];
    panel([at(a,radius),at(b,radius),at(b,radius-.014),at(a,radius-.014)],2,.9);
    if(i%5===0){const p=at(a,radius);edge(wheel,p,2,.8);block(p[0],p[2],.042,.045,.034,2,0,p[1]-.035);}
  }
  panel([[-.80,0,.32],[-.70,.24,.32],[-.682,.24,.32],[-.775,0,.32]],2,.6);
  panel([[-.70,.24,.32],[-.59,0,.32],[-.615,0,.32],[-.718,.24,.32]],2,.6);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    const p=[-.55+Math.cos(a)*.31,.08+Math.sin(a*2)*.035,.57+Math.sin(a)*.24],q=[-.55+Math.cos(b)*.31,.08+Math.sin(b*2)*.035,.57+Math.sin(b)*.24];
    pipe(p,q,.007,2);edge([p[0],0,p[2]],p,2,.45);
  }
  for(let i=0;i<5;i++){block(-.82+i*.10,.84,.07,.055,.045,2);roof(-.82+i*.10,.84,.07,.055,.045,.026,2);}
  // GOLDEN MILE — a casino podium and terraced hotel towers, with lit floor bands.
  block(.45,.57,.44,.22,.07,3);
  for(const [x,z,w,h]of [[.27,.38,.12,.29],[.47,.38,.14,.47],[.68,.46,.105,.33]]){
    spire(x,z,w*.68,h,3,0,.04,.76,8);spire(x,z,w*.50,.07,3,0,h+.04,.48,8);edge([x,h+.11,z],[x,h+.18,z],3,.85);
    for(let y=.12;y<h;y+=.075){edge([x-w/2,y,z+.06],[x+w/2,y,z+.06],3,.7);edge([x-w/2,y,z-.06],[x-w/2,y,z+.06],3,.6);}
  }
  for(const [x,z,h]of [[.82,.64,.18],[.28,.78,.12],[.51,.82,.19],[.77,.77,.11]]){block(x,z,.095,.085,h,3);block(x,z,.075,.065,.023,3,0,h);}
  for(let i=0;i<5;i++)edge([.23+i*.09,.076,.69],[.23+i*.09,.076,.45],3,.65);
  // LITTLE EAST — a separate low roofscape and a two-tier gate by the old docks.
  for(const [x,z]of [[.69,.84],[.88,.84],[.69,1.0],[.88,1.0]]){block(x,z,.14,.10,.055,6);roof(x,z,.14,.10,.055,.055,6);}
  block(.78,.92,.025,.035,.16,6);block(.94,.92,.025,.035,.16,6);
  roof(.86,.92,.22,.09,.16,.055,6);roof(.86,.92,.14,.07,.225,.045,6);
  // AEGIS: a faceted central core, three structural blades and a split crown.
  // The later timeline retains a tall, torn ruin instead of flattening it to a dot.
  spire(0,0,.22,.055,4,1,0,.92,8);
  spire(0,0,.17,.055,4,1,.055,.82,8);
  spire(0,0,.105,.80,4,1,.11,.60,8);
  spire(0,0,.064,.22,4,1,.91,.20,8);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.3,dx=Math.cos(a),dz=Math.sin(a),h=[.94,1.08,.80][i];
    const side=[-dz*.023,0,dx*.023];
    const inner=[dx*.06,.12,dz*.06],outer=[dx*.17,.12,dz*.17],tip=[dx*.035,h,dz*.035];
    panel([inner,outer,tip,[tip[0]+side[0],tip[1]-.045,tip[2]+side[2]]],4,.78,1,.2+i*.23);
    edge(outer,tip,4,1,1,.2+i*.23);
  }
  edge([0,.12,0],[0,1.18,0],4,1,1,.1);
  for(const y of [.23,.44,.65,.86]){spire(0,0,.109*(1-y*.35),.012,4,1,y,1,8);}
  for(let i=-21;i<=21;i++)if(Math.abs(i)>3){block(i*.043,0,.040,.023,.045,4,2);block(0,i*.043,.023,.040,.045,4,2);}
  // Sparse atmospheric grain remains around the solid city, not across every facade.
  for(let i=0;i<4200;i++){
    const x=(random()-.5)*2.05,z=(random()-.5)*2.05;
    if(Math.abs(x)<.08||Math.abs(z)<.08||Math.hypot(x,z)>1.15)continue;
    const q=x>.59&&z>.72?6:(x>0?1:0)+(z>0?2:0);point(x,-.02-random()*.015,z,q,.18+random()*.18,3);
  }
  // UNDERCITY — connected tunnel trunks and stations rather than crossing light strings.
  const routes=[
    [[-.94,-.70],[-.54,-.70],[-.54,-.20],[.12,-.20],[.12,.68],[.78,.68]],
    [[-.86,.72],[-.42,.72],[-.42,.27],[.62,.27],[.62,-.63],[.93,-.63]],
    [[-.75,-.95],[-.75,-.42],[.46,-.42],[.46,-.90]],
    [[-.91,.02],[-.65,.02],[-.65,.48],[.84,.48],[.84,.91]],
  ];
  for(const route of routes)for(let i=0;i<route.length-1;i++){
    const [ax,az]=route[i],[bx,bz]=route[i+1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),nx=-dz/len*.018,nz=dx/len*.018;
    panel([[ax+nx,-.12,az+nz],[bx+nx,-.12,bz+nz],[bx-nx,-.12,bz-nz],[ax-nx,-.12,az-nz]],5,.8,4);
    edge([ax+nx,-.12,az+nz],[bx+nx,-.12,bz+nz],5,.8,4);edge([ax-nx,-.12,az-nz],[bx-nx,-.12,bz-nz],5,.8,4);
  }
  for(const [x,z]of [[-.54,-.2],[.12,.27],[.62,-.42],[-.42,.48]]){block(x,z,.15,.11,.035,5,4,-.14);cylinder(x,z,.035,.05,5,4,-.105,12);}
  const data = new Float32Array(vertices), surfaceData = new Float32Array(surfaces), contourData = new Float32Array(contours);
  const vertex = `
    precision highp float;
    attribute vec4 aPosition;
    attribute vec4 aMaterial;
    uniform float uTime,uDpr,uSplit,uTower,uRuin,uBlast,uUnder,uSelected,uHovered,uMap,uExposure,uPass;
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
        float damage=uRuin*smoothstep(.22,.94,p.y);
        p.y*=uTower*(1.0-uRuin*.22);
        p.x+=damage*sin(seed*8.0)*.035;
        alpha*=1.0-damage*step(.67,seed)*.82;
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
      float xx=p.x*.84+p.z*.40;
      float yy=p.z*.58-p.x*.27-p.y*.96+.23;
      float selected=max(1.0-step(.1,abs(q-uSelected)),(1.0-step(.1,abs(q-uHovered)))*.75);
      vec3 cold=mix(vec3(.14,.31,.45),vec3(.77,.89,.98),shade);
      float colored=uSplit*(.43+selected*uMap*.30);
      vColor=mix(cold,palette(q)*(.45+shade*.65),colored);
      vColor=mix(vColor,vec3(1.0,.12,.2),uBlast*.8);
      if(kind>3.5)vColor=mix(vec3(.48,.24,.12),vec3(1.0,.67,.37),shade);
      float shimmer=.86+.14*sin(seed*90.0+uTime*(.4+seed));
      vAlpha=alpha*shimmer*(.33+shade*.55)*(1.0+selected*uMap*.42);
      if(abs(kind-1.0)<.1){vColor=mix(vec3(.15,.53,.82),vec3(.73,.94,1.0),shade);vAlpha*=1.8;}
      if(kind>3.5)vAlpha*=2.5;
      if(seed>.982){vAlpha*=1.7;vColor=mix(vColor,vec3(.86,.94,1.0),.3);}
      if(uPass<.5){vAlpha*=uExposure*.36;}
      else {
        // A coherent translucent body and a precise roof/edge pass carry half the image.
        float material=uPass<1.5?.47:.58;
        vAlpha=alpha*material*(.55+shade*.45)*(1.0-uBlast*.96);
        vAlpha*=.92+.18*pow(.5+.5*sin(p.y*9.0-uTime*.8),12.0);
        vAlpha*=1.0+selected*uMap*.28;
        if(abs(kind-1.0)<.1)vAlpha*=1.55;
      }
      // A restrained reconstruction sweep travels over the architecture itself.
      float scan=exp(-pow((p.y-mod(uTime*.12,1.4))/.055,2.0));
      vColor=mix(vColor,vec3(.67,.89,1.0),scan*.12*(1.0-uBlast));
      vAlpha*=1.0+scan*.18;
      gl_PointSize=max(1.0,(.57+pow(seed,12.0)*1.0)*uDpr);
      float depth=-(p.z*.58+p.y*.54-p.x*.27)/2.0;
      depth-=uPass<.5?.0006:uPass>1.5?.001:0.0;
      gl_Position=vec4(xx/1.27,-yy/1.27,depth,1.0);
    }`;
  const fragment = `precision mediump float;uniform highp float uPass;varying vec3 vColor;varying float vAlpha;
    void main(){float a=vAlpha;if(uPass<.5){float d=length(gl_PointCoord-.5)*2.0;a*=1.0-smoothstep(.1,1.0,d);}else if(uPass<1.5){a*=.94+.06*sin(gl_FragCoord.y*2.0);}if(a<.008)discard;gl_FragColor=vec4(vColor,a);}`;

  function cityRenderer(canvas, isMap) {
    const cx = canvas.getContext("2d"), off = document.createElement("canvas");
    let gl; try { gl = off.getContext("webgl", { alpha:true, antialias:true, powerPreference:"low-power" }); } catch {}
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
      uniforms=Object.fromEntries(["Time","Dpr","Split","Tower","Ruin","Blast","Under","Selected","Hovered","Map","Tilt","Exposure","Pass"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
      gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);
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
        gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
        if(state.Under>.2||state.Blast>.05)gl.disable(gl.DEPTH_TEST);else gl.enable(gl.DEPTH_TEST);
        for(const [k,v]of Object.entries({...state,Time:time,Dpr:dpr,Selected:selected,Hovered:isMap?zones.indexOf(source.dataset.hover):-1,Map:isMap?1:0,Exposure:Math.min(1,Math.pow(width/520,1.5))}))gl.uniform1f(uniforms[k],v);
        gl.uniform2f(uniforms.Tilt,tilt.x,tilt.y);
        for(const [pass,mode,count]of [[1,gl.TRIANGLES,surfaceData.length/8],[2,gl.LINES,contourData.length/8],[0,gl.POINTS,data.length/8]]){
          gl.uniform1f(uniforms.Pass,pass);gl.bindBuffer(gl.ARRAY_BUFFER,buffers[pass]);
          attributes.forEach((loc,i)=>gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,i*16));
          gl.depthMask(pass===1);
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
          if(kind===1)y*=targets.Tower*(1-targets.Ruin*.22);
          if(kind===0||kind===3){x+=Math.sign(x)*targets.Split*.065;z+=Math.sign(z)*targets.Split*.065;}
          const blast=targets.Blast*(.2+seed*.8)*Math.max(0,1.1-Math.hypot(x,z));
          x+=Math.sin(seed*32)*blast*.45;y+=(.4+seed)*blast*.45;z+=Math.cos(seed*39)*blast*.45;
          if(kind!==4)y+=targets.Under*.38;
          return[(.5+(x*.84+z*.40)/2.54)*width,(.5+(z*.58-x*.27-y*.96+.23)/2.54)*width];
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
    const cx=canvas.getContext("2d"), field=window.AegisParticles.create(canvas,{lightStrength:0});let rank=4, previous=4, burst=0, size=0;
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
  for(const host of [document.querySelector("#timeline"),map,reach])if(host)changes.observe(host,{attributes:true,attributeFilter:["data-step","data-level","data-rank","data-hover","aria-pressed"],subtree:host===map});
  new ResizeObserver(schedule).observe(document.body);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else{last=0;schedule();}});
  reduce.addEventListener("change",schedule);
})();
