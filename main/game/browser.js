import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { encodePairing, decodePairing } from './pairing.mjs';

const el=id=>document.getElementById(id);
const guns={Pistol:[10,12,250,1200,3],Revolver:[25,6,600,1800,13],Shotgun:[50,4,850,2400,16],Rifle:[10,45,125,2000,0]};
const magazine=Object.fromEntries(Object.entries(guns).map(([name,stats])=>[name,stats[1]]));
let slot='primary',auto=false,lastShot=0,reloading=false,trigger,stream;
const weapon=()=>el(slot).value;
const status=msg=>el('status').textContent=msg;
const ctx=el('map').getContext('2d');
function draw(){
  const name=weapon();
  el('ammo').textContent=name+' · '+magazine[name]+' / '+guns[name][1];
  el('slot').textContent='Switch weapon';
  if(equippedGrenade)el('ammo').textContent=(players[selfId]?.grenade==='stun'?'Stun':'Frag')+' · 1';
  el('auto').hidden=name!=='Rifle'; el('auto').textContent='Auto: '+(auto?'on':'off');
  ctx.clearRect(0,0,110,86);ctx.strokeStyle='#617257';ctx.strokeRect(6,6,98,73);ctx.strokeRect(48,19,36,12);
  ctx.fillStyle='#d2f88a';ctx.beginPath();ctx.moveTo(29,50);ctx.lineTo(23,66);ctx.lineTo(35,66);ctx.fill();
  if(roomStarted)for(const [id,p] of Object.entries(players)){if(id===selfId||!p.hp)continue;ctx.fillStyle=players[selfId]&&protectedTeam(players[selfId],p)?'#a6d79a':'#f7a78c';ctx.beginPath();ctx.arc(p.x*110,p.y*86,4,0,Math.PI*2);ctx.fill();}
}
let fire;
function release(){clearInterval(trigger);trigger=undefined;}
el('fire').onclick=()=>{if(!auto||weapon()!=='Rifle')fire();};
el('fire').onkeydown=event=>{if(auto&&weapon()==='Rifle'&&(event.key===' '||event.key==='Enter')){event.preventDefault();if(!event.repeat){fire();trigger=setInterval(fire,125);}}};
el('fire').onkeyup=release;
el('fire').onpointerdown=event=>{if(auto&&weapon()==='Rifle'){el('fire').setPointerCapture(event.pointerId);fire();trigger=setInterval(fire,125);}};
el('fire').onpointerup=release;el('fire').onpointercancel=release;el('fire').onblur=release;
document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
el('reload').onclick=()=>{const name=weapon();if(reloading||magazine[name]===guns[name][1])return;release();reloading=true;el('reload').disabled=true;status('Reloading '+name+'…');setTimeout(()=>{magazine[name]=guns[name][1];reloading=false;el('reload').disabled=false;status(name+' ready.');draw();},guns[name][3]);};
function setSlot(value){release();slot=value;draw();}
el('slot').onclick=()=>setSlot(slot==='primary'?'secondary':'primary');
el('primary').onchange=()=>setSlot('primary');el('secondary').onchange=()=>setSlot('secondary');
el('auto').onclick=()=>{release();auto=!auto;draw();};
function stopCamera() {
  stream?.getTracks().forEach(track => track.stop());
  stream = undefined;
  el('camera').srcObject = null;
  el('camera').hidden = true;
  el('cam').hidden = false;
}

async function openCamera() {
  if (el('cam').disabled || stream) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    el('cam').hidden = false;
    status('Camera requires HTTPS or localhost.');
    return;
  }
  el('cam').disabled = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    el('camera').srcObject = stream;
    el('camera').hidden = false;
    if(roomStarted)void el('camera').play().catch(()=>{});
    el('cam').hidden = true;
    status('Camera active.');
  } catch {
    el('cam').hidden = false;
    status('Tap Enable camera to retry.');
  } finally {
    el('cam').disabled = false;
  }
}

