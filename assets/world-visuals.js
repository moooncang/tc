/* Granular city volumes: the timeline and the map share one material and geography. */
"use strict";
(() => {
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const compact = matchMedia("(max-width:760px)").matches;
  const zones = ["citadel", "factory", "carnival", "mile", "zero", "under", "east"];
  let seed = 261103;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const vertices=[],surfaces=[],contours=[],buildings=[];
  const density=8200;
  const stride=11;
  function solidVertex(list,p,region,shade,kind,seed,normal=[0,1,0],emission=0){list.push(...p,region,shade,seed,kind,emission,...normal);}
  function point(x,y,z,region,shade,kind=0,normal=[0,1,0],emission=0){vertices.push(x,y,z,region,shade,random(),kind,emission,...normal);}
  function edge(a,b,region,shade=.7,kind=0,seed=.5){solidVertex(contours,a,region,shade,kind,seed);solidVertex(contours,b,region,shade,kind,seed);}
  function triangle(a,b,c,region,shade,kind=0,seed=.5,emission=0){
    const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...cross);
    const normal=length>1e-8?cross.map(n=>n/length):[0,1,0],area=length/2;
    for(const p of [a,b,c])solidVertex(surfaces,p,region,shade,kind,seed,normal,emission);
    for(let i=0;i<Math.ceil(area*density);i++){
      const r=Math.sqrt(random()),t=random(),p=a.map((n,j)=>n*(1-r)+b[j]*r*(1-t)+c[j]*r*t);
      point(...p,region,shade*(.65+random()*.35),kind,normal,emission);
    }
  }
  function panel(corners,region,shade,kind=0,seed=.5,emission=0){triangle(corners[0],corners[1],corners[2],region,shade,kind,seed,emission);triangle(corners[0],corners[2],corners[3],region,shade,kind,seed,emission);}
  function block(x,z,w,d,height,region,kind=0,base=0,weight=1){
    if(kind===0&&w>.065&&d>.05&&height>.055)buildings.push({x,z,w,d,h:height,base,q:region});
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,y=base+height;
    const a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],e=[x0,y,z1],f=[x0,base,z1],g=[x1,base,z1],h=[x1,base,z0],j=[x0,base,z0];
    const seed=.5+.5*Math.sin(x*98.8+z*78.2+height*31);
    panel([a,b,c,e],region,.9*weight,kind,seed);panel([e,c,g,f],region,.48*weight,kind,seed);
    panel([a,e,f,j],region,.65*weight,kind,seed);panel([b,h,g,c],region,.3*weight,kind,seed);panel([a,j,h,b],region,.3*weight,kind,seed);
    for(const [p,q]of [[a,b],[b,c],[c,e],[e,a],[e,f],[c,g],[b,h],[a,j]])edge(p,q,region,.75*weight,kind,seed);
    // The projected architecture has uninterrupted planes, not literal window grids.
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
  function beveled(x,z,w,d,h,q,kind=0,base=0){
    const c=Math.min(w,d)*.14;
    const ring=y=>[[-w/2+c,-d/2],[w/2-c,-d/2],[w/2,-d/2+c],[w/2,d/2-c],[w/2-c,d/2],[-w/2+c,d/2],[-w/2,d/2-c],[-w/2,-d/2+c]].map(([xx,zz])=>[x+xx,y,z+zz]);
    const low=ring(base),top=ring(base+h);
    for(let i=0;i<8;i++){const j=(i+1)%8;panel([low[i],low[j],top[j],top[i]],q,.4+i%2*.2,kind,.4);triangle([x,base+h,z],top[i],top[j],q,.85,kind,.4);edge(top[i],top[j],q,.85,kind);edge(low[i],top[i],q,i%2?.50:.82,kind);}
  }
  // These are small physical surfaces: inlays, collars and ribs catch the light
  // independently of the main shell, without turning every wall into a wire grid.
  function inlay(a,b,width,q,kind=0,emission=.55){
    const d=b.map((n,i)=>n-a[i]),length=Math.hypot(...d);
    if(length<.00001)return;
    const side=Math.abs(d[1])/length>.8?[width/2,0,0]:[-d[2]/Math.hypot(d[0],d[2])*width/2,0,d[0]/Math.hypot(d[0],d[2])*width/2];
    panel([a.map((n,i)=>n-side[i]),b.map((n,i)=>n-side[i]),b.map((n,i)=>n+side[i]),a.map((n,i)=>n+side[i])],q,.9,kind,.43,emission);
  }
  function collar(x,z,r,y,width,q,kind=0,emission=.4,start=0,sweep=Math.PI*2){
    const count=Math.max(4,Math.ceil(sweep*10));
    const at=(a,rr)=>[x+Math.cos(a)*rr,y,z+Math.sin(a)*rr];
    for(let i=0;i<count;i++){
      const a=start+sweep*i/count,b=start+sweep*(i+1)/count;
      panel([at(a,r),at(b,r),at(b,r-width),at(a,r-width)],q,.85,kind,.43,emission);
    }
  }
  // Low street plates and dense perimeter fabric make the landmarks part of a city.
  for(let q=0;q<4;q++){
    const sx=q%2?1:-1,sz=q>1?1:-1;
    const plate=[[.14,.14],[.94,.14],[1.02,.22],[1.02,.88],[.92,.98],[.22,.98],[.14,.90]].map(([x,z])=>[sx*x,-.035,sz*z]);
    for(let i=0;i<plate.length;i++){
      const a=plate[i],b=plate[(i+1)%plate.length];
      triangle([sx*.57,-.035,sz*.55],a,b,q,.10);
      panel([a,b,[b[0],-.065,b[2]],[a[0],-.065,a[2]]],q,.22);
      edge(a,b,q,.32);
    }
    for(const v of [.20,.82]){
      edge([sx*v,-.022,sz*.16],[sx*v,-.022,sz*.96],q,.24);
      edge([sx*.16,-.022,sz*v],[sx*1.0,-.022,sz*v],q,.24);
      for(let d=.24;d<.95;d+=.055)edge([sx*d,-.02,sz*v],[sx*(d+.018),-.02,sz*v],q,.72);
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
  beveled(-.49,-.50,.29,.19,.28,0,0,.055);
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
  for(const x of [.31,.49,.68]){cylinder(x,-.35,.074,.12,1);spire(x,-.35,.074,.028,1,0,.12,.32,20);cylinder(x,-.35,.014,.014,1,0,.148,12);}
  block(.52,-.20,.42,.055,.025,1);
  for(const x of [.31,.49,.68]){pipe([x,.075,-.35],[x,.075,-.56],.012,1);pipe([x,.075,-.56],[x,.17,-.56],.012,1);}
  pipe([.25,.17,-.56],[.73,.17,-.56],.011,1);
  for(const x of [.26,.73]){block(x,-.50,.016,.016,.23,1);edge([x,.23,-.75],[x,.23,-.25],1,.7);}
  block(.86,-.48,.11,.24,.20,1);block(.86,-.48,.08,.21,.035,1,0,.20);
  // CARNIVAL — a big top and a Ferris wheel are readable before individual buildings.
  cylinder(-.39,.58,.19,.045,2);
  const tip=[-.39,.265,.58];
  const canopy=[[.205,.045],[.163,.078],[.106,.139],[.045,.223],[.006,.265]];
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
    const at=(t,ring)=>[-.39+Math.cos(t)*ring[0],ring[1],.58+Math.sin(t)*ring[0]];
    for(let j=0;j<canopy.length-1;j++){
      const p=at(a,canopy[j]),q=at(b,canopy[j]),r=at(b,canopy[j+1]),v=at(a,canopy[j+1]);
      panel([p,q,r,v],2,i%2?.32:.77);
      if(i%4===0)edge(p,v,2,.73);
      if(j===0)edge(p,q,2,.85);
    }
  }
  edge(tip,[-.39,.34,.58],2,1);
  const wheel=[-.70,.24,.32],radius=.195;
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
    const at=(t,r)=>[wheel[0]+Math.cos(t)*r,wheel[1]+Math.sin(t)*r,wheel[2]];
    panel([at(a,radius),at(b,radius),at(b,radius-.014),at(a,radius-.014)],2,.9,0,.5,.30);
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
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20,b=(i+1)*Math.PI/20,p=[wheel[0]+Math.cos(a)*radius,wheel[1]+Math.sin(a)*radius,.355],q=[wheel[0]+Math.cos(b)*radius,wheel[1]+Math.sin(b)*radius,.355];
    edge(p,q,2,.85);if(i%5===0){edge(p,[p[0],p[1],.32],2,.65);edge([wheel[0],wheel[1],.355],p,2,.5);}
  }
  // GOLDEN MILE — a casino podium and terraced hotel towers, with lit floor bands.
  block(.45,.57,.44,.22,.07,3);
  for(const [x,z,w,h]of [[.27,.38,.12,.29],[.47,.38,.14,.47],[.68,.46,.105,.33]]){
    spire(x,z,w*.68,h,3,0,.04,.76,8);spire(x,z,w*.50,.07,3,0,h+.04,.48,8);edge([x,h+.11,z],[x,h+.18,z],3,.85);
    for(let y=.12;y<h;y+=.075){edge([x-w/2,y,z+.06],[x+w/2,y,z+.06],3,.7);edge([x-w/2,y,z-.06],[x-w/2,y,z+.06],3,.6);}
  }
  for(const [x,z,h]of [[.82,.64,.18],[.28,.78,.12],[.51,.82,.19],[.77,.77,.11]]){block(x,z,.095,.085,h,3);block(x,z,.075,.065,.023,3,0,h);}
  for(let i=0;i<5;i++)edge([.23+i*.09,.076,.69],[.23+i*.09,.076,.45],3,.65);
  block(.37,.38,.19,.045,.025,3,0,.235);block(.57,.42,.18,.044,.025,3,0,.305);
  // LITTLE EAST — a separate low roofscape and a two-tier gate by the old docks.
  for(const [x,z]of [[.69,.84],[.88,.84],[.69,1.0],[.88,1.0]]){block(x,z,.14,.10,.055,6);roof(x,z,.14,.10,.055,.055,6);}
  block(.78,.92,.025,.035,.16,6);block(.94,.92,.025,.035,.16,6);
  roof(.86,.92,.22,.09,.16,.055,6);roof(.86,.92,.14,.07,.225,.045,6);
  // AEGIS: three leaning structural blades around a recessed glass core.
  beveled(0,0,.38,.34,.045,4,1);
  beveled(0,0,.29,.26,.055,4,1,.045);
  spire(0,0,.071,.73,4,1,.10,.68,8);
  spire(0,0,.048,.10,4,1,.83,.38,8);
  const bladeHeights=[1.15,1.24,1.05];
  for(let k=0;k<3;k++){
    const angle=k*Math.PI*2/3+.28,dx=Math.cos(angle),dz=Math.sin(angle),tx=-dz,tz=dx;
    const sections=[[.10,.15,.045],[.38,.13,.040],[.77,.080,.029],[bladeHeights[k],.041,.003]];
    const ring=([y,r,w])=>[[r-.025,-w],[r+.025,-w],[r+.025,w],[r-.025,w]].map(([rr,ww])=>[dx*rr+tx*ww,y,dz*rr+tz*ww]);
    for(let j=0;j<sections.length-1;j++){
      const lo=ring(sections[j]),hi=ring(sections[j+1]);
      for(let i=0;i<4;i++){const n=(i+1)%4;panel([lo[i],lo[n],hi[n],hi[i]],4,i===1?.92:.40,1,.2+k*.23);if(i===1||i===3)edge(lo[i],hi[i],4,1,1,.2+k*.23);}
    }
    for(const y of [.25,.46,.67]){
      const r=.15-y*.085;
      panel([[0,y,0],[dx*r+tx*.014,y,dz*r+tz*.014],[dx*r+tx*.014,y+.014,dz*r+tz*.014],[0,y+.014,0]],4,.85,1,.5);
    }
    edge([dx*.038,.94,dz*.038],[dx*.041,bladeHeights[k],dz*.041],4,.93,1,.2+k*.23);
  }
  for(let y=.16;y<.82;y+=.06)spire(0,0,.071-(y-.10)*.03,.007,4,1,y,1,8);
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

  // Rooftop setbacks, coping and equipment add scale to the surrounding fabric.
  for(const b of buildings.slice()){
    const {x,z,w,d,h,base,q}=b,y=base+h;
    if(q===6)continue; // Keep the old quarter's pitched roof silhouette.
    const variant=Math.abs(Math.sin(x*127.1+z*311.7));
    inlay([x-w*.43,y+.002,z+d*.43],[x+w*.43,y+.002,z+d*.43],.004,q,0,.24);
    inlay([x-w*.43,y+.002,z-d*.43],[x-w*.43,y+.002,z+d*.43],.004,q,0,.18);
    if(w<.16&&d<.15){
      beveled(x-w*.12,z-d*.12,w*.40,d*.36,.013,q,0,y);
      if(variant>.5){
        cylinder(x+w*.23,z+d*.15,.008,.018,q,0,y,8);
        inlay([x+w*.23,y+.018,z+d*.15],[x+w*.23,y+.048,z+d*.15],.0025,q,0,.4);
      }
    }
  }
  // Citadel: chamfered armored buttresses, an inset portal and a stepped crown.
  for(const x of [-.60,-.49,-.38]){
    panel([[x-.015,.06,-.394],[x+.015,.06,-.394],[x+.009,.30,-.398],[x-.009,.30,-.398]],0,.82);
    panel([[x-.015,.06,-.394],[x-.023,.06,-.37],[x-.013,.30,-.386],[x-.009,.30,-.398]],0,.35);
    inlay([x,.11,-.392],[x,.275,-.397],.004,0,0,.42);
  }
  for(const x of [-.70,-.28])for(const z of [-.61,-.36]){
    beveled(x,z,.067,.067,.025,0,0,.255);
    for(const dx of [-.025,.025])beveled(x+dx,z,.014,.055,.021,0,0,.28);
  }
  panel([[ -.535,.06,-.319],[-.445,.06,-.319],[-.445,.15,-.319],[-.535,.15,-.319]],0,.16);
  inlay([-.532,.063,-.316],[-.532,.15,-.316],.005,0,0,.6);
  inlay([-.532,.15,-.316],[-.448,.15,-.316],.005,0,0,.6);
  inlay([-.448,.15,-.316],[-.448,.063,-.316],.005,0,0,.6);
  for(const x of [-.60,-.38])for(let i=0;i<4;i++){
    const z=-.23+i*.035;
    beveled(x,z,.022,.018,.012,0);inlay([x-.006,.014,z],[x+.006,.014,z],.005,0,0,.65);
  }
  // Factory: illuminated tank rims, cooling fins and two levels of pipework.
  for(const x of [.31,.49,.68]){
    collar(x,-.35,.075,.105,.005,1,0,.55);
    collar(x,-.35,.076,.025,.006,1,0,.18);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,xx=x+Math.cos(a)*.075,zz=-.35+Math.sin(a)*.075;
      inlay([xx,.025,zz],[xx,.097,zz],.003,1,0,.18);
    }
    pipe([x,.12,-.53],[x,.12,-.43],.007,1);
    pipe([x,.12,-.43],[x,.15,-.43],.007,1);
  }
  for(const [x,h]of [[.31,.32],[.48,.43],[.67,.28]]){
    collar(x,-.68,.028,h+.101,.006,1,0,.75);
    collar(x,-.68,.030,.22,.004,1,0,.23);
    inlay([x-.027,.15,-.68],[x-.027,h+.08,-.68],.003,1,0,.3);
  }
  for(let i=0;i<7;i++)beveled(.813,-.57+i*.030,.013,.012,.13,1,0,.025);
  for(let i=0;i<4;i++){
    const x=.32+i*.105;
    beveled(x,-.65,.048,.055,.025,1,0,.128);
    for(let j=0;j<3;j++)inlay([x-.016+j*.016,.155,-.674],[x-.016+j*.016,.155,-.63],.003,1,0,.2);
  }
  // Carnival: inner wheel, luminous hubs and segmented canopy seams.
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
    const at=(t,r,z=.317)=>[wheel[0]+Math.cos(t)*r,wheel[1]+Math.sin(t)*r,z];
    if(i%6!==5)panel([at(a,.176),at(b,.176),at(b,.172),at(a,.172)],2,.9,0,.4,.65);
    if(i%6===0){
      inlay(at(a,.035),at(a,.171),.003,2,0,.28);
      const p=at(a,.195,.347);inlay([p[0]-.012,p[1]-.013,p[2]],[p[0]+.012,p[1]-.013,p[2]],.005,2,0,.8);
    }
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,at=(r,y)=>[-.39+Math.cos(a)*r,y,.58+Math.sin(a)*r];
    for(let j=0;j<canopy.length-1;j++)inlay(at(canopy[j][0]+.002,canopy[j][1]+.001),at(canopy[j+1][0]+.002,canopy[j+1][1]+.001),.0035,2,0,i%2?.18:.46);
    const p=at(.222,.035);beveled(p[0],p[2],.015,.015,.025,2);
  }
  collar(-.39,.58,.207,.047,.005,2,0,.5);
  // Golden Mile: separated sky terraces and bright, faceted crowns.
  for(const [x,z,w,h]of [[.27,.38,.12,.29],[.47,.38,.14,.47],[.68,.46,.105,.33]]){
    for(const f of [.34,.64,.88]){
      const y=.04+h*f,r=w*.68*(1-f*.24);
      spire(x,z,r*1.12,.008,3,0,y,1,8);
      collar(x,z,r*1.08,y+.009,.0035,3,0,.32,.12,Math.PI*1.6);
    }
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+Math.PI/8,rr=w*.50;
      inlay([x+Math.cos(a)*rr,h+.045,z+Math.sin(a)*rr],[x+Math.cos(a)*rr*.48,h+.11,z+Math.sin(a)*rr*.48],.004,3,0,.8);
    }
  }
  for(let i=0;i<6;i++){
    const x=.26+i*.076;
    beveled(x,.685,.018,.018,.055,3,0,.07);
    inlay([x,.128,.677],[x,.128,.693],.006,3,0,.65);
  }
  // Little East: layered eaves and lantern-like light under the gate.
  for(const [x,z]of [[.69,.84],[.88,.84],[.69,1.0],[.88,1.0]]){
    inlay([x-.086,.057,z+.063],[x+.086,.057,z+.063],.003,6,0,.38);
    for(const dx of [-.047,.047])beveled(x+dx,z+.05,.009,.013,.042,6);
  }
  for(const x of [.80,.92]){
    inlay([x,.16,.95],[x,.135,.95],.002,6,0,.3);
    spire(x,.95,.011,.021,6,0,.114,.85,6);collar(x,.95,.011,.125,.004,6,0,.8);
  }
  // AEGIS: a suspended reactor stack, cutaway rings and articulated blade armor.
  spire(0,0,.027,.78,4,1,.11,.55,10);
  for(let k=0;k<3;k++){
    const a=k*Math.PI*2/3+.28,dx=Math.cos(a),dz=Math.sin(a),tx=-dz,tz=dx;
    for(let i=0;i<7;i++){
      const y=.16+i*.098,r=.155-y*.10,w=.031*(1-y*.65);
      const at=(rr,ww,yy)=>[dx*rr+tx*ww,yy,dz*rr+tz*ww];
      panel([at(r,-w,y),at(r+.026,-w,y+.013),at(r+.022,w,y+.071),at(r,w,y+.058)],4,.82,1,.23+k*.22,.12);
      inlay(at(r+.025,-w,y+.016),at(r+.021,w,y+.073),.003,4,1,.65);
    }
    inlay([dx*.031,.15,dz*.031],[dx*.021,.87,dz*.021],.006,4,1,.95);
    inlay([dx*.16,.105,dz*.16],[dx*.235,.01,dz*.235],.007,4,1,.5);
  }
  for(const [y,r]of [[.19,.092],[.43,.082],[.67,.066],[.88,.061]]){
    for(let k=0;k<3;k++)collar(0,0,r,y,.008,4,1,.65,k*Math.PI*2/3+.12,Math.PI*.48);
  }
  collar(0,0,.235,.008,.006,4,1,.6,.2,Math.PI*1.65);
  collar(0,0,.255,.004,.003,4,1,.25,1.0,Math.PI*1.30);
  // Small light conduits connect the architecture to its street bed.
  for(let q=0;q<4;q++){
    const sx=q%2?1:-1,sz=q>1?1:-1;
    for(let i=0;i<8;i++){
      const t=.25+i*.084;
      inlay([sx*t,-.019,sz*.82],[sx*(t+.034),-.019,sz*.82],.005,q,0,.35);
    }
    inlay([sx*.82,-.019,sz*.29],[sx*.82,-.019,sz*.72],.003,q,0,.17);
  }
  // Underground: paired light rails, ribbed tunnel segments and station collars.
  for(const route of routes)for(let i=0;i<route.length-1;i++){
    const [ax,az]=route[i],[bx,bz]=route[i+1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(const side of [-1,1])inlay([ax+nx*.011*side,-.118,az+nz*.011*side],[bx+nx*.011*side,-.118,bz+nz*.011*side],.003,5,4,.5);
    for(let t=.06;t<len-.03;t+=.085){
      const x=ax+dx*t/len,z=az+dz*t/len;
      panel([[x-nx*.023,-.12,z-nz*.023],[x+nx*.023,-.12,z+nz*.023],[x+nx*.023,-.108,z+nz*.023],[x-nx*.023,-.108,z-nz*.023]],5,.55,4,.3,.12);
    }
  }
  for(const [x,z]of [[-.54,-.2],[.12,.27],[.62,-.42],[-.42,.48]]){
    collar(x,z,.039,-.055,.006,5,4,.7);
    inlay([x-.065,-.102,z+.04],[x+.065,-.102,z+.04],.004,5,4,.4);
  }
  const data = new Float32Array(vertices), surfaceData = new Float32Array(surfaces), contourData = new Float32Array(contours);
  const surfaceOrder=Array.from({length:surfaceData.length/(stride*3)},(_,i)=>i*stride*3);
  const faceDepth=i=>[0,1,2].reduce((sum,k)=>{const j=i+k*stride;return sum+surfaceData[j+2]*.58+surfaceData[j+1]*.54-surfaceData[j]*.27;},0);
  surfaceOrder.sort((a,b)=>faceDepth(a)-faceDepth(b));
  const vertex = `
    precision highp float;
    attribute vec4 aPosition;
    attribute vec4 aMaterial;
    attribute vec3 aNormal;
    uniform float uTime,uDpr,uSplit,uTower,uRuin,uBlast,uUnder,uSelected,uHovered,uMap,uExposure,uPass;
    uniform vec2 uTilt;
    uniform vec4 uFocusA,uFocusB;
    uniform float uCueAge,uMapAge;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vEmission;
    varying vec3 vWorld;
    varying float vFocus;
    varying vec3 vGlow;
    varying float vRim;
    varying vec2 vSignal;
    float response(vec4 focus,float age,vec3 p){
      float mask=1.0-smoothstep(focus.w*.62,focus.w,length((p-focus.xyz)*vec3(1.0,.12,1.0)));
      float rise=exp(-pow((p.y-max(0.0,age)*.55)/.15,2.0));
      float pulse=(1.0-exp(-max(age,0.0)*9.0))*exp(-max(age,0.0)*.75);
      return mask*(.10+step(0.0,age)*(rise*.8+pulse*.7));
    }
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
      if(uPass<.5&&kind<2.5){
        float release=step(.965,seed),cycle=fract(uTime*(.055+seed*.035)+seed*17.0);
        p+=release*vec3(sin(seed*98.0+uTime*.31)*.018,cycle*.12,cos(seed*53.0+uTime*.24)*.018);
        alpha*=mix(1.0,sin(cycle*3.14159)*.85,release);
      }
      p.x+=uTilt.x*p.y*.22;
      p.z+=uTilt.y*p.y*.15;
      float xx=p.x*.84+p.z*.40;
      float yy=p.z*.58-p.x*.27-p.y*.96+.23;
      float selected=max(1.0-step(.1,abs(q-uSelected)),(1.0-step(.1,abs(q-uHovered)))*.75);
      float beacon=aMaterial.w;
      vec3 n=normalize(aNormal),view=normalize(vec3(-.27,.54,.58));
      if(dot(n,view)<0.0)n=-n;
      vec3 light=normalize(vec3(-.70,1.0,.35));
      float diffuse=max(0.0,dot(n,light));
      float rim=pow(1.0-abs(dot(n,view)),3.0);
      float specular=pow(max(dot(n,normalize(light+view)),0.0),24.0);
      float heightLight=.48+.52*smoothstep(-.035,.25,p.y);
      vec3 tint=mix(vec3(.18,.55,.76),palette(q),uSplit*.48);
      if(abs(kind-1.0)<.1)tint=vec3(.15,.70,.95);
      if(kind>3.5)tint=vec3(1.0,.44,.16);
      tint=mix(tint,vec3(1.0,.09,.18),uBlast*.9);
      float mapped=selected*uMap;
      float focus=(response(uFocusA,uCueAge-.08,aPosition.xyz)+response(uFocusB,uCueAge-.66,aPosition.xyz))*(1.0-uMap);
      focus+=mapped*(.16+.65*exp(-uMapAge*.85)*exp(-pow((p.y-uMapAge*.42)/.20,2.0)));
      focus*=1.0-step(2.5,kind)*step(kind,3.5);
      vFocus=focus;
      vWorld=p;
      vGlow=mix(tint,vec3(.48,.67,1.0),.28);vRim=rim;
      vSignal=vec2(beacon,seed);
      if(uPass<.5){
        // Sparse dust belongs to the volume, with only a few luminous suspended grains.
        vColor=mix(tint,vec3(.68,.89,1.0),.28);
        float glint=.35+.65*pow(.5+.5*sin(uTime*(.6+seed)+seed*80.0),4.0);
        vAlpha=alpha*uExposure*(.04+shade*.12+pow(seed,24.0)*.24)*glint*(1.0+focus*2.0);
        if(abs(kind-3.0)<.1)vAlpha*=2.0;
        vEmission=.25+focus*.5;
      }else if(uPass<1.5){
        // Semi-transparent volumes hold a darker body beneath the moving internal light.
        vColor=tint*(.16+diffuse*.70)*heightLight;
        vColor+=vec3(.15,.27,.34)*specular+ tint*rim*.24;
        vColor*=.74+shade*.30;
        vColor=mix(vColor,tint*.66+vec3(.24,.32,.35),beacon*.74);
        vColor+=tint*focus*.26;
        vAlpha=alpha*(.59+rim*.18+beacon*.16)*(1.0-uBlast*.96);
        vEmission=.08+beacon*.65+rim*.22+focus*.38;
        if(abs(kind-1.0)<.1){vColor*=1.20;vEmission+=.08;}
        if(p.y<0.0&&kind<3.5){vAlpha*=.35;vColor*=.65;}
      }else{
        // Only bright architectural accents emit; floor joints no longer form a wire cage.
        vColor=mix(tint,vec3(.60,.85,1.0),.24);
        vAlpha=alpha*(.006+.12*pow(shade,5.0))*(1.0-uBlast*.96);
        vAlpha*=1.0+focus*.65;
        vEmission=.10*pow(shade,6.0)+focus*.35;
        if(abs(kind-1.0)<.1)vAlpha*=1.3;
      }
      vColor*=1.0+mapped*.20;
      gl_PointSize=max(1.0,(.57+pow(seed,12.0)*1.0)*uDpr);
      float depth=-(p.z*.58+p.y*.54-p.x*.27)/2.0;
      depth-=uPass<.5?.0006:uPass>1.5?.001:0.0;
      gl_Position=vec4(xx/1.27,-yy/1.27,depth,1.0);
    }`;
  const fragment = `precision mediump float;
    uniform highp float uPass;uniform float uBloom;uniform highp float uTime;
    uniform vec4 uBlueprint;
    varying vec3 vColor;varying float vAlpha;varying float vEmission;varying vec3 vWorld;varying float vFocus;
    varying vec3 vGlow;varying float vRim;varying vec2 vSignal;
    void main(){
      float a=vAlpha,emission=vEmission;
      vec3 color=vColor;
      if(uPass<.5){float d=length(gl_PointCoord-.5)*2.0;a*=1.0-smoothstep(.1,1.0,d);}
      else if(uPass<1.5){
        // Intersecting slow currents read as light suspended inside glass, not surface markings.
        vec3 p=vWorld*vec3(6.0,4.0,6.0);
        float first=sin(dot(p,vec3(1.1,2.3,.7))+sin(p.z*1.8-uTime*.15)*.8-uTime*.25);
        float second=sin(dot(p,vec3(-1.8,1.2,1.4))+sin(p.x*1.7+uTime*.11)*.9+uTime*.18);
        float current=first*.58+second*.42;
        float mist=smoothstep(-.65,.9,current);
        float caustic=pow(1.0-abs(current),9.0);
        float depth=.5+.5*sin(dot(p,vec3(.6,1.8,-.9))+uTime*.14);
        vec3 pearl=mix(vGlow,vec3(.50,.43,.90),depth*.27);
        color+=pearl*(mist*.24+caustic*.22+vRim*.16);
        color+=vGlow*vFocus*.13;
        a*=.64+mist*.30+vRim*.10;
        emission+=mist*.12+caustic*.30;
        // Light travels through recessed inlays; their narrow, brighter surfaces
        // separate the small architectural parts from the translucent body.
        float travel=pow(.5+.5*sin(vWorld.y*19.0+(vWorld.x+vWorld.z)*8.0-uTime*1.35+vSignal.y*5.0),6.0);
        float signal=vSignal.x*(.58+travel*.42);
        color+=mix(vGlow,vec3(.75,.94,1.0),.30)*signal*.46;
        emission+=signal*(.35+travel*.45);
        float lamina=.96+.04*sin(vWorld.y*420.0+vSignal.y*20.0);
        color*=lamina;
        float survey=1.0-smoothstep(uBlueprint.z*.65,uBlueprint.z,length(vWorld.xz-uBlueprint.xy));
        float section=(1.0-smoothstep(.0025,.012,abs(vWorld.y-uBlueprint.w)))*survey;
        color+=vec3(.37,.78,1.0)*section*.72;
        emission+=section*.65;a*=1.0+section*.12;
        // Subpixel transmission grain softens the boundary between matter and light.
        float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
        color*=.94+grain*.09;
      }
      a*=mix(1.0,emission,uBloom);
      if(a<.005)discard;gl_FragColor=vec4(color,a);
    }`;

  function atmosphere(cx,width,time,state){
    const colors=[[159,111,185],[91,184,187],[153,111,207],[152,159,187],[86,171,239]];
    const centers=[[-.49,.12,-.50],[.51,.13,-.51],[-.53,.12,.58],[.48,.15,.50],[0,.40,0]];
    cx.save();cx.globalCompositeOperation='lighter';
    centers.forEach(([x,y,z],i)=>{
      if(i===4&&state.Tower<.01)return;
      if(i<4){x+=Math.sign(x)*state.Split*.065;z+=Math.sign(z)*state.Split*.065;}
      const px=(.5+(x*.84+z*.40)/2.54)*width,py=(.5+(z*.58-x*.27-y*.96+.23)/2.54)*width;
      const base=colors[i],color=base.map((n,k)=>Math.round(n*(1-state.Blast)+[184,33,72][k]*state.Blast));
      const r=width*(i===4?.13:.15),alpha=(.13+.025*Math.sin(time*.3+i*1.8))*(1-state.Under*.8);
      cx.save();cx.translate(px,py);cx.scale(1,i===4?1.6:.75);
      const g=cx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.4,`rgba(${color},${alpha*.42})`);g.addColorStop(1,`rgba(${color},0)`);
      cx.fillStyle=g;cx.fillRect(-r,-r,r*2,r*2);cx.restore();
    });
    cx.restore();
  }

  // Survey graphics share the city's projection and active subject. The ground
  // drawing sits behind the volumes; dimensions and section cuts sit above them.
  const surveys=[
    {x:-.49,z:-.49,w:.49,d:.34,h:.435,q:0},
    {x:.51,z:-.51,w:.58,d:.49,h:.53,q:1},
    {x:-.55,z:.53,w:.64,d:.65,h:.44,q:2},
    {x:.48,z:.53,w:.54,d:.39,h:.62,q:3},
    {x:0,z:0,w:.38,d:.34,h:1.24,q:4},
    {x:.12,z:.27,w:.18,d:.14,h:.085,q:5},
    {x:.83,z:.91,w:.42,d:.30,h:.27,q:6},
    {x:0,z:0,w:1.80,d:.055,h:.045,q:7},
  ];
  function blueprint(cx,width,time,state,tilt,selected,step,isMap,cueAge){
    const small=width<380,q=state.Under>.5?5:isMap?Math.max(0,selected):step===1||step===2?4:step===3?7:0;
    const subject=surveys[q],scale=width/520;
    const fade=(1-state.Blast*.98)*(q===4?state.Tower:1),ink=q===5?'255,172,103':'124,204,239';
    const transform=(x,y,z,region=q)=>{
      if(region===4)y*=state.Tower*(1-state.Ruin*.22);
      else if(region!==5&&region!==7){x+=Math.sign(x)*state.Split*.065;z+=Math.sign(z)*state.Split*.065;y+=state.Split*Math.sin(time*.34+region*1.7)*.009;}
      if(region!==5)y+=state.Under*.38;
      return [x+tilt.x*y*.22,y,z+tilt.y*y*.15];
    };
    const project=([x,y,z])=>[(.5+(x*.84+z*.40)/2.54)*width,(.5+(z*.58-x*.27-y*.96+.23)/2.54)*width];
    const at=(x,y,z,region=q)=>project(transform(x,y,z,region));
    const base=q===5?-.14:.008,phase=reduce.matches?.46:(time*.10+q*.17)%1;
    const scanY=base+subject.h*(.12+phase*.76),center=transform(subject.x,scanY,subject.z);
    const stroke=(points,alpha=.3,lineWidth=.65,dash=[])=>{
      cx.strokeStyle=`rgba(${ink},${alpha*fade})`;cx.lineWidth=lineWidth;cx.setLineDash(dash);
      cx.beginPath();points.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.stroke();cx.setLineDash([]);
    };
    const label=(text,p,alpha=.65,align='center')=>{
      cx.font=`500 ${Math.max(8,Math.min(10,width*.019))}px ui-monospace,monospace`;cx.textAlign=align;cx.textBaseline='middle';
      const tw=cx.measureText(text).width;
      p=[Math.max(align==='left'?4:align==='right'?tw+4:tw/2+4,Math.min(width-(align==='left'?tw+4:align==='right'?4:tw/2+4),p[0])),Math.max(7,Math.min(width-7,p[1]))];
      const xx=align==='left'?p[0]-3:align==='right'?p[0]-tw-3:p[0]-tw/2-3;
      cx.fillStyle=`rgba(4,12,20,${.83*fade})`;cx.fillRect(xx,p[1]-6,tw+6,12);
      cx.fillStyle=`rgba(${ink},${alpha*fade})`;cx.fillText(text,...p);
    };
    const tick=(p,alpha=.65)=>stroke([[p[0]-2.3,p[1]+3],[p[0]+2.3,p[1]-3]],alpha,.8);
    const diamond=(p,alpha=.7)=>stroke([[p[0],p[1]-2.5],[p[0]+2.5,p[1]],[p[0],p[1]+2.5],[p[0]-2.5,p[1]],[p[0],p[1]-2.5]],alpha,.7);
    const {x,z,w,d,h}=subject,x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
    const corners=y=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]].map(p=>at(...p));
    return {
      scan:[center[0],center[2],Math.hypot(w,d)*.65,center[1]],
      base(){
        cx.save();
        // The survey bed is local to the city. Major axes and minor subdivisions
        // have different line weights; architecture occludes them naturally.
        const extent=1.04,ground=-.077,grid=p=>project([p[0],ground,p[1]]);
        for(let i=0;i<=16;i++){
          const t=-extent+i*extent/8,major=i%4===0;
          stroke([grid([t,-extent]),grid([t,extent])],major?.15:.05,major?.7:.45);
          stroke([grid([-extent,t]),grid([extent,t])],major?.15:.05,major?.7:.45);
        }
        const border=[[-extent,-extent],[extent,-extent],[extent,extent],[-extent,extent]];
        stroke([...border,border[0]].map(grid),.23,.75,[3,5]);
        for(const [xx,zz]of border){
          stroke([grid([xx-Math.sign(xx)*.10,zz]),grid([xx,zz]),grid([xx,zz-Math.sign(zz)*.10])],.55,.9);
        }
        if(!small)for(let i=0;i<8;i++){
          const t=-extent+(i+.5)*extent/4;
          if(isMap||i<4)label('ABCDEFGH'[i],grid([t,extent+.035]),.45);
          label(String(i+1),grid([-extent-.045,t]),.45);
        }
        for(const b of surveys.filter(s=>s.q<4||s.q===6)){
          const points=[[b.x-b.w/2,base,b.z-b.d/2],[b.x+b.w/2,base,b.z-b.d/2],[b.x+b.w/2,base,b.z+b.d/2],[b.x-b.w/2,base,b.z+b.d/2]].map(p=>at(...p,b.q));
          stroke([...points,points[0]],b.q===q?.48:.12,b.q===q?.85:.55,[3,3]);
        }
        cx.restore();
      },
      details(){
        cx.save();
        const opacity=.45+Math.exp(-cueAge*.65)*.35,foot=corners(base),top=corners(base+h);
        // Short corner witnesses imply the surveyed envelope without boxing the
        // city in a cage. Hidden elevation lines use fine, interrupted strokes.
        for(let i=0;i<4;i++){
          const a=foot[i],b=top[i],dx=b[0]-a[0],dy=b[1]-a[1];
          stroke([a,[a[0]+dx*.14,a[1]+dy*.14]],.35,.65);
          stroke([[b[0]-dx*.08,b[1]-dy*.08],b],.35,.65);
        }
        stroke([top[0],top[1],top[2]],.18,.55,[2,4]);
        // Extension lines and ticks indicate width and height without inventing
        // story-world measurements. A–A identifies the moving section plane.
        const inward=q===6,dimZ=inward?z0-.075:z1+.075;
        const a=at(x0,base,dimZ),b=at(x1,base,dimZ);
        stroke([foot[inward?0:3],at(x0,base,dimZ+(inward?-.025:.025))],.24,.55);stroke([foot[inward?1:2],at(x1,base,dimZ+(inward?-.025:.025))],.24,.55);
        stroke([a,b],.52,.75);tick(a);tick(b);
        if(!small)label('PLAN',[a[0]+(b[0]-a[0])*.5,a[1]+(b[1]-a[1])*.5],.58);
        const dimX=inward?x0-.085:x1+.085,lower=at(dimX,base,z0),upper=at(dimX,base+h,z0);
        stroke([at(inward?x0:x1,base,z0),at(dimX+(inward?-.03:.03),base,z0)],.27,.55);
        stroke([top[inward?0:1],at(dimX+(inward?-.03:.03),base+h,z0)],.27,.55);
        stroke([lower,upper],.5,.7);tick(lower);tick(upper);
        for(let i=1;h>.1&&i<8;i++){
          const p=[lower[0]+(upper[0]-lower[0])*i/8,lower[1]+(upper[1]-lower[1])*i/8];
          stroke([[p[0]-2,p[1]],[p[0]+2,p[1]]],i%2?.25:.44,.6);
        }
        const section=corners(scanY);
        cx.beginPath();section.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();
        cx.fillStyle=`rgba(${ink},${.018*fade})`;cx.fill();
        stroke([...section,section[0]],opacity,.75,[6,3]);
        for(const p of [section[0],section[2]])diamond(p,.74);
        // A narrow scan edge and its section marker stay attached to the volume.
        const marker=section[inward?3:2],direction=inward?-1:1,end=[marker[0]+direction*Math.min(24,18*scale),marker[1]-8];
        stroke([marker,end,[end[0]+direction*10,end[1]]],.48,.65);
        label('A—A',[end[0]+direction*13,end[1]],.78,inward?'right':'left');
        if(!small){
          const p=at(x0,base+h*.46,z1);
          const end=[p[0]-22,p[1]-12];stroke([p,end,[end[0]-16,end[1]]],.28,.6);
          diamond(p,.48);label(q===4?'AEGIS':q===7?'CROSSWALL':'SECTION',[end[0]-19,end[1]],.56,'right');
          // A small hatched cut surface, clipped to the active section only.
          cx.save();cx.beginPath();section.forEach((p,i)=>i?cx.lineTo(...p):cx.moveTo(...p));cx.closePath();cx.clip();
          const minX=Math.min(...section.map(p=>p[0])),maxX=Math.max(...section.map(p=>p[0])),minY=Math.min(...section.map(p=>p[1])),maxY=Math.max(...section.map(p=>p[1]));
          for(let xx=minX-(maxY-minY);xx<maxX;xx+=8)stroke([[xx,minY],[xx+maxY-minY,maxY]],.09,.45);
          cx.restore();
        }
        cx.restore();
      },
    };
  }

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
      attributes=["aPosition","aMaterial","aNormal"].map(name=>gl.getAttribLocation(program,name));
      attributes.forEach(loc=>gl.enableVertexAttribArray(loc));
      uniforms=Object.fromEntries(["Time","Dpr","Split","Tower","Ruin","Blast","Under","Selected","Hovered","Map","Tilt","Exposure","Pass","Bloom","FocusA","FocusB","CueAge","MapAge","Blueprint"].map(k=>[k,gl.getUniformLocation(program,"u"+k)]));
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
    let size=0,fallbackKey="",focusKey="",focus=[[0,0,0,.1],[0,0,0,.1]],lastSelection=-2,mapAt=0;
    return (time,dt,source,tilt) => {
      const step=isMap?4:Number(source.dataset.step||0), under=isMap&&source.dataset.level==="under";
      const targets={Split:step>=3?1:0,Tower:step>0?1:0,Ruin:step>=3?1:0,Blast:step===2?1:0,Under:under?1:0};
      for(const k in state)state[k]+= (targets[k]-state[k])*((reduce.matches||!gl||lost)?1:1-Math.exp(-dt*3));
      const width=canvas.clientWidth, dpr=Math.min(devicePixelRatio||1,compact?1.5:2), n=Math.round(width*dpr);
      if(!n)return;
      if(size!==n){size=n;canvas.width=canvas.height=off.width=off.height=n;if(gl)gl.viewport(0,0,n,n);}
      const selected=isMap?zones.indexOf(source.querySelector('.zone[aria-pressed="true"]')?.dataset.zone):-1;
      if(source.dataset.focus!==focusKey){focusKey=source.dataset.focus;focus=focusKey?JSON.parse(focusKey):[[0,0,0,.1],[0,0,0,.1]];}
      if(selected!==lastSelection){lastSelection=selected;mapAt=time;}
      const cueAge=reduce.matches?10:Math.max(0,time-Number(source.dataset.cueAt||0));
      const key=`${step}-${under}-${selected}-${n}`;
      if((!gl||lost)&&fallbackKey===key)return;
      cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,width,width);
      atmosphere(cx,width,time,state);
      const survey=blueprint(cx,width,time,state,tilt,selected,step,isMap,reduce.matches?10:isMap?time-mapAt:cueAge);
      survey.base();
      if(gl&&!lost){
        gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
        if(state.Under>.2||state.Blast>.05)gl.disable(gl.DEPTH_TEST);else gl.enable(gl.DEPTH_TEST);
        for(const [k,v]of Object.entries({...state,Time:time,Dpr:dpr,Selected:selected,Hovered:isMap?zones.indexOf(source.dataset.hover):-1,Map:isMap?1:0,Exposure:Math.min(1,Math.pow(width/520,1.5))}))gl.uniform1f(uniforms[k],v);
        gl.uniform2f(uniforms.Tilt,tilt.x,tilt.y);
        gl.uniform4fv(uniforms.FocusA,focus[0]);gl.uniform4fv(uniforms.FocusB,focus[1]);
        gl.uniform4fv(uniforms.Blueprint,survey.scan);
        gl.uniform1f(uniforms.CueAge,cueAge);gl.uniform1f(uniforms.MapAge,reduce.matches?10:time-mapAt);
        function render(bloom){
          gl.uniform1f(uniforms.Bloom,bloom);
          for(const [pass,mode,count]of [[1,gl.TRIANGLES,surfaceData.length/stride],[2,gl.LINES,contourData.length/stride],[0,gl.POINTS,data.length/stride]]){
            gl.uniform1f(uniforms.Pass,pass);gl.bindBuffer(gl.ARRAY_BUFFER,buffers[pass]);
            attributes.forEach((loc,i)=>gl.vertexAttribPointer(loc,i===2?3:4,gl.FLOAT,false,stride*4,i*16));
            gl.depthMask(pass===1);
            gl.blendFuncSeparate(gl.SRC_ALPHA,pass===1?gl.ONE_MINUS_SRC_ALPHA:gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
            gl.drawArrays(mode,0,count);
          }
        }
        render(0);
        cx.drawImage(off,0,0,width,width);
        gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);render(1);
        cx.save();cx.globalCompositeOperation="lighter";
        cx.globalAlpha=.62;cx.filter="blur(8px)";cx.drawImage(off,0,0,width,width);
        cx.globalAlpha=.20;cx.filter="blur(22px)";cx.drawImage(off,0,0,width,width);
        cx.globalAlpha=.20;cx.filter="blur(2px)";cx.drawImage(off,0,0,width,width);cx.restore();
        canvas.dataset.renderer="blueprint-hologram";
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
        const paint=(array,i,alpha,surface=false)=>{
          cx.globalAlpha=alpha*(under&&array[i+6]!==4?.14:1);
          const color=step===2?"#ec304c":step>=3||array[i+6]===4?colors[array[i+3]]:"#71bed9";
          if(!surface)return color;
          let light=.25+.75*Math.abs(-array[i+8]*.55+array[i+9]*.75+array[i+10]*.35);
          if(!isMap&&focus.some(([x,y,z,r])=>Math.hypot(array[i]-x,(array[i+1]-y)*.12,array[i+2]-z)<r))light+=.12;
          if(array[i+1]<0&&array[i+6]<3.5)cx.globalAlpha*=.35;
          return `rgb(${[1,3,5].map(j=>Math.min(255,Math.round(parseInt(color.slice(j,j+2),16)*light))).join(',')})`;
        };
        if(step!==2){
          for(const i of surfaceOrder){
            if(!visible(surfaceData,i))continue;
            cx.fillStyle=paint(surfaceData,i,.42+surfaceData[i+4]*.15,true);cx.beginPath();
            for(let j=0;j<3;j++){const p=project(surfaceData,i+j*stride);if(j)cx.lineTo(...p);else cx.moveTo(...p);}cx.closePath();cx.fill();
          }
          cx.lineWidth=.65;
          for(let i=0;i<contourData.length;i+=stride*2){
            if(!visible(contourData,i))continue;
            cx.strokeStyle=paint(contourData,i,.08);cx.beginPath();cx.moveTo(...project(contourData,i));cx.lineTo(...project(contourData,i+stride));cx.stroke();
          }
        }
        for(let i=0;i<data.length;i+=stride*8){
          if(!visible(data,i))continue;
          cx.fillStyle=paint(data,i,.06+data[i+4]*.16);const p=project(data,i);cx.fillRect(...p,.8,.8);
        }
        cx.globalAlpha=1;canvas.dataset.renderer="canvas-hologram";fallbackKey=key;
      }
      survey.details();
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
  const dia=document.querySelector(".dia"), map=document.querySelector("#map");
  mount(dia,canvas=>{const render=cityRenderer(canvas,false);return(t,dt,tilt)=>render(t,dt,dia.closest("#timeline"),tilt);});
  mount(map,canvas=>{const render=cityRenderer(canvas,true);return(t,dt,tilt)=>render(t,dt,map,tilt);});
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
  for(const host of [document.querySelector("#timeline"),map])if(host)changes.observe(host,{attributes:true,attributeFilter:["data-step","data-level","data-rank","data-hover","aria-pressed"],subtree:host===map});
  new ResizeObserver(schedule).observe(document.body);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else{last=0;schedule();}});
  reduce.addEventListener("change",schedule);
})();
