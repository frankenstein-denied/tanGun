const extras=document.createElement('style');
extras.textContent=`
.arena{cursor:crosshair}.weapon-view{position:absolute;bottom:42px;left:56%;width:30%;max-width:230px;min-width:90px;height:34%;pointer-events:none;filter:drop-shadow(0 7px 8px #000a);transform:rotate(10deg);transform-origin:bottom center}.weapon-view svg{width:100%;height:100%}.aim-mark{position:absolute;left:50%;top:55%;transform:translate(-50%,-50%);color:#d2f88a;font-size:30px;pointer-events:none}.grenade-mark{position:absolute;width:68px;height:68px;transform:translate(-50%,-50%);border:2px dashed #d2f88a;border-radius:50%;pointer-events:none}.rounds{display:flex;flex-wrap:wrap;gap:3px;margin:8px 0 12px}.rounds i{width:5px;height:13px;background:#d2f88a;border-radius:3px 3px 1px 1px}.rounds .spent{background:#40483a}.lobby-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.lobby-tools textarea{width:100%;min-height:70px;background:#11170f;color:inherit}.roster{padding-left:22px}.roster button{padding:3px 7px;margin:2px 0}.weapon-view.kick{animation:kick .16s}@keyframes kick{50%{translate:0 12px}}.weapon-view.loading{animation:load .65s}@keyframes load{50%{rotate:24deg;translate:0 35px}}
`;
document.head.append(extras);
const arena=document.querySelector('.arena');
arena.insertAdjacentHTML('beforeend','<div class="weapon-view" id="weaponView" aria-hidden="true"></div><div class="aim-mark" aria-hidden="true">·</div><div id="grenadeMark" class="grenade-mark" hidden></div>');
el('ammo').insertAdjacentHTML('afterend','<div id="rounds" class="rounds" aria-label="Magazine round count"></div>');
el('frag').insertAdjacentHTML('beforebegin','<button id="throw" hidden>Throw</button><button id="cancelThrow" hidden>Cancel aim</button>');
const silhouettes={
  Pistol:'M40 22H70V61L67 73L76 113H54L45 77H36V47Z',
  Revolver:'M48 9H63V45L74 54V76L65 85L74 115H48L42 80L36 72V52L48 45Z',
  Shotgun:'M46 3H66V49L73 60V81L67 86L77 119H50L43 85L38 78V49H46Z',
  Rifle:'M49 0H64V29H71V69L76 78H66L69 92H57L71 119H43L42 84L35 73V44H42V30H49Z'
};
let audioContext;
function sound(kind){
  try{
    audioContext??=new AudioContext();
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    const oscillator=audioContext.createOscillator(), gain=audioContext.createGain(), now=audioContext.currentTime;
    const presets={Pistol:[235,95,.12],Revolver:[155,48,.20],Shotgun:[105,34,.24],Rifle:[180,68,.10],reload:[420,215,.16],switch:[280,410,.09],throw:[470,210,.13],frag:[85,25,.27],stun:[850,360,.27]};
    const [from,to,duration]=presets[kind];
    oscillator.type=['frag','Shotgun','Revolver'].includes(kind)?'triangle':'square';
    oscillator.frequency.setValueAtTime(from,now);oscillator.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(.065,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(now);oscillator.stop(now+duration);
  }catch{}
}
const oldDraw=draw;
draw=function(){
  oldDraw();
  const name=weapon(), view=el('weaponView');
  if(view.dataset.weapon!==name){
    view.dataset.weapon=name;
    view.innerHTML='<svg viewBox="0 0 110 120"><path d="'+silhouettes[name]+'" fill="#35423d" stroke="#a6b5a4" stroke-width="2"/><path d="M53 32H61V73H53Z" fill="#121916"/><path d="M51 92L69 112H53Z" fill="#718073"/></svg>';
  }
  el('rounds').replaceChildren(...Array.from({length:guns[name][1]},(_,index)=>{
    const round=document.createElement('i');if(index>=magazine[name])round.className='spent';return round;
  }));
};
const originalSlot=setSlot;
setSlot=function(value){originalSlot(value);sound('switch');};
const reloadControl=el('reload').onclick;
el('reload').onclick=function(){
  if(!reloading&&magazine[weapon()]<guns[weapon()][1]){
    sound('reload');animateWeapon('loading');
  }
  reloadControl();
};
function animateWeapon(className){
  const view=el('weaponView');view.classList.remove(className);void view.offsetWidth;view.classList.add(className);
}
let grenade=null, aimPoint=null;
function aimGrenade(kind){
  grenade=kind;aimPoint={x:.5,y:.55};showGrenadeAim();status('Aim the '+kind+' on the arena, then tap Throw.');
}
function showGrenadeAim(){
  el('throw').hidden=!grenade;el('cancelThrow').hidden=!grenade;el('grenadeMark').hidden=!grenade;
  if(!grenade)return;
  el('grenadeMark').style.left=aimPoint.x*100+'%';el('grenadeMark').style.top=aimPoint.y*100+'%';
}
function cancelAim(){grenade=null;showGrenadeAim();}
arena.addEventListener('pointerdown',event=>{
  if(!grenade||event.target.closest('button'))return;
  const box=arena.getBoundingClientRect();
  aimPoint={x:(event.clientX-box.left)/box.width,y:(event.clientY-box.top)/box.height};showGrenadeAim();
});
el('frag').onclick=()=>aimGrenade('frag');el('stun').onclick=()=>aimGrenade('stun');el('cancelThrow').onclick=cancelAim;
el('throw').onclick=()=>{
  if(!grenade)return;
  const kind=grenade, point=aimPoint;
  el(kind).disabled=true;el(kind).textContent=(kind==='frag'?'Frag':'Stun')+' ×0';
  cancelAim();sound('throw');status('Grenade thrown.');
  if(roomStarted){sendAction({type:kind,point});return;}
  setTimeout(()=>{
    sound(kind);
    if(Math.hypot(point.x-.5,point.y-.55)>.2||!hp){status('Grenade missed.');return;}
    if(kind==='frag'){damage(30);status('Frag hit for 30.');}
    else{stunnedUntil=Date.now()+4000;draw();status('Practice target stunned for 4 seconds.');setTimeout(draw,4000);}
  },kind==='frag'?2000:1000);
};
const practiceFire=fire;
fire=function(){
  if(grenade)return;
  if(roomStarted){
    const name=weapon(), [,,interval]=guns[name];
    if(reloading||Date.now()-lastShot<interval||!magazine[name]||!selectedTarget)return;
    if(localBlocked()){status('You cannot fire right now.');return;} if(players[selectedTarget] && protectedTeam(players[selfId],players[selectedTarget])){status('Friendly fire is disabled.');return;}
    magazine[name]--;lastShot=Date.now();draw();sound(name);animateWeapon('kick');sendAction({type:'shot',weapon:name,target:selectedTarget});return;
  }
  const name=weapon(), before=magazine[name];practiceFire();
  if(magazine[name]<before){sound(name);animateWeapon('kick');}
};
const roomPanel=document.querySelector('.rooms');
roomPanel.innerHTML='<div class="lobby-tools"><button id="host">Host on this device</button><button id="guest">Join as guest</button><input id="playerName" placeholder="Player name" maxlength="20" aria-label="Player name"><select id="team" aria-label="Team"><option value="">No team</option><option>Green</option><option>Orange</option></select><button id="invite" hidden>Make guest invite</button><button id="pair" hidden>Use pairing text</button><button id="start" hidden>Start match</button><textarea id="pairing" aria-label="Pairing text" placeholder="Paste pairing text here" hidden></textarea></div><p class="muted" id="room" role="status">For LAN testing, open the mockup on each device first. Exchange the invite and reply text for each guest.</p><ul id="roster" class="roster"></ul>';
let mode='', roomStarted=false, selectedTarget='', selfId='host', players={}, guestLink, pending;
const links=new Map();
let nextPeer=0;
const roomMessage=message=>el('room').textContent=message;
function profile(){return {name:el('playerName').value.trim().slice(0,20)||'Player',team:el('team').value};}
function player(info,index){
  return {...info,hp:100,stunUntil:0,stunned:false,x:.2+index%5*.15,y:index<5?.43:.68};
}
function send(channel,message){if(channel?.readyState==='open')channel.send(JSON.stringify(message));}
function roster(){
  el('roster').replaceChildren(...Object.entries(players).map(([id,p])=>{
    const item=document.createElement('li'), button=document.createElement('button');
    button.textContent=p.name+' · '+(p.team||'No team')+' · '+p.hp+' HP'+(p.stunned?' · Stunned':'');
    button.disabled=!roomStarted||id===selfId||!p.hp;
    if(selectedTarget===id)button.setAttribute('aria-pressed','true');
    button.onclick=()=>{selectedTarget=id;roster();status('Aiming at '+p.name+'.');};
    item.append(button);return item;
  }));
  el('start').disabled=Object.keys(players).length<2||roomStarted;
  el('invite').disabled=Boolean(pending)||Object.keys(players).length>=10||roomStarted;
  el('team').disabled=roomStarted;
}
function sync(){
  const visible=Object.fromEntries(Object.entries(players).map(([id,p])=>[id,{...p,stunned:p.stunUntil>Date.now()}]));
  for(const peer of links.values())send(peer.channel,{type:'state',players:visible,started:roomStarted});
  players=visible;roster();
}
function localBlocked(){return !players[selfId]?.hp||players[selfId]?.stunned;}
function protectedTeam(a,b){return Boolean(a.team&&a.team===b.team);}
function sendAction(action){if(mode==='host')resolveAction('host',action);else send(guestLink?.channel,action);}
function resolveAction(id,action){
  const source=players[id];if(!roomStarted||!source?.hp)return;
  if(action.type==='shot'){
    const target=players[action.target];const stats=guns[action.weapon];
    if(source.stunUntil>Date.now()||!target?.hp||!stats||id===action.target)return;
    if(protectedTeam(source,target)){status('Friendly fire is disabled.');return;}
    target.hp=Math.max(0,target.hp-stats[0]);sync();return;
  }
  if(!['frag','stun'].includes(action.type)||!action.point||!Number.isFinite(action.point.x)||!Number.isFinite(action.point.y))return;
  const used=source.used??(source.used={});if(used[action.type])return;used[action.type]=true;
  setTimeout(()=>{
    for(const [targetId,target] of Object.entries(players)){
      if(targetId===id||!target.hp||protectedTeam(source,target)||Math.hypot(target.x-action.point.x,target.y-action.point.y)>.2)continue;
      if(action.type==='frag')target.hp=Math.max(0,target.hp-30);else target.stunUntil=Date.now()+4000;
    }
    sync();if(action.type==='stun')setTimeout(sync,4000);
  },action.type==='frag'?2000:1000);
}
function attach(peer,id){
  peer.channel.onopen=()=>{
    if(mode==='host'){
      if(pending===peer)pending=null;
      if(roomStarted||Object.keys(players).length>=10){peer.pc.close();roster();return;}
      links.set(id,peer);players[id]=player({name:'Guest',team:''},Object.keys(players).length);
      send(peer.channel,{type:'welcome',id});sync();roomMessage('Guest connected. Host can start with 2–10 players.');
    }else{
      send(peer.channel,{type:'profile',...profile()});roomMessage('Connected. Choose a team and wait for the host.');
    }
    el('pairing').hidden=true;el('pair').hidden=true;
  };
  peer.channel.onmessage=event=>{
    let message;try{message=JSON.parse(event.data);}catch{return;}
    if(!message||typeof message!=='object')return;
    if(mode==='host'){
      if(message.type==='profile'&&!roomStarted&&players[id]){
        players[id].name=typeof message.name==='string'?message.name.slice(0,20)||'Guest':'Guest';
        players[id].team=['Green','Orange'].includes(message.team)?message.team:'';sync();
      }else resolveAction(id,message);
    }else if(message.type==='welcome'){selfId=message.id;}
    else if(message.type==='state'){players=message.players;roomStarted=message.started;roster();}
  };
  peer.channel.onclose=()=>{
    if(mode==='host'){links.delete(id);delete players[id];sync();}
    else{roomStarted=false;players={};roster();roomMessage('Host disconnected. Reload to join another room.');}
  };
}
function localDescription(pc){
  return new Promise(resolve=>{
    if(pc.iceGatheringState==='complete'){resolve(pc.localDescription);return;}
    const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve(pc.localDescription);};
    const check=()=>{if(pc.iceGatheringState==='complete')done();};
    const timer=setTimeout(done,4000);pc.addEventListener('icegatheringstatechange',check);
  });
}
function setupLobby(role){
  mode=role;el('host').disabled=true;el('guest').disabled=true;
  if(role==='host'){players.host=player(profile(),0);el('invite').hidden=false;el('start').hidden=false;roomMessage('Make an invite for the first guest.');roster();}
  else{el('pair').hidden=false;el('pairing').hidden=false;roomMessage('Paste the host invite, then share the generated reply with the host.');}
}
el('host').onclick=()=>setupLobby('host');el('guest').onclick=()=>setupLobby('guest');
el('invite').onclick=async()=>{
  const pc=new RTCPeerConnection({iceServers:[]}); const id='guest-'+(++nextPeer);
  pending={pc,channel:pc.createDataChannel('tanGun')};attach(pending,id);roster();
  try{
    await pc.setLocalDescription(await pc.createOffer());
    el('pairing').value=JSON.stringify(await localDescription(pc));el('pairing').hidden=false;el('pair').hidden=false;
    roomMessage('Share this invite with the guest. Replace it with their reply and tap Use pairing text.');
  }catch{pc.close();pending=null;roster();roomMessage('Could not create the invite.');}
};
el('pair').onclick=async()=>{
  try{
    const description=JSON.parse(el('pairing').value);
    if(mode==='host'){if(!pending||description.type!=='answer')throw Error();await pending.pc.setRemoteDescription(description);roomMessage('Connecting to guest…');}
    else{
      if(description.type!=='offer')throw Error();
      const pc=new RTCPeerConnection({iceServers:[]});
      guestLink={pc};pc.ondatachannel=event=>{guestLink.channel=event.channel;attach(guestLink);};
      await pc.setRemoteDescription(description);await pc.setLocalDescription(await pc.createAnswer());
      el('pairing').value=JSON.stringify(await localDescription(pc));roomMessage('Share this reply with the host.');
    }
  }catch{roomMessage('That pairing text could not be used. Check that the full invite or reply was pasted.');}
};
function updateProfile(){
  if(mode==='host'&&!roomStarted){Object.assign(players.host,profile());sync();}
  if(mode==='guest'&&!roomStarted)send(guestLink?.channel,{type:'profile',...profile()});
}
el('team').onchange=updateProfile;el('playerName').onchange=updateProfile;
el('start').onclick=()=>{if(Object.keys(players).length>=2){roomStarted=true;sync();roomMessage('Match started. Pick an opponent from the roster to aim.');}};
draw();