el('cam').onclick = () => void openCamera();
window.addEventListener('pagehide', stopCamera);
window.addEventListener('pageshow', event => {
  if (event.persisted) void openCamera();
});
const extras=document.createElement('style');
extras.textContent=`
.arena{cursor:crosshair}.weapon-view{position:absolute;bottom:42px;left:56%;width:30%;max-width:230px;min-width:90px;height:34%;pointer-events:none;filter:drop-shadow(0 7px 8px #000a);transform:rotate(10deg);transform-origin:bottom center}.weapon-view svg{width:100%;height:100%}.aim-mark{position:absolute;left:50%;top:55%;transform:translate(-50%,-50%);color:#d2f88a;font-size:30px;pointer-events:none}.grenade-mark{position:absolute;width:68px;height:68px;transform:translate(-50%,-50%);border:2px dashed #d2f88a;border-radius:50%;pointer-events:none}.rounds{display:flex;flex-wrap:wrap;gap:3px;margin:8px 0 12px}.rounds i{width:5px;height:13px;background:#d2f88a;border-radius:3px 3px 1px 1px}.rounds .spent{background:#40483a}.lobby-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.lobby-tools textarea{width:100%;min-height:70px;background:#11170f;color:inherit}.roster{padding-left:22px}.roster button{padding:3px 7px;margin:2px 0}.weapon-view.kick{animation:kick .16s}@keyframes kick{50%{translate:0 12px}}.weapon-view.loading{animation:load .65s}@keyframes load{50%{rotate:24deg;translate:0 35px}}
`;
document.head.append(extras);
const arena=document.querySelector('.arena');
arena.insertAdjacentHTML('beforeend','<div class="weapon-view" id="weaponView" aria-hidden="true"></div><div class="aim-mark" aria-hidden="true">·</div>');
document.querySelector('.magazine-readout').prepend(el('weaponView'));
el('ammo').insertAdjacentHTML('afterend','<div id="rounds" class="rounds" aria-label="Magazine round count"></div>');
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
let mode='', roomStarted=false,  selfId='host', players={}, guestLink;
const links=new Map();
const roomMessage=message=>el('room').textContent=message;
function player(info,index){
  return {...info,hp:100,stunUntil:0,stunned:false,marker:Array.from(crypto.getRandomValues(new Uint8Array(7)),byte=>byte.toString(16).padStart(2,'0')).join(''),position:index,x:.19+index%5*.155,y:.30+Math.floor(index/5)*.21};
}
function send(channel,message){if(channel?.readyState==='open')channel.send(JSON.stringify(message));}
function roster(){
  el('roster').replaceChildren(...Object.entries(players).map(([id,p])=>{
    const item=document.createElement('li');
    const teamIndex=teams.indexOf(p.team);
    if(teamIndex>=0)item.style.borderInlineStart='4px solid '+teamColors[teamIndex];
    item.textContent=p.name+(id==='host'?' (Host)':'')+' · '+(p.team||'No team')+' · '+p.primary+' / '+p.secondary+' · '+p.grenade;
    item.append(healthBar(p));
    return item;
  }));
  el('playerCount').textContent=Object.keys(players).length+'/15 players';
  el('start').disabled=Object.keys(players).length<2||roomStarted;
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
    if(![source.primary,source.secondary].includes(action.weapon)||protectedTeam(source,target))return;
    target.hp=Math.max(0,target.hp-stats[0]);sync();
    if(id==='host')showConfirmedHit(action.target);else send(links.get(id)?.channel,{type:'hit',target:action.target});
    return;
  }
  if(action.type!==source.grenade||source.usedGrenade)return;
  const target=players[action.target];
  if(!target?.hp||id===action.target||protectedTeam(source,target))return;
  source.usedGrenade=true;
  setTimeout(()=>{
    if(players[action.target]?.hp&&players[action.target].marker===target.marker){
      const current=players[action.target];
      if(action.type==='frag')current.hp=Math.max(0,current.hp-30);
      else current.stunUntil=Date.now()+4000;
      sync();
      if(id==='host')showConfirmedHit(action.target);else send(links.get(id)?.channel,{type:'hit',target:action.target});
      if(action.type==='stun')setTimeout(sync,4000);
    }
  },action.type==='frag'?2000:1000);
}
function attach(peer,id){
  peer.channel.onopen=()=>{
    if(mode==='host'){
      connecting.delete(id);
      if(roomStarted||Object.keys(players).length>=15){peer.pc.close();return;}
      const occupied=new Set(Object.values(players).map(player=>player.position));
      const position=Array.from({length:15},(_,index)=>index).find(index=>!occupied.has(index));
      links.set(id,peer);players[id]=player(normalizeProfile({}),position);
      send(peer.channel,{type:'welcome',id});sync();roomMessage('Choose your loadout, then start when ready.');
    }else send(peer.channel,{type:'profile',...profile()});
    send(peer.channel,{type:'ping',at:performance.now()});
  };
  peer.channel.onmessage=event=>{
    let message;try{message=JSON.parse(event.data);}catch{return;}
    if(!message||typeof message!=='object'||latency(peer,message))return;
    if(mode==='host'){
      if(message.type==='profile'&&!roomStarted&&players[id]){
        Object.assign(players[id],normalizeProfile(message));sync();
      }else resolveAction(id,message);
    }else if(message.type==='welcome'){selfId=message.id;}
    else if(message.type==='hit'){showConfirmedHit(message.target);}
    else if(message.type==='state'){
      const wasStarted=roomStarted;players=message.players;roomStarted=message.started;roster();
      if(roomStarted&&!wasStarted)enterMatch();
    }
  };
  peer.channel.onclose=()=>{
    rtts.delete(peer);
    if(mode==='host'){connecting.delete(id);links.delete(id);delete players[id];sync();}
    else if(mode==='guest'){roomStarted=false;players={};mode='';showDirectory();el('directoryStatus').textContent='Host disconnected.';}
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
const teams = ['Crimson','Orange','Gold','Lime','Green','Mint','Teal','Cyan','Sky','Blue','Indigo','Violet','Magenta','Pink','Slate'];
const teamColors = ['#ed5358','#ff9c46','#eed65e','#afde55','#4cd66d','#76efc0','#43baa9','#52e7f6','#6fbeff','#6089ff','#8e83ff','#b589f3','#f380e8','#ff9cb4','#a5b4c5'];
const landing=document.querySelector('.game-shell');
const teamSelect=el('team');
teams.forEach((team,index)=>{
  const option=new Option(team,team);option.style.color=teamColors[index];teamSelect.append(option);
});

function lobbyView(view) { landing.dataset.view=view; }
function profile() {
  return {
    name:el('playerName').value.trim().slice(0,20)||'Player',
    team:teamSelect.value, primary:el('primary').value, secondary:el('secondary').value,
    grenade:el('grenadeChoice').value,
  };
}
function normalizeProfile(input){
  return {
    name:typeof input.name==='string'?input.name.trim().slice(0,20)||'Guest':'Guest',
    team:teams.includes(input.team)?input.team:'',
    primary:input.primary==='Rifle'?'Rifle':'Shotgun',
    secondary:input.secondary==='Revolver'?'Revolver':'Pistol',
    grenade:input.grenade==='stun'?'stun':'frag',
  };
}
function enterMatch() {
  const own=players[selfId];if(!own)return;
  el('primary').value=own.primary;
  el('secondary').value=own.secondary;
  lobbyView('match');
  void el('camera').play().catch(()=>{});
  auto=true;clearInterval(trackingTimer);trackingTimer=setInterval(trackPlayers,110);
  draw();
}
let hostedRoom, joinedRoom, catalogTimer, hostTimer;
const connecting=new Set();
const rtts=new Map();
const pingTimer=setInterval(()=>{
  if(mode==='host')for(const peer of links.values())send(peer.channel,{type:'ping',at:performance.now()});
  if(mode==='guest')send(guestLink?.channel,{type:'ping',at:performance.now()});
},2000);
function latency(peer,message) {
  if(message.type==='ping'&&Number.isFinite(message.at)){send(peer.channel,{type:'pong',at:message.at});return true;}
  if(message.type!=='pong'||!Number.isFinite(message.at))return false;
  const elapsed=performance.now()-message.at;
  if(elapsed>=0&&elapsed<10000){
    rtts.set(peer,elapsed);
    const samples=[...rtts.values()];
    const result=Math.round(Math.max(...samples));
    for(const id of ['lobbyLatency','matchLatency'])el(id).textContent='RTT '+result+' ms';
  }
  return true;
}
async function signaling(data) {
  const response=await fetch('/api/lobbies',data?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
  }:{cache:'no-store'});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||'Room service unavailable.');
  return result;
}
function listRooms(available){
  el('roomList').replaceChildren(...available.map(room=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=room.name+' · '+room.count+'/15';
    button.disabled=room.count>=15;
    button.onclick=()=>void joinRoom(room);
    return button;
  }));
  el('directoryStatus').textContent=available.length?'Choose a room to join.':'No local rooms found.';
}
async function refreshRooms(){
  if(landing.dataset.view!=='directory')return;
  try{listRooms((await signaling()).rooms);}catch(error){el('directoryStatus').textContent='Automatic discovery unavailable. Use offline pairing below.';}
}
function showDirectory(){
  lobbyView('directory');void refreshRooms();
  clearInterval(catalogTimer);catalogTimer=setInterval(refreshRooms,2500);
}
el('local').onclick=showDirectory;
el('global').onclick=()=>{el('globalStatus').textContent='Not yet available in this version.';};
el('backHome').onclick=()=>{clearInterval(catalogTimer);lobbyView('home');};
el('createRoom').onclick=async()=>{
  el('createRoom').disabled=true;
  try{
    const name=el('roomName').value.trim()||'tanGun room';
    hostedRoom=await signaling({action:'create',name});mode='host';selfId='host';
    players.host=player(profile(),0);el('lobbyTitle').textContent=name;el('start').hidden=false;
    lobbyView('lobby');roster();roomMessage('Waiting for players.');
    clearInterval(catalogTimer);
    hostTimer=setInterval(()=>void hostPoll(),1100);
    void showHostedInvite(hostedRoom).catch(()=>{});
  }catch(error){el('directoryStatus').textContent='Automatic discovery unavailable. Use offline pairing below.';}
  finally{el('createRoom').disabled=false;}
};
let offlineOffer, offlineRole, offlineRoomCode, inviteToken, scanTimer;
const offlineStatus = text => { el('offlineStatus').textContent = text; };
function showRoomCode(code) {
  offlineRoomCode=code;
  el('pairingRoomCode').textContent='Room '+code;
  el('pairingRoomCode').hidden=false;
}
function offlineLobby(role) {
  clearInterval(catalogTimer);
  offlineRole=role;
  lobbyView('lobby');
  el('offlinePanel').hidden=false;
  el('makeInvite').hidden=role!=='host';
  el('guestPaste').hidden=role!=='guest';
  el('scanCode').hidden=role==='host';el('pairingFileLabel').hidden=role==='host';
  if(role==='host'){
    mode='host';selfId='host';players.host=player(profile(),0);
    showRoomCode(String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000));
    el('lobbyTitle').textContent=el('roomName').value.trim()||'Offline game';
    el('start').hidden=false;roster();
    roomMessage('Waiting for players.');offlineStatus('Make an invite for one guest at a time.');
  }else{
    el('lobbyTitle').textContent='Join offline game';
    roomMessage('Waiting for a host invite.');offlineStatus('Scan the host QR or paste their invite.');
  }
}

