'use client';

import { useEffect, useRef } from 'react';

export default function Game() {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    import('../game/browser').catch((error) => console.error('tanGun initialization failed:', error));
  }, []);

  return (
    <>
      <header><strong>tanGun</strong><small>Interactive preview</small></header>
      <main>
        <h1>Camera practice</h1>
        <div className="layout">
          <section className="arena" aria-label="Practice arena">
            <video id="camera" autoPlay playsInline muted hidden />
            <div className="hud">
              <span className="pill" id="score">100 HP · 0 eliminations</span>
              <canvas id="map" width="110" height="86" aria-label="Practice minimap" />
            </div>
            <div className="center" id="aim">
              <div className="target" id="target">+</div>
              <small id="hp">TARGET · 100 HP</small>
            </div>
            <div className="controls">
              <button id="cam">Enable camera</button>
              <div><button id="reload">Reload</button> <button id="fire" className="fire">Fire</button></div>
            </div>
          </section>
          <aside className="panel">
            <h2>Loadout</h2>
            <label>Primary<select id="primary"><option>Shotgun</option><option>Rifle</option></select></label>
            <label>Secondary<select id="secondary"><option>Pistol</option><option>Revolver</option></select></label>
            <button id="slot">Switch to secondary</button>
            <button id="auto" hidden>Auto: off</button>
            <p id="ammo" />
            <button id="frag">Frag ×1</button>
            <button id="stun">Stun ×1</button>
            <p className="muted status" id="status" role="status">Practice target ready.</p>
          </aside>
        </div>
        <section className="rooms panel" aria-label="Room flow">
          <button id="host">Create local room</button>
          <input id="code" inputMode="numeric" maxLength={6} placeholder="Room code" aria-label="Room code" />
          <button id="join">Preview join</button>
          <p className="muted" id="room" role="status">Loading the local room controls…</p>
        </section>
      </main>
    </>
  );
}

