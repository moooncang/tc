/* THE CITY sound design. CC0 sources and edits: audio/CREDITS.md. */
"use strict";
window.CitySound = (() => {
  const files={tick:"tick-001",click:"click-001",select:"select-002",open:"open-001",close:"close-001",scan:"scroll-003",confirm:"confirmation-002",glitch:"glitch-002",signal:"computer-noise-000",energy:"force-field-000",impact:"low-frequency-explosion-000",metal:"impact-metal-004",off:"door-close-000",room:"space-engine-low-000"};
  const introFiles={voiceA:"ai-phoneme-a.wav",voiceB:"ai-phoneme-b.wav",voiceC:"ai-phoneme-c.wav",link:"ai-link.wav",breach:"intrusion-hit.wav",alarm:"intrusion-escalation.wav",fracture:"intrusion-stamp.wav",sever:"system-sever.wav"};
  Object.assign(files,introFiles);
  const root=new URL("audio/",document.currentScript.src),buffers=new Map(),levels=new Map(),active=new Set(),last=new Map();
  let ctx,master,loading,resuming,room,scene=null,epoch=0,activated=false,muted=false,volume=.55,unsupported=false;
  try{muted=localStorage.getItem("tc-sound-muted")==="1";const saved=localStorage.getItem("tc-sound-volume");if(saved!==null&&Number.isFinite(+saved))volume=Math.max(0,Math.min(1,+saved));}catch{}
  const dock=document.createElement("div");dock.className="sound-dock";dock.dataset.soundControl="";
  dock.innerHTML=`<button type="button" class="sound-toggle" aria-label="효과음 켜기" aria-pressed="false"><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sound-label">SOUND OFF</span></button><button type="button" class="sound-settings" aria-label="음량 설정" aria-expanded="false" aria-controls="sound-panel"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3v14M10 3v14M16 3v14M1 7h6M7 13h6M13 6h6"/></svg></button><div id="sound-panel" class="sound-panel" hidden><label for="sound-volume">효과음 <output for="sound-volume"></output></label><input id="sound-volume" type="range" min="0" max="100" step="5" aria-label="효과음 음량"></div>`;
  document.body.append(dock);
  const toggle=dock.querySelector(".sound-toggle"),label=dock.querySelector(".sound-label"),settings=dock.querySelector(".sound-settings"),panel=dock.querySelector(".sound-panel"),slider=dock.querySelector("input"),output=dock.querySelector("output");
  function render(){
    const on=!muted&&volume>0&&ctx?.state==="running";
    dock.dataset.audioState=unsupported?"unavailable":muted||volume===0?"muted":ctx?.state||"locked";
    dock.dataset.audioLoaded=String(buffers.size);
    toggle.setAttribute("aria-pressed",String(!!on));toggle.setAttribute("aria-label",on?"효과음 끄기":"효과음 켜기");
    const prefix=dock.classList.contains("has-music")?"SFX":"SOUND";
    toggle.disabled=unsupported;label.textContent=unsupported?`${prefix} N/A`:on?`${prefix} ON`:`${prefix} OFF`;
    slider.value=Math.round(volume*100);slider.setAttribute("aria-valuetext",`${slider.value}%`);output.value=`${slider.value}%`;
  }
  function persist(){try{localStorage.setItem("tc-sound-muted",muted?"1":"0");localStorage.setItem("tc-sound-volume",String(volume));}catch{}}
  // Fetch lightweight local samples in advance; decoding and playback require a gesture.
  const raw=Object.entries(files).map(async([name,file])=>{
    try{const r=await fetch(new URL(file.includes(".")?file:file+".m4a",root));if(!r.ok)throw Error(String(r.status));return [name,await r.arrayBuffer()];}
    catch(e){console.warn("Sound unavailable:",file,e.message);return null;}
  });
  function setup(){
    if(ctx)return true;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){unsupported=true;render();return false;}
    try{
      ctx=new Audio();master=ctx.createGain();master.gain.value=muted?0:volume;
      const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.16;
      master.connect(limiter);limiter.connect(ctx.destination);
      ctx.addEventListener("statechange",()=>{render();if(ctx.state==="running")startRoom();});
      const decoding=raw.map(async pending=>{
        const item=await pending;if(!item)return;
        try{
          const [name,data]=item,buffer=await ctx.decodeAudioData(data);let peak=0;
          for(let c=0;c<buffer.numberOfChannels;c++){const samples=buffer.getChannelData(c);for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]));}
          buffers.set(name,buffer);levels.set(name,Math.min(2,.78/Math.max(peak,.01)));
          dock.dataset.audioLoaded=String(buffers.size);
        }catch(e){console.warn("Sound decode unavailable:",item[0],e.message);}
      });
      const keys=Object.keys(files);
      loading=Promise.all(decoding.filter((_,i)=>keys[i] in introFiles)).then(()=>{render();startRoom();});
      return true;
    }catch{unsupported=true;render();return false;}
  }
  function unlock(){
    if(muted||volume===0||document.hidden||!setup())return Promise.resolve();
    activated=true;
    // resume() is called synchronously in the user gesture, including on mobile.
    resuming=ctx.resume().then(()=>{if(ctx.state==="running"){try{sessionStorage.setItem("tc-sound-started","1");}catch{}}render();startRoom();}).catch(()=>render());
    return resuming;
  }
  function prepareIntro(){
    unlock();
    if(!ctx||muted||volume===0)return Promise.resolve();
    // Prepare before starting the visual timeline, never queue old glyphs until
    // every download finishes. Slow or unavailable audio cannot block entry.
    return new Promise(resolve=>{const timer=setTimeout(resolve,1800);Promise.all([loading,resuming]).then(()=>{clearTimeout(timer);resolve();});});
  }
  function stopVoice(v,fade=.035){
    if(v.stopped)return;v.stopped=true;
    const now=ctx.currentTime;
    if(v.gain.gain.cancelAndHoldAtTime)v.gain.gain.cancelAndHoldAtTime(now);else v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0,now,.008);try{v.source.stop(now+fade);}catch{}
    if(room===v)room=null;
  }
  function stopGroup(group){for(const v of active)if(v.group===group)stopVoice(v);}
  function silence(){epoch++;for(const v of active)stopVoice(v);room=null;}
  function sample(name,{gain=.15,rate=1,pan=0,duration,offset=0,lowpass=7000,attack=.006,release=.12,delay=0,loop=false,group="ui"}={}){
    const buffer=buffers.get(name);
    if(!buffer||muted||volume===0||document.hidden||ctx?.state!=="running")return;
    if(active.size>=14){const oldest=[...active].find(v=>v.group!=="room"&&!v.stopped);if(oldest)stopVoice(oldest);}
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),panner=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
    source.buffer=buffer;source.playbackRate.value=rate;source.loop=loop;filter.type="lowpass";filter.frequency.value=lowpass;
    if(panner.pan)panner.pan.value=pan;
    source.connect(filter);filter.connect(panner);panner.connect(amp);amp.connect(master);
    const now=ctx.currentTime+delay,at=Math.max(0,Math.min(offset,buffer.duration-.005)),len=Math.max(.01,Math.min(duration??Infinity,(buffer.duration-at)/rate));
    const level=gain*levels.get(name),rise=Math.min(attack,len*.3),fall=Math.min(release,len*.4);
    amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(level,now+rise);
    if(!loop){amp.gain.setValueAtTime(level,now+Math.max(rise,len-fall));amp.gain.linearRampToValueAtTime(0,now+len);}
    const v={source,gain:amp,group,stopped:false};active.add(v);
    source.onended=()=>{active.delete(v);if(room===v)room=null;source.disconnect();filter.disconnect();panner.disconnect();amp.disconnect();};
    source.start(now,at);if(!loop)source.stop(now+len+.01);return v;
  }
  function startRoom(){if(scene!=="intro"||room||!activated)return;room=sample("room",{gain:.035,rate:.72,lowpass:330,attack:1.4,loop:true,group:"room"});}
  function ambience(next){scene=next;if(next!=="intro")stopGroup("room");else startRoom();}
  const spacing={hover:140,text:48,interference:600,hero:230,zone:160,rank:100,timeline:500,file:160,"file-step":140,close:120};
  async function cue(name,o={}){
    if(!activated||muted||volume===0||document.hidden||!ctx)return;
    const requested=performance.now(),mark=epoch,key=name==="text"?"speech":name;
    if(requested-(last.get(key)??-Infinity)<(spacing[name]??85))return;last.set(key,requested);
    if(ctx.state!=="running")await resuming;
    if(mark!==epoch||muted||volume===0||document.hidden||ctx.state!=="running"||performance.now()-requested>120)return;
    dock.dataset.audioCue=name;
    window.CityMusic?.duck(name);
    const pan=Math.max(-.35,Math.min(.35,o.pan||0));
    const play=(id,options={})=>sample(id,{pan,...options});
    switch(name){
      case "hover":play("tick",{gain:.033,rate:1.18,lowpass:3600,duration:.065,group:"hover"});break;
      case "click":play("click",{gain:.16,lowpass:5200});break;
      case "select":case "sort":case "mode":stopGroup("ui");play(name==="mode"?"confirm":"select",{gain:name==="mode"?.16:.14,rate:name==="sort"?.82:1,lowpass:5200});break;
      case "navigate":stopGroup("ui");play("scan",{gain:.09,rate:1.35,duration:.26,lowpass:3800});play("select",{gain:.10,delay:.025});break;
      case "connect":stopGroup("intro");play("link",{gain:.30,lowpass:4700,attack:.02,group:"intro"});break;
      case "line":stopGroup("speech");last.delete("speech");break;
      case "text":{
        const i=o.index||0,code=(o.char||"a").charCodeAt(0),end=/[.,!?]/.test(o.char||"");
        if(o.char===" ")break;
        const syllable=["voiceA","voiceB","voiceC"][(code+i+(o.line||0))%3];
        const rate=(end?.80:1)+(code%7-3)*.035+(o.line||0)*.018;
        play(syllable,{gain:o.corrupt?.32:o.word?.48:.36,rate:o.corrupt?rate*.76:rate,lowpass:o.corrupt?3000:5600,attack:.004,release:.018,group:"speech"});
        if(o.corrupt&&i%4===0)play("fracture",{gain:.12,offset:.04,duration:.07,rate:1.3,lowpass:6700,group:"speech"});
        break;
      }
      case "interference":play("fracture",{gain:.095,offset:.03,duration:.09,rate:.92,lowpass:4800,group:"speech"});break;
      case "hack":{
        ambience(null);stopGroup("speech");stopGroup("intro");
        play("breach",{gain:.45,lowpass:6200,group:"intro"});
        play("alarm",{gain:.77,rate:3.4/(o.duration||3.4),lowpass:7200,release:.025,group:"intro"});break;
      }
      case "stamp":{const i=o.index||0;play("fracture",{gain:.25+i*.035,rate:[.80,1.12,.94,1.30][i],lowpass:5800,group:"intro"});break;}
      case "off":scene=null;silence();play("sever",{gain:.39,lowpass:4900,release:.08,group:"intro"});break;
      case "defeat":play("impact",{gain:.29,rate:.58,lowpass:800,group:"intro"});break;
      case "hero":stopGroup("hero");play("energy",{gain:.09,rate:[.78,.94,.86,1.14][o.index||0],duration:.45,lowpass:3400,group:"hero"});break;
      case "timeline":{
        stopGroup("scene");const i=o.index||0;
        play(i===2?"impact":i===3?"metal":"scan",{gain:i===2?.23:.12,rate:i===1?.78:i===2?.7:1,duration:i===2?1.4:.65,lowpass:i===2?1300:4200,group:"scene"});
        if(i!==2)play("energy",{gain:.075,rate:.82+i*.08,duration:.6,delay:.08,group:"scene"});break;
      }
      case "zone":{
        stopGroup("zone");const rates={citadel:.72,factory:.93,carnival:1.23,mile:1.05,zero:.64,under:.60,east:.83},r=rates[o.id]||1;
        play("scan",{gain:.13,rate:r,duration:.48,lowpass:o.id==="under"?1600:4600,group:"zone"});
        play(o.id==="factory"?"signal":o.id==="mile"||o.id==="carnival"?"confirm":"energy",{gain:.09,rate:r,duration:.50,lowpass:3600,delay:.035,group:"zone"});break;
      }
      case "file":case "file-step":stopGroup("file");play("open",{gain:.19,rate:name==="file"?.86:1.12,lowpass:5500,group:"file"});play("signal",{gain:.04,offset:.2,duration:.25,rate:1.3,group:"file"});break;
      case "close":stopGroup("file");play("close",{gain:.16,rate:.9,lowpass:4700,group:"file"});break;
      case "image":stopGroup("image");play("scan",{gain:.10,rate:1.45,duration:.24,lowpass:4200,group:"image"});break;
      case "expand":play(o.open?"open":"close",{gain:.12,rate:1.3,duration:.20,lowpass:4400});break;
      case "rank":{
        stopGroup("rank");const i=Math.max(0,Math.min(4,o.index||0));
        play("select",{gain:.12,rate:.8+i*.13,group:"rank"});
        play("energy",{gain:.11+i*.025,rate:1.3-i*.12,duration:.35+i*.18,lowpass:3800+i*350,group:"rank"});
        if(i>=2)play("impact",{gain:.065+i*.035,rate:1.1-i*.11,lowpass:850+i*150,duration:.35+i*.20,delay:.045,group:"rank"});break;
      }
    }
  }
  function closePanel(){panel.hidden=true;settings.setAttribute("aria-expanded","false");}
  function attach(host){closePanel();host.append(dock);}
  toggle.addEventListener("click",async()=>{
    if(!muted&&volume>0&&ctx?.state==="running"){muted=true;silence();master.gain.setTargetAtTime(0,ctx.currentTime,.01);}
    else{muted=false;if(volume===0)volume=.55;if(setup()){master.gain.setTargetAtTime(volume,ctx.currentTime,.02);await unlock();cue("select");}}
    persist();render();
  });
  settings.addEventListener("click",()=>{panel.hidden=!panel.hidden;settings.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)slider.focus();});
  slider.addEventListener("input",()=>{volume=Number(slider.value)/100;if(master)master.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.02);if(volume===0)silence();persist();render();});
  slider.addEventListener("change",()=>{if(!muted){unlock();cue("click");}});
  dock.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){e.preventDefault();e.stopPropagation();closePanel();settings.focus();}});
  document.addEventListener("pointerdown",e=>{if(!dock.contains(e.target)){closePanel();unlock();}},{capture:true,passive:true});
  document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&!dock.contains(e.target))unlock();},{capture:true});
  // Only intentional navigation and discrete controls receive hover sounds.
  document.addEventListener("pointerover",e=>{
    if(e.pointerType!=="mouse"||dock.contains(e.target))return;
    const b=e.target.closest?.("#nav a,.card,.who,.zone,.tab,.mode,.acc-h,.row");
    if(b&&!b.contains(e.relatedTarget))cue("hover");
  });
  document.addEventListener("click",e=>{if(e.target.closest?.('#nav a'))cue("navigate");});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){silence();ctx?.suspend().catch(()=>{});}else if(activated&&!muted)unlock();
  });
  addEventListener("pagehide",()=>{scene=null;silence();ctx?.suspend().catch(()=>{});});
  addEventListener("pageshow",e=>{if(e.persisted&&activated&&!muted)unlock();});
  // A same-origin transition can retain playback permission; otherwise a genuine
  // gesture resumes it. The control always reflects the actual AudioContext state.
  try{if(!muted&&sessionStorage.getItem("tc-sound-started")==="1")unlock();}catch{}
  render();return {unlock,prepareIntro,cue,ambience,silence,attach,context:()=>setup()?ctx:null};
})();