async function showPairingQr(token, caption, canCopy) {
  el('pairingImage').src=await QRCode.toDataURL(token,{errorCorrectionLevel:'M',scale:7,margin:4});
  el('pairingCaption').textContent=caption;
  el('pairingQr').hidden=false;
  el('copyInvite').hidden=!canCopy;
}
function stopScan() {
  clearInterval(scanTimer);scanTimer=undefined;
  el('pairingCamera').srcObject=null;el('pairingCamera').hidden=true;el('cancelScan').hidden=true;
}
el('cancelScan').onclick=stopScan;
el('pairingFile').onchange=async event=>{
  const file=event.target.files?.[0];
  if(!file)return;
  event.target.value='';
  try{
    const bitmap=await createImageBitmap(file);
    const canvas=document.createElement('canvas'), context=canvas.getContext('2d',{willReadFrequently:true});
    const ratio=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const frame=context.getImageData(0,0,canvas.width,canvas.height);
    const result=jsQR(frame.data,frame.width,frame.height);
    if(!result?.data?.startsWith('TG1.'))throw new Error('No invite found');
    stopScan();await acceptOfflineCode(result.data);
  }catch{offlineStatus('No tanGun pairing QR was found in that image.');}
};

el('scanCode').onclick=async()=>{
  if(scanTimer)return;
  stopScan();
  if(!stream)await openCamera();
  if(!stream){offlineStatus('Camera access is needed to scan a pairing QR.');return;}
  const video=el('pairingCamera'), canvas=document.createElement('canvas');
  const context=canvas.getContext('2d',{willReadFrequently:true});
  video.srcObject=stream;video.hidden=false;el('cancelScan').hidden=false;
  void video.play().catch(()=>{});
  offlineStatus(offlineRole==='host'?'Point the camera at the guest reply QR.':'Point the camera at the host invite QR.');
  scanTimer=setInterval(()=>{
    if(!video.videoWidth)return;
    canvas.width=Math.min(640,video.videoWidth);canvas.height=Math.round(canvas.width*video.videoHeight/video.videoWidth);
    context.drawImage(video,0,0,canvas.width,canvas.height);
    const frame=context.getImageData(0,0,canvas.width,canvas.height);
    const result=jsQR(frame.data,frame.width,frame.height,{inversionAttempts:'dontInvert'});
    if(!result?.data?.startsWith('TG1.'))return;
    stopScan();void acceptOfflineCode(result.data);
  },160);
};

