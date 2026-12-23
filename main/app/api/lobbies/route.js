import { createHash, randomUUID } from 'node:crypto';

const rooms = globalThis.tangunRooms ??= new Map();
const expires = 45_000;
const maxPlayers = 15;
const validId = value => typeof value === 'string' && /^[0-9a-f-]{36}$/i.test(value);

async function getDatabase() {
  const url = process.env.FIREBASE_DATABASE_URL;
  const credentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!url || !credentials) {
    if (process.env.VERCEL) throw new Error('Firebase lobby signaling is not configured.');
    return null;
  }
  const { cert, getApps, initializeApp } = await import('firebase-admin/app');
  const { getDatabase: database } = await import('firebase-admin/database');
  const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(credentials)), databaseURL: url });
  return database(app);
}

function networkKey(request) {
  const address = process.env.VERCEL
    ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    : 'local-preview';
  if (!address) throw new Error('Could not identify your network.');
  const scope = address.includes(':') ? address.split(':').slice(0, 4).join(':') : address;
  return createHash('sha256').update((process.env.LOBBY_NETWORK_SALT || 'tangun-preview') + ':' + scope).digest('hex');
}

async function list(db, key, now) {
  const collection = db ? (await db.ref('lobbies/' + key).get()).val() ?? {} : Object.fromEntries(rooms);
  return Object.entries(collection).filter(([,room]) => room.deadline > now && !room.started)
    .map(([id,room]) => ({id, name:room.name, count:room.count}));
}

async function change(db, key, id, update) {
  if (!db) {
    const result = update(rooms.get(id) ?? null);
    if (result === undefined) return false;
    if (result === null) rooms.delete(id); else rooms.set(id,result);
    return true;
  }
  const result = await db.ref('lobbies/' + key + '/' + id).transaction(update);
  return result.committed;
}

async function read(db, key, id) {
  return db ? (await db.ref('lobbies/' + key + '/' + id).get()).val() : rooms.get(id);
}

const reply = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});

export async function GET(request) {
  try { return reply({rooms:await list(await getDatabase(),networkKey(request),Date.now())}); }
  catch(error) { return reply({error:error.message},503); }
}

export async function POST(request) {
  try {
    const data = await request.json();
    const now = Date.now(), key = networkKey(request), db = await getDatabase();
    if (data.action === 'create') {
      const id=randomUUID(), token=randomUUID();
      const name=typeof data.name==='string' ? data.name.trim().slice(0,38) : '';
      await change(db,key,id,()=>({name:name||'tanGun room',token,deadline:now+expires,count:1}));
      return reply({id,token});
    }
    const {id,token,peerId}=data;
    if (!validId(id)) return reply({error:'Invalid room.'},400);
    const room = await read(db,key,id);
    if (!room || room.deadline<=now) return reply({error:'This room has closed.'},404);
    if (data.action==='poll') {
      if (token===room.token) return reply({requests:Object.entries(room.peers??{}).filter(([,peer])=>peer.deadline>now&&!peer.answer).map(([peerId,peer])=>({peerId,offer:peer.offer}))});
      const peer=validId(peerId)?room.peers?.[peerId]:null;
      return peer?.token===token&&peer.deadline>now?reply({answer:peer.answer??null}):reply({error:'Pairing expired.'},404);
    }
    if (data.action==='join') {
      const offer=data.offer;
      const peerId=randomUUID();
      if (room.started||offer?.type!=='offer'||typeof offer.sdp!=='string'||offer.sdp.length>16000) return reply({error:'Room is closed or the connection is invalid.'},400);
      const guestToken=randomUUID();
      const accepted=await change(db,key,id,current=>{
        if(!current||current.deadline<=now||current.started||current.count>=maxPlayers)return;
        const peers=Object.fromEntries(Object.entries(current.peers??{}).filter(([,peer])=>peer.deadline>now));
        if(Object.keys(peers).length>=maxPlayers-1||peers[peerId])return;
        return {...current,peers:{...peers,[peerId]:{token:guestToken,offer,deadline:now+expires}}};
      });
      return accepted?reply({token:guestToken,peerId}):reply({error:'Room is full or closed.'},409);
    }
    if (token!==room.token) return reply({error:'Host access required.'},403);
    if (data.action==='close') { await change(db,key,id,current=>current?.token===token?null:undefined); return reply({}); }
    if (!['answer','heartbeat'].includes(data.action)) return reply({error:'Invalid action.'},400);
    if (data.action==='answer'&&(!validId(peerId)||data.answer?.type!=='answer'||typeof data.answer.sdp!=='string'||data.answer.sdp.length>16000))return reply({error:'Invalid answer.'},400);
    await change(db,key,id,current=>{
      if(!current||current.token!==token||current.deadline<=now)return;
      if(data.action==='heartbeat')return {...current,deadline:now+expires,count:Math.min(maxPlayers,Math.max(1,Number(data.count)||1)),started:current.started||data.started===true};
      if(!current.peers?.[peerId])return;
      return {...current,peers:{...current.peers,[peerId]:{...current.peers[peerId],answer:data.answer}}};
    });
    return reply({});
  } catch(error) { return reply({error:error.message},503); }
}


