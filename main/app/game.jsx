'use client';
import { useEffect, useRef } from 'react';

export default function Game() {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    import('../game/browser').catch(error => console.error('tanGun initialization failed:', error));
  }, []);

  return <main className="game-shell" data-view="home">
    <section className="entry-screen" aria-label="tanGun lobby">
      <div className="entry-brand">tan<span>Gun</span></div>
      <section className="entry-card entry-home">
        <h1>Play tanGun</h1>
        <button id="local" className="primary-action">Join Local</button>
        <button id="global">Join Global</button>
        <p id="globalStatus" role="status" />
      </section>
      <section className="entry-card entry-directory">
        <button id="backHome" className="back-action">Back</button>
        <h1>Local games</h1>
        <div className="create-controls">
          <input id="roomName" maxLength={38} placeholder="Room name" aria-label="Room name" />
          <button id="createRoom" className="primary-action">Create game</button>
        </div>
        <p id="directoryStatus" role="status">Looking for rooms…</p>
        <div id="roomList" className="room-list" /><div className="offline-actions"><button id="offlineHost">Create offline game</button><button id="offlineJoin">Join by pairing code</button></div><small id="offlineReady">Preparing offline files...</small>
      </section>
      <section className="entry-card entry-lobby">
        <button id="leaveLobby" className="back-action">Leave</button>
        <h1 id="lobbyTitle">Local game</h1>
        <div className="lobby-summary"><span id="playerCount">1/15 players</span><span id="lobbyLatency">RTT —</span></div>
        <p id="room" role="status">Waiting for host.</p>
        <div className="lobby-fields">
          <label>Player name<input id="playerName" maxLength={20} placeholder="Player" /></label>
          <label>Team<select id="team"><option value="">No team</option></select></label>
          <label>Primary<select id="primary"><option>Shotgun</option><option>Rifle</option></select></label>
          <label>Secondary<select id="secondary"><option>Pistol</option><option>Revolver</option></select></label>
          <label>Grenade<select id="grenadeChoice"><option value="frag">Frag</option><option value="stun">Stun</option></select></label>
        </div>
        <ul id="roster" className="roster" aria-label="Joined players" />
        <figure id="hostInvite" hidden>
          <img id="hostInviteImage" alt="Scan to join this game" />
          <figcaption>Guests scan once to join this lobby.</figcaption>
          <a id="hostInviteLink">Open invite link</a>
        </figure>
        <details id="markerDetails">
          <summary>Player aiming marker</summary>
          <p>Download or print your marker and display it during the match. Opponents aim at the marker. Hold Switch to equip your grenade.</p>
          <img id="playerMarker" alt="Your player aiming marker" />
          <a id="downloadMarker" download="tangun-player-marker.png">Download marker</a>
        </details>

<div id="offlinePanel" className="pairing-panel" hidden>
            <p id="pairingRoomCode" className="pairing-room-code" hidden />
            <div className="offline-actions">
              <button id="makeInvite">Make guest invite</button>
              <button id="scanCode">Scan invite QR</button>
            </div>
            <video id="pairingCamera" className="pairing-camera" autoPlay playsInline muted hidden />
            <button id="cancelScan" hidden>Close scanner</button><label id="pairingFileLabel" hidden>Use QR image<input id="pairingFile" type="file" accept="image/*" /></label>
            <figure id="pairingQr" hidden>
              <img id="pairingImage" alt="Offline pairing QR code" />
              <figcaption id="pairingCaption" />
              <button id="copyInvite" hidden>Copy invite</button>
            </figure>
            <div id="guestPaste" hidden>
              <label>Paste host invite<input id="offlineInput" autoCapitalize="off" spellCheck={false} /></label>
              <button id="useCode">Use invite</button>
            </div>
            <p id="offlineStatus" role="status" />
          </div>
        <button id="start" className="primary-action" hidden>Start match</button>
      </section>
      <a className="credits" href="/assets/credits.txt">Asset credits</a>
    </section>
    <section className="arena" aria-label="Camera arena">
      <div className="training-scene" aria-hidden="true"><span /><span /><span /></div>
      <video id="camera" autoPlay playsInline muted hidden />
      <div className="hud">
        <div className="hud-identity">
          <strong>tanGun</strong><span className="pill" id="score">100 HP</span><small id="matchLatency">RTT —</small>
        </div>
        <div className="hud-map"><span>Minimap</span><canvas id="map" width="110" height="86" aria-label="Minimap" /></div>
      </div>
      <div className="center" id="aim" aria-hidden="true"><div className="target" id="target">+</div><small id="hp" /></div>
      <nav className="utility-controls" aria-label="Camera"><button id="cam" hidden>Enable camera</button></nav>
      <div className="controls">
        <div className="equipment">
          <div className="equipment-actions"><button id="slot">Switch weapon</button><button id="reload">Reload</button><button id="auto" hidden>Auto: off</button></div>
          <div className="magazine-readout"><p id="ammo" /></div>
        </div>
        <div className="combat">
          <button id="fire" className="fire"><span aria-hidden="true" />Fire</button>
        </div>
      </div>
      <p className="status" id="status" role="status" />
    </section>
    <div className="orientation-message" role="status"><strong>Rotate your device</strong><span>tanGun plays in landscape.</span></div>
  </main>;
}