el('offlineHost').onclick=()=>offlineLobby('host');
el('offlineJoin').onclick=()=>offlineLobby('guest');
el('copyInvite').onclick=async()=>{
  try{await navigator.clipboard.writeText(inviteToken);offlineStatus('Invite copied. The guest can paste it.');}
  catch{offlineStatus('Clipboard unavailable. Ask the guest to scan the invite QR.');}
};
el('makeInvite').onclick=async()=>{
  if(roomStarted||Object.keys(players).length>=15)return;
  stopScan();
  el('makeInvite').disabled=true;
  if(offlineOffer?.channel.readyState!=='open')offlineOffer?.pc.close();
  el('pairingQr').hidden=true;el('scanCode').hidden=true;el('pairingFileLabel').hidden=true;
  const pc=new RTCPeerConnection({iceServers:[]});
  const peer={pc,channel:pc.createDataChannel('tanGun')};
  offlineOffer=peer;attach(peer,crypto.randomUUID());
  peer.channel.addEventListener('open',()=>{
    offlineOffer=undefined;el('pairingQr').hidden=true;el('scanCode').hidden=true;el('pairingFileLabel').hidden=true;
    offlineStatus('Guest connected. Make another invite to add a player.');
  },{once:true});
  try{
    await pc.setLocalDescription(await pc.createOffer());
    inviteToken=await encodePairing(await localDescription(pc),offlineRoomCode);
    await showPairingQr(inviteToken,'Guest scans this invite or pastes its copied code.',true);
    el('scanCode').textContent='Scan guest reply QR';el('scanCode').hidden=false;el('pairingFileLabel').hidden=false;
    offlineStatus('After the guest joins, scan their reply QR.');
  }catch{pc.close();offlineStatus('Could not create an invite.');}
  finally{el('makeInvite').disabled=false;}
};
el('useCode').onclick=()=>void acceptOfflineCode(el('offlineInput').value);

