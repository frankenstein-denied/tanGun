export async function encodePairing(description, room) {
  const text = JSON.stringify({type:description.type,sdp:description.sdp,room});
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return 'TG1.' + btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

export async function decodePairing(token, expectedType) {
  const value = token.trim();
  if (!/^TG1\.[A-Za-z0-9_-]{1,4000}$/.test(value)) throw new Error('Invalid tanGun invite.');
  const encoded = value.slice(4).replaceAll('-','+').replaceAll('_','/');
  const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const decoder = new TextDecoder();
  let size = 0, text = '';
  try {
    for (;;) {
      const {done,value:chunk} = await reader.read();
      if (done) break;
      size += chunk.length;
      if (size > 18000) throw new Error('Pairing code too long.');
      text += decoder.decode(chunk,{stream:true});
    }
    text += decoder.decode();
  } finally { await reader.cancel(); }
  const {type,sdp,room} = JSON.parse(text);
  if (type !== expectedType || typeof sdp !== 'string' || !/^\d{6}$/.test(room)) throw new Error('Wrong pairing code.');
  return {description:{type,sdp},room};
}

