'use client';

import { useEffect, useRef, useState } from 'react';

export default function Game() {
  const started = useRef(false);
  const [menu, setMenu] = useState(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    import('../game/browser').catch((error) => console.error('tanGun initialization failed:', error));
  }, []);

  function toggleMenu(name) {
    setMenu(current => current === name ? null : name);
  }

  return (
    <main className="game-shell">
      <section className="arena" aria-label="Camera arena">
        <div className="training-scene" aria-hidden="true"><span /><span /><span /></div>
        <video id="camera" autoPlay playsInline muted hidden />
        <div className="hud">
          <div className="hud-identity">
            <strong>tanGun</strong>
            <span className="pill" id="score">100 HP · 0 eliminations</span>
          </div>
          <div className="hud-map">
            <span>Minimap</span>
            <canvas id="map" width="110" height="86" aria-label="Practice minimap" />
          </div>
        </div>
        <div className="center" id="aim" aria-hidden="true">
          <div className="target" id="target">+</div>
          <small id="hp">TARGET · 100 HP</small>
        </div>

        <nav className="utility-controls" aria-label="Game menu">
          <button id="cam">Enable camera</button>
          <button aria-expanded={menu === 'loadout'} onClick={() => toggleMenu('loadout')}>Loadout</button>
          <button aria-expanded={menu === 'room'} onClick={() => toggleMenu('room')}>Local room</button>
        </nav>

        <div className="controls">
          <div className="equipment">
            <div className="equipment-actions">
              <button id="slot">Switch weapon</button>
              <button id="reload">Reload</button>
              <button id="auto" hidden>Auto: off</button>
            </div>
            <div className="magazine-readout"><p id="ammo" /></div>
          </div>
          <div className="combat">
            <div className="throwables">
              <button id="frag">Frag ×1</button>
              <button id="stun">Stun ×1</button>
            </div>
            <button id="fire" className="fire"><span aria-hidden="true" />Fire</button>
          </div>
        </div>
        <p className="status" id="status" role="status">Practice target ready.</p>

        <aside className="loadout-panel panel" aria-label="Loadout" hidden={menu !== 'loadout'}>
          <h1>Loadout</h1>
          <label>Primary<select id="primary"><option>Shotgun</option><option>Rifle</option></select></label>
          <label>Secondary<select id="secondary"><option>Pistol</option><option>Revolver</option></select></label>
          <a href="/assets/credits.txt">Asset credits</a>
        </aside>
        <section className="rooms panel" aria-label="Local room" hidden={menu !== 'room'}>
          <button id="host">Create local room</button>
          <input id="code" inputMode="numeric" maxLength={6} placeholder="Room code" aria-label="Room code" />
          <button id="join">Preview join</button>
          <p className="muted" id="room" role="status">Loading local room controls…</p>
        </section>
      </section>
      <div className="orientation-message" role="status">
        <strong>Rotate your device</strong>
        <span>tanGun plays in landscape.</span>
      </div>
    </main>
  );
}