async function acceptOfflineCode(value){
  let pairing;
  try{pairing=await decodePairing(value,offlineRole==='host'?'answer':'offer');}
  catch{offlineStatus(offlineRole==='host'?'Scan the guest reply QR.':'Scan the host invite or paste the full invite code.');return;}
  if(offlineRole==='host'){
    if(!offlineOffer||pairing.room!==offlineRoomCode){offlineStatus('The reply belongs to a different room.');return;}
    try{await offlineOffer.pc.setRemoteDescription(pairing.description);offlineStatus('Connecting to guest…');}
    catch{offlineStatus('That reply could not be used. Make a new invite and try again.');}
    return;
  }
  guestLink?.pc.close();
  const pc=new RTCPeerConnection({iceServers:[]});
  guestLink={pc};
  showRoomCode(pairing.room);
  pc.ondatachannel=event=>{
    mode='guest';guestLink.channel=event.channel;attach(guestLink);
    event.channel.addEventListener('open',()=>{el('offlinePanel').hidden=true;roomMessage('Connected to host.');},{once:true});
  };
  try{
    await pc.setRemoteDescription(pairing.description);
    await pc.setLocalDescription(await pc.createAnswer());
    const reply=await encodePairing(await localDescription(pc),pairing.room);
    await showPairingQr(reply,'Ask the host to scan this reply QR.',false);
    el('guestPaste').hidden=true;el('scanCode').hidden=true;el('pairingFileLabel').hidden=true;
    offlineStatus('Show this reply QR to the host.');
  }catch{pc.close();offlineStatus('Could not use that invite.');}
}

