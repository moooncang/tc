/* User-supplied soundtrack. Stream only the selected song; keep SFX independent. */
"use strict";
window.CityMusic=(()=>{
  const tracks=[
    {id:"name-tag",title:"NAME TAG",name:"네임 태그",theme:"메인 주제곡"},
    {id:"commander",title:"COMMANDER",name:"커맨더",theme:"타이런트"},
    {id:"hold-still",title:"HOLD STILL",name:"홀스 스틸",theme:"마더"},
    {id:"ledger",title:"LEDGER",name:"레저",theme:"마몬"},
    {id:"today-star",title:"TODAY STAR",name:"투데이 스타",theme:"판데모니엄"}
  ];
  const root=new URL("music/",document.currentScript.src),dock=document.querySelector(".sound-dock"),panel=dock.querySelector(".sound-panel");
  let selected=0,volume=.20,wanted=true,ctx,slots=[],current=null,pending=null,version=0,state="idle",duckRatio=1,duckTimer=0,bookmarks={},savedAt=0;
  try{
    selected=Math.max(0,tracks.findIndex(t=>t.id===localStorage.getItem("tc-music-track")));
    const v=localStorage.getItem("tc-music-volume");if(v!==null&&Number.isFinite(+v))volume=Math.max(0,Math.min(1,+v));
    wanted=localStorage.getItem("tc-music-muted")!=="1";
    bookmarks=JSON.parse(sessionStorage.getItem("tc-music-positions")||"{}");
    if(!bookmarks||typeof bookmarks!=="object")bookmarks={};
  }catch{}
  dock.classList.add("has-music");
  const button=document.createElement("button");button.type="button";button.className="music-toggle";
  button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 14V5l9-2v9M7 7l9-2"/><ellipse cx="4.5" cy="15" rx="2.5" ry="1.8"/><ellipse cx="13.5" cy="13" rx="2.5" ry="1.8"/></svg><span>MUSIC OFF</span>';
  dock.insertBefore(button,dock.querySelector(".sound-settings"));
  dock.querySelector(".sound-settings").setAttribute("aria-label","음악 및 효과음 설정");
  dock.querySelector(".sound-label").classList.add("sfx-label");
  const section=document.createElement("section");section.className="music-panel";section.setAttribute("aria-label","배경음악");
  section.innerHTML=`<label for="music-volume">음악 <output for="music-volume"></output></label><input id="music-volume" type="range" min="0" max="100" step="5" aria-label="음악 음량"><div class="music-now"><small>SOUNDTRACK</small><b></b><span aria-live="polite"></span></div><div class="music-tracks" role="group" aria-label="곡 선택">${tracks.map((t,i)=>`<button type="button" data-track="${i}" aria-label="${t.name} · ${t.theme}" aria-pressed="false"><span>${t.title}</span><small>${t.theme}</small><i aria-hidden="true"></i></button>`).join("")}</div>`;
  panel.append(section);
  const slider=section.querySelector("input"),output=section.querySelector("output"),title=section.querySelector(".music-now b"),status=section.querySelector(".music-now span"),buttons=[...section.querySelectorAll("[data-track]")];
  function persist(){try{localStorage.setItem("tc-music-track",tracks[selected].id);localStorage.setItem("tc-music-volume",String(volume));localStorage.setItem("tc-music-muted",wanted?"0":"1");}catch{}}
  function bookmark(slot=current){
    if(slot&&slot.index>=0&&Number.isFinite(slot.audio.currentTime))bookmarks[tracks[slot.index].id]=slot.audio.currentTime;
    try{sessionStorage.setItem("tc-music-positions",JSON.stringify(bookmarks));}catch{}
  }
  function render(){
    const audible=!!(wanted&&volume>0&&current&&!current.audio.paused&&ctx?.state==="running"&&!document.hidden),playing=audible&&current.index===selected;
    dock.dataset.musicState=state==="loading"?state:playing?"playing":state;dock.dataset.musicTrack=tracks[selected].id;
    button.setAttribute("aria-pressed",String(audible));button.setAttribute("aria-label",audible?"음악 끄기":"음악 켜기");
    button.querySelector("span").textContent=audible?"MUSIC ON":"MUSIC OFF";
    const sfx=dock.querySelector(".sound-label");sfx.textContent=sfx.textContent.replace("SOUND","SFX");
    slider.value=Math.round(volume*100);slider.setAttribute("aria-valuetext",`${slider.value}%`);output.value=`${slider.value}%`;
    title.textContent=tracks[selected].title;
    status.textContent=state==="loading"?"음악 불러오는 중":state==="error"?"곡을 다시 눌러 재생":playing?`${tracks[selected].theme} · 재생 중`:"클릭해서 재생";
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===selected)));
  }
  function fade(slot,to,seconds=.65){
    if(!slot||!ctx)return;
    const now=ctx.currentTime,param=slot.gain.gain;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);else{param.cancelScheduledValues(now);param.setValueAtTime(param.value,now);}
    param.linearRampToValueAtTime(to,now+seconds);
  }
  function ensure(){
    if(ctx)return true;
    ctx=window.CitySound?.context();if(!ctx){state="error";render();return false;}
    slots=[0,1].map(()=>{
      const audio=document.createElement("audio");audio.preload="none";audio.loop=true;audio.hidden=true;audio.setAttribute("playsinline","");audio.dataset.musicAudio="";document.body.append(audio);
      const gain=ctx.createGain();gain.gain.value=0;ctx.createMediaElementSource(audio).connect(gain);gain.connect(ctx.destination);
      const slot={audio,gain,index:-1,token:0,stopTimer:0};
      audio.addEventListener("timeupdate",()=>{if(slot===current&&performance.now()-savedAt>5000){savedAt=performance.now();bookmark();}});
      return slot;
    });
    ctx.addEventListener("statechange",render);return true;
  }
  async function play(index=selected){
    if(!wanted||volume===0||document.hidden||!ensure())return;
    if(pending&&pending.index===index)return;
    const token=++version;
    // Invoke both play and resume in the gesture, including when SFX is muted.
    ctx.resume().catch(()=>{});
    if(current?.index===index){
      if(pending){pending.token=0;pending.audio.pause();pending=null;}
      try{await current.audio.play();if(token!==version||!wanted)return;fade(current,volume*duckRatio);state="playing";render();}
      catch{state="blocked";render();}return;
    }
    const next=slots.find(s=>s!==current);clearTimeout(next.stopTimer);next.audio.pause();fade(next,0,0);
    next.token=token;next.index=index;pending=next;state="loading";render();
    next.audio.src=new URL(tracks[index].id+".mp3",root).href;
    next.audio.onloadedmetadata=()=>{
      if(next.token!==token)return;
      const at=Number(bookmarks[tracks[index].id]);
      if(Number.isFinite(at)&&at>0&&at<next.audio.duration-.5)next.audio.currentTime=at;
    };
    try{
      await next.audio.play();
      if(token!==version||!wanted||document.hidden){if(next.token===token)next.audio.pause();return;}
      const old=current;bookmark(old);current=next;pending=null;state="playing";
      try{sessionStorage.setItem("tc-music-started","1");}catch{}
      fade(next,volume*duckRatio,1.15);
      if(old){const oldToken=old.token;fade(old,0,.75);old.stopTimer=setTimeout(()=>{if(current!==old&&old.token===oldToken)old.audio.pause();},800);}
      render();
    }catch(e){
      if(token!==version)return;
      pending=null;state=e.name==="NotAllowedError"?"blocked":"error";render();
    }
  }
  function pause(keepPreference=false){
    version++;bookmark();pending=null;clearTimeout(duckTimer);duckRatio=1;
    for(const slot of slots){clearTimeout(slot.stopTimer);fade(slot,0,0);slot.audio.pause();}
    if(!keepPreference){wanted=false;persist();}
    state=document.hidden?"suspended":"paused";render();
  }
  function duck(cue){
    if(!current||current.audio.paused)return;
    const map={navigate:[.72,450],hero:[.65,600],zone:[.58,700],file:[.63,600],"file-step":[.65,500],timeline:[.45,1100],rank:[.40,1300]};
    const item=map[cue];if(!item)return;
    duckRatio=Math.min(duckRatio,item[0]);fade(current,volume*duckRatio,.045);clearTimeout(duckTimer);
    duckTimer=setTimeout(()=>{duckRatio=1;if(wanted&&!current?.audio.paused)fade(current,volume,.55);},item[1]);
  }
  button.addEventListener("click",()=>{
    if(wanted&&(state==="loading"||current&&!current.audio.paused)){pause();return;}
    wanted=true;if(volume===0)volume=.20;persist();play();
  });
  section.querySelector(".music-tracks").addEventListener("click",e=>{
    const b=e.target.closest("[data-track]");if(!b)return;
    selected=Number(b.dataset.track);wanted=true;if(volume===0)volume=.20;persist();play(selected);render();
  });
  slider.addEventListener("input",()=>{
    volume=Number(slider.value)/100;persist();
    if(volume===0)pause(true);else if(current&&!current.audio.paused)fade(current,volume*duckRatio,.08);
    render();
  });
  slider.addEventListener("change",()=>{if(wanted&&volume>0)play();});
  function activate(e){if(!dock.contains(e.target)&&wanted)play();}
  document.addEventListener("pointerdown",activate,{capture:true,passive:true});
  document.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")activate(e);},{capture:true});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause(true);else if(wanted&&current)play();});
  addEventListener("pagehide",()=>pause(true));
  addEventListener("pageshow",e=>{if(e.persisted&&wanted)play();});
  // The entry page has already received the visitor's gesture. Direct visits
  // wait for their first interaction instead of forcing browser autoplay.
  try{if(sessionStorage.getItem("tc-sound-started")==="1"||sessionStorage.getItem("tc-music-started")==="1")play();}catch{}
  render();return {duck};
})();
