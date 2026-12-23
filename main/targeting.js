const screenAim={x:.5,y:.55};
const crosshair=arena.querySelector('.aim-mark');
const layer=document.createElement('div');
layer.className='opponent-layer';
arena.prepend(layer);
const meters=document.createElement('style');
meters.textContent='.opponent-layer{position:absolute;inset:0;z-index:1;pointer-events:none}.arena .hud,.arena .controls,.arena .aim-mark,.arena .weapon-view,.arena .grenade-mark{z-index:2}.arena .center{display:none}.avatar{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;line-height:1}.avatar .orb{width:44px;height:44px;display:grid;place-items:center;border:2px solid #ffab8d;border-radius:50%;background:#442c26;color:#ffdbc6}.avatar.friendly .orb{border-color:#a6d79a;background:#233d2b}.avatar small{background:#131911;padding:3px;color:white;white-space:nowrap}.health-meter{width:66px;height:7px;display:block;margin:3px 0;accent-color:#b6ea78}.aim-mark{line-height:1;text-shadow:0 0 4px #000}';
document.head.append(meters);
crosshair.textContent='+';

function liveAvatars(){
  if(!roomStarted)return hp>0?[['practice',{x:.5,y:.55,hp,name:'Practice target',team:''}]]:[];
  return Object.entries(players).filter(([id,avatar])=>id!==selfId&&avatar.hp>0);
}
function hitAt(point,avatars){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>1||point.y<0||point.y>1)return null;
  return avatars.find(([,avatar])=>avatar.hp>0&&Math.hypot(point.x-avatar.x,point.y-avatar.y)<=.052)?.[0]??null;
}
function healthBar(avatar){
  const meter=document.createElement('progress');
  meter.className='health-meter';meter.max=100;meter.value=avatar.hp;
  meter.setAttribute('aria-label',avatar.name+' health');return meter;
}
function renderAvatars(){
  layer.replaceChildren(...liveAvatars().map(([,avatar])=>{
    const tag=document.createElement('div'); tag.className='avatar';tag.style.left=avatar.x*100+'%';tag.style.top=avatar.y*100+'%';
    if(players[selfId]&&protectedTeam(players[selfId],avatar))tag.classList.add('friendly');
    const name=document.createElement('small');name.textContent=avatar.name+' · '+avatar.hp+' HP';
    const orb=document.createElement('span');orb.className='orb';orb.textContent=avatar.stunned?'✧':'◆';
    tag.append(name,healthBar(avatar),orb);return tag;
  }));
  if(roomStarted&&players[selfId]){
    el('score').textContent='You · '+players[selfId].hp+' HP';
    el('score').append(healthBar(players[selfId]));
  }
}
const drawWithAmmo=draw;
draw=function(){drawWithAmmo();renderAvatars();};
const rosterWithButtons=roster;
roster=function(){
  rosterWithButtons();
  [...el('roster').children].forEach((entry,index)=>{
    const avatar=Object.values(players)[index];
    entry.replaceChildren(document.createTextNode(avatar.name+' · '+(avatar.team||'No team')+' · '+avatar.hp+' HP'),healthBar(avatar));
  });
  renderAvatars();
};
function moveAim(event){
  if(grenade||event.target.closest('button'))return;
  const bounds=arena.getBoundingClientRect();
  screenAim.x=Math.max(0,Math.min(1,(event.clientX-bounds.left)/bounds.width));
  screenAim.y=Math.max(0,Math.min(1,(event.clientY-bounds.top)/bounds.height));
  crosshair.style.left=screenAim.x*100+'%';crosshair.style.top=screenAim.y*100+'%';
}
arena.addEventListener('pointerdown',moveAim);
arena.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'||event.buttons)moveAim(event);});
fire=function(){
  if(grenade||reloading)return;
  const name=weapon(),[amount,,interval]=guns[name];
  if(Date.now()-lastShot<interval)return;
  if(!magazine[name]){status('Magazine empty. Reload to continue.');return;}
  if(roomStarted&&localBlocked()){status('You cannot fire right now.');return;}
  const target=hitAt(screenAim,liveAvatars());
  if(roomStarted&&target&&protectedTeam(players[selfId],players[target])){status('Friendly fire is disabled.');return;}
  magazine[name]--;lastShot=Date.now();draw();sound(name);animateWeapon('kick');
  if(!target){status('Miss.');return;}
  if(roomStarted){sendAction({type:'shot',weapon:name,point:{...screenAim}});return;}
  damage(amount);status(hp?name+' hit for '+amount+'.':'Target down. Respawning in 3 seconds.');
};
const resolveById=resolveAction;
resolveAction=function(id,action){
  if(action.type!=='shot'){resolveById(id,action);return;}
  const target=hitAt(action.point,Object.entries(players).filter(([pid])=>pid!==id));
  if(target&&Object.hasOwn(guns,action.weapon))resolveById(id,{...action,target});
};
draw();

// Load bundled samples on demand so they work after the preview is cached.
const sampledSound=sound;
const recordings={Pistol:['cz.wav',1],Revolver:['mosin.wav',.86],Shotgun:['shotty.wav',1],Rifle:['sks.wav',1.08],frag:['explosion.wav',1],stun:['explosion.wav',1.7]};
sound=function(kind){
  if(!Object.hasOwn(recordings,kind)){sampledSound(kind);return;}
  const [file,speed]=recordings[kind];
  const audio=new Audio('assets/'+file);audio.preload='auto';audio.volume=.35;audio.playbackRate=speed;
  audio.play().catch(()=>sampledSound(kind));
};
for(const kind of ['frag','stun']){
  const icon=document.createElement('img');icon.src='assets/'+kind+'.svg';icon.alt='';icon.width=20;icon.height=20;icon.style.verticalAlign='middle';
  el(kind).prepend(icon);
  new MutationObserver(()=>{if(!el(kind).contains(icon))el(kind).prepend(icon);}).observe(el(kind),{childList:true});
}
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
const creditLink=document.createElement('a');creditLink.href='assets/credits.txt';creditLink.textContent='Asset credits';creditLink.className='muted';document.querySelector('main').append(creditLink);


if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline cache:',error));