let pollingHost=false;
async function hostPoll(){
  if(!hostedRoom||pollingHost)return;
  pollingHost=true;
  try{
    await signaling({action:'heartbeat',...hostedRoom,count:Object.keys(players).length,started:roomStarted});
    if(roomStarted)return;
    const {requests}=await signaling({action:'poll',...hostedRoom});
    await Promise.allSettled(requests.map(answerRequest));
  }catch(error){roomMessage(error.message);}
  finally{pollingHost=false;}
}
async function answerRequest({peerId,offer}){
  if(links.has(peerId)||connecting.has(peerId)||links.size+connecting.size>=14)return;
  connecting.add(peerId);
  const pc=new RTCPeerConnection({iceServers:[]});
  const expiry=setTimeout(()=>{if(!links.has(peerId)){pc.close();connecting.delete(peerId);}},15000);
  pc.ondatachannel=event=>attach({pc,channel:event.channel},peerId);
  try{
    await pc.setRemoteDescription(offer);
    await pc.setLocalDescription(await pc.createAnswer());
    await signaling({action:'answer',...hostedRoom,peerId,answer:await localDescription(pc)});
  }catch{clearTimeout(expiry);pc.close();connecting.delete(peerId);}
}
async function showHostedInvite(room){
  const url=new URL('/',location.origin);
  url.searchParams.set('join',room.id);
  el('hostInviteImage').src=await QRCode.toDataURL(url.href,{scale:7,margin:4});
  el('hostInviteLink').href=url.href;
  el('hostInvite').hidden=false;
}

async function joinFromInvite(){
  const url=new URL(location.href),id=url.searchParams.get('join');
  if(!id||!/^[0-9a-f-]{36}$/i.test(id))return;
  lobbyView('directory');el('directoryStatus').textContent='Joining invited room...';
  try{
    const room=(await signaling()).rooms.find(room=>room.id===id);
    if(!room)throw new Error('Room unavailable. Check that both phones are on the same network.');
    await joinRoom(room);
    if(mode==='guest'){url.searchParams.delete('join');history.replaceState(null,'',url);}
  }catch(error){el('directoryStatus').textContent=error.message;}
}

async function joinRoom(room){
  if(mode)return;
  mode='guest';
  el('directoryStatus').textContent='Connecting to '+room.name+'…';
  let pc;
  try{
    pc=new RTCPeerConnection({iceServers:[]});
    guestLink={pc,channel:pc.createDataChannel('tanGun')};attach(guestLink);
    await pc.setLocalDescription(await pc.createOffer());
    const {token,peerId}=await signaling({action:'join',id:room.id,offer:await localDescription(pc)});
    joinedRoom={id:room.id,peerId,token};
    for(let attempt=0;attempt<18;attempt++){
      const {answer}=await signaling({action:'poll',...joinedRoom});
      if(answer){await pc.setRemoteDescription(answer);break;}
      if(attempt===17)throw new Error('The host did not answer.');
      await new Promise(resolve=>setTimeout(resolve,500));
    }
    await new Promise((resolve,reject)=>{
      if(guestLink.channel.readyState==='open'){resolve();return;}
      const timer=setTimeout(()=>reject(new Error('Direct LAN connection failed. Check that both devices can reach each other.')),10000);
      guestLink.channel.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
    });
    el('lobbyTitle').textContent=room.name;
    clearInterval(catalogTimer);lobbyView(roomStarted?'match':'lobby');
  }catch(error){
    pc?.close();mode='';el('directoryStatus').textContent=error.message;
  }
}
el('leaveLobby').onclick=()=>{
  if(hostedRoom)void signaling({action:'close',...hostedRoom}).catch(()=>{});
  location.reload();
};
function updateProfile(){
  if(roomStarted)return;
  if(mode==='host'){Object.assign(players.host,profile());sync();}
  if(mode==='guest')send(guestLink?.channel,{type:'profile',...profile()});
}
for(const id of ['playerName','team','primary','secondary','grenadeChoice'])el(id).addEventListener('change',updateProfile);
el('start').onclick=()=>{
  if(mode!=='host'||roomStarted||Object.keys(players).length<2)return;
  roomStarted=true;sync();enterMatch();void hostPoll();
};
window.addEventListener('pagehide',()=>{
  clearInterval(pingTimer);clearInterval(hostTimer);clearInterval(catalogTimer);
  if(hostedRoom)void fetch('/api/lobbies',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'close',...hostedRoom}),keepalive:true});
  for(const peer of links.values())peer.pc.close();
  guestLink?.pc.close();
});

