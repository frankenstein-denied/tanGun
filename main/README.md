# tanGun

## Local preview

From `main/`, run `npm install` and `npm run dev`. To run the production build locally, use `npm run build` and `npm start`. With no Firebase credentials, a single Next.js process holds the development room directory in memory.

## Vercel

Set the Vercel project root to `main` and leave the Next.js framework preset enabled. The game uses the dynamic `/api/lobbies` route for room discovery and WebRTC signaling.

Create a Firebase Realtime Database with direct client reads and writes denied. The Next.js server accesses it through Firebase Admin. Configure these server-only environment variables using `.env.example` as the template.

- `FIREBASE_DATABASE_URL` is the Realtime Database URL.
- `FIREBASE_SERVICE_ACCOUNT_JSON` is the service-account JSON for the Firebase project.
- `LOBBY_NETWORK_SALT` is a private random value shared by instances of the deployment.

The hosted directory groups rooms by the public network address reported by Vercel. A visible room still needs a direct WebRTC connection between devices. Networks with client isolation, VPNs, or different public egress addresses can prevent discovery or joining. Internet access is required to open the hosted app and pair peers. Firebase carries room metadata and pairing messages. Gameplay and RTT pings travel over the direct data channel. Strict offline room discovery is deferred to the native LAN implementation.

The lobby allows 15 players total. A host can start with two or more connected players. RTT is the elapsed time for a ping and reply over the WebRTC data channel. It excludes camera and rendering delay.

### Offline browser pairing

Open the app over HTTPS on each device while still online. Under Local, wait for **Offline pairing ready on this device** before disconnecting the internet. Stay connected to the same Wi-Fi or hotspot.

Choose **Create offline game** on the host and **Join by pairing code** on the guest. The host makes one QR invite per guest. The guest scans the invite or pastes the copied invite token. The host scans the guest reply QR. The six-digit room number identifies the room on screen. This path uses direct WebRTC without Firebase or online discovery. The hosted room list still needs Firebase and internet. Native LAN discovery remains a separate implementation.



### One-scan invites and camera aiming

Create a game through the Local room directory. Scan the host lobby QR with the guest phone's camera app to open the invite and join automatically. This uses the configured signaling service. The manual QR exchange remains available when the internet is disconnected.

Under Player aiming marker, each joined player can download their marker to print or display on a second screen. Aim the center reticle at a registered opponent marker. Health appears after the host confirms a hit. Hold Switch weapon to equip a grenade and use Fire to throw it.