const crosshair=arena.querySelector('.aim-mark');
const layer=document.createElement('div');
layer.className='opponent-layer';
arena.prepend(layer);
const meters=document.createElement('style');
meters.textContent='.opponent-layer{position:absolute;inset:0;z-index:1;pointer-events:none}.arena .hud,.arena .controls,.arena .aim-mark,.arena .weapon-view,.arena .grenade-mark{z-index:2}.arena .center{display:none}.avatar{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;line-height:1}.avatar .orb{width:44px;height:44px;display:grid;place-items:center;border:2px solid #ffab8d;border-radius:50%;background:#442c26;color:#ffdbc6}.avatar.friendly .orb{border-color:#a6d79a;background:#233d2b}.avatar small{background:#131911;padding:3px;color:white;white-space:nowrap}.health-meter{width:66px;height:7px;display:block;margin:3px 0;accent-color:#b6ea78}.aim-mark{line-height:1;text-shadow:0 0 4px #000}';
document.head.append(meters);
crosshair.textContent='+';

function healthBar(avatar){
  const meter=document.createElement('progress');
  meter.className='health-meter';meter.max=100;meter.value=avatar.hp;
  meter.setAttribute('aria-label',avatar.name+' health');return meter;
}
function refreshPlayerMarker(){
  const marker=players[selfId]?.marker;
  if(!marker||el('playerMarker').dataset.key===marker)return;
  el('playerMarker').dataset.key=marker;
  void QRCode.toDataURL('TGT1.'+marker,{scale:7,margin:4}).then(url=>{
    el('playerMarker').src=url;el('downloadMarker').href=url;
  }).catch(()=>{});
}

const trackerCanvas=document.createElement('canvas');
const tracker=trackerCanvas.getContext('2d',{willReadFrequently:true});
let detected, hitBadge, trackingTimer, equippedGrenade=false, grenadeSpent=false;

function trackPlayers(){
  const video=el('camera');
  if(!roomStarted||video.readyState<2||!video.videoWidth||document.hidden)return;
  const viewport=arena.getBoundingClientRect();
  if(!viewport.width||!viewport.height)return;
  const scale=Math.max(viewport.width/video.videoWidth,viewport.height/video.videoHeight);
  const shownWidth=viewport.width/scale, shownHeight=viewport.height/scale;
  const sourceX=(video.videoWidth-shownWidth)/2, sourceY=(video.videoHeight-shownHeight)/2;
  const width=Math.round(Math.min(640,shownWidth));
  const height=Math.max(1,Math.round(width*shownHeight/shownWidth));
  if(trackerCanvas.width!==width||trackerCanvas.height!==height){trackerCanvas.width=width;trackerCanvas.height=height;}
  tracker.drawImage(video,sourceX,sourceY,shownWidth,shownHeight,0,0,width,height);
  const frame=tracker.getImageData(0,0,width,height);
  const result=jsQR(frame.data,width,height,{inversionAttempts:'dontInvert'});
  detected=undefined;
  if(result?.data.startsWith('TGT1.')){
    const marker=result.data.slice(5);
    const id=Object.keys(players).find(id=>id!==selfId&&players[id].marker===marker);
    if(id){
      const {topLeftCorner,topRightCorner,bottomLeftCorner,bottomRightCorner}=result.location;
      const xs=[topLeftCorner.x,topRightCorner.x,bottomLeftCorner.x,bottomRightCorner.x].map(x=>x/width);
      const ys=[topLeftCorner.y,topRightCorner.y,bottomLeftCorner.y,bottomRightCorner.y].map(y=>y/height);
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      detected={id,x:(left+right)/2,y:top,at:performance.now(),centered:left-.015<=.5&&right+.015>=.5&&top-.025<=.5&&bottom+.025>=.5};
    }
  }
  crosshair.classList.toggle('on-target',Boolean(detected?.centered&&players[detected.id]?.hp));
  renderHitBadge();
}

function renderHitBadge(){
  layer.replaceChildren();
  if(!hitBadge||hitBadge.until<performance.now()||detected?.id!==hitBadge.id)return;
  const avatar=players[hitBadge.id];if(!avatar)return;
  const tag=document.createElement('div');
  tag.className='avatar';tag.style.left=detected.x*100+'%';tag.style.top=Math.max(.08,detected.y-.04)*100+'%';
  const name=document.createElement('small');name.textContent=avatar.name+' · '+avatar.hp+' HP';
  tag.append(name,healthBar(avatar));layer.append(tag);
}
function showConfirmedHit(id){
  hitBadge={id,until:performance.now()+2400};
  renderHitBadge();
}

fire=function(){
  if(!roomStarted||reloading||localBlocked())return;
  const target=detected?.centered&&performance.now()-detected.at<450&&players[detected.id]?.hp?detected.id:null;
  if(target&&protectedTeam(players[selfId],players[target]))return;
  if(equippedGrenade){
    if(!target||grenadeSpent)return;
    const kind=players[selfId].grenade;
    grenadeSpent=true;equippedGrenade=false;
    sound('throw');sendAction({type:kind,target});setTimeout(()=>sound(kind),kind==='frag'?2000:1000);
    draw();return;
  }
  const name=weapon(),[,,interval]=guns[name];
  if(Date.now()-lastShot<interval||!magazine[name])return;
  magazine[name]--;lastShot=Date.now();draw();sound(name);playMuzzleFlash();
  if(target)sendAction({type:'shot',weapon:name,target});
};

let switchHold, didHold=false;
el('slot').onpointerdown=()=>{
  didHold=false;
  switchHold=setTimeout(()=>{
    if(grenadeSpent||!roomStarted)return;
    didHold=true;release();equippedGrenade=!equippedGrenade;draw();
  },520);
};
for(const event of ['pointerup','pointercancel','pointerleave'])el('slot').addEventListener(event,()=>clearTimeout(switchHold));
el('slot').oncontextmenu=event=>event.preventDefault();
el('slot').onclick=()=>{
  if(didHold){didHold=false;return;}
  if(equippedGrenade){equippedGrenade=false;draw();return;}
  setSlot(slot==='primary'?'secondary':'primary');
};

const drawWithAmmo=draw;
draw=function(){drawWithAmmo();renderHitBadge();};
const renderRoster=roster;
roster=function(){renderRoster();refreshPlayerMarker();draw();};
// Load bundled samples on demand so they work after the preview is cached.
const sampledSound=sound;
const recordings={Pistol:['cz.wav',1],Revolver:['mosin.wav',.86],Shotgun:['shotty.wav',1],Rifle:['sks.wav',1.08],frag:['explosion.wav',1],stun:['explosion.wav',1.7]};
sound=function(kind){
  if(!Object.hasOwn(recordings,kind)){sampledSound(kind);return;}
  const [file,speed]=recordings[kind];
  const audio=new Audio('assets/'+file);audio.preload='auto';audio.volume=.35;audio.playbackRate=speed;
  audio.play().catch(()=>sampledSound(kind));
};
const drawWithAssets=draw;
draw=function(){
  drawWithAssets();
  const node=el('weaponView'), name=weapon();
  if(node.dataset.asset===name)return;
  node.dataset.asset=name;
  const art=new Image();art.alt='';art.style.cssText='width:100%;height:100%;object-fit:contain;transform:rotate(-40deg);filter:drop-shadow(0 3px 3px #000)';
  art.onload=()=>{if(node.dataset.asset===name)node.replaceChildren(art);};
  art.src='assets/'+name.toLowerCase()+'.svg';
};
draw();



if(process.env.NODE_ENV==='production'&&'serviceWorker' in navigator&&window.isSecureContext){
  void (async()=>{
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const chunks=performance.getEntriesByType('resource').map(entry=>new URL(entry.name))
      .filter(url=>url.origin===location.origin&&url.pathname.startsWith('/_next/static/')).map(url=>url.pathname+url.search);
    const assets=['cz.wav','mosin.wav','shotty.wav','sks.wav','explosion.wav','pistol.svg','revolver.svg','shotgun.svg','rifle.svg','frag.svg','stun.svg'];
    const cache=await caches.open('tangun-offline-v3');
    await cache.addAll([...new Set(chunks),...assets.map(file=>'/assets/'+file)]);
    el('offlineReady').textContent='Offline pairing ready on this device.';
  })().catch(error=>{
    el('offlineReady').textContent='Offline files could not be saved. Reopen while online.';
    console.warn('Offline cache:',error);
  });
}
function playMuzzleFlash() { crosshair.classList.remove('muzzle'); void crosshair.offsetWidth; crosshair.classList.add('muzzle'); }


matchMedia('(orientation: portrait)').addEventListener('change', event => { if (event.matches) release(); });
void openCamera();












void joinFromInvite();


