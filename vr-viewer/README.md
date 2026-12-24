# AiClip2VR scene lab

Run from the repository root:

```sh
npm ci
npm run dev:vr
```

Open http://127.0.0.1:4173. This viewer serves local Three.js files and the private
prototype assets; it does not require a CDN, API key, or upload.

Required local files (gitignored):

- `video-projects/vr-fight-prototype/assets/environment/naruto_sala_examen_chunnin.glb`
- `video-projects/vr-fight-prototype/assets/characters/naruto_rigged.glb`

Drag to orbit, scroll to zoom, right-drag to pan, WASD to translate the view,
and R to reset. The skeleton toggle exposes the character's rig. Navigation
is free inspection with no collision detection. The character has no animation.
The classroom width is provisionally set to 12 metres and Naruto to 1.7 metres;
these are staging choices, not verified original dimensions.

## Headset access

Immersive VR requires a WebXR-compatible browser and a secure origin (HTTPS,
except trusted loopback). A headset's `localhost` is the headset itself.
To use a standalone headset, serve this app through a trusted HTTPS reverse
proxy or device-development port forwarding. For a LAN reverse proxy, start
with `HOST=0.0.0.0 npm run dev:vr`; only share the app with intended devices.
Plain HTTP on a LAN address will generally not enable WebXR.

Enter VR requests a local-floor reference space. The viewer starts 3.5 metres
in front of Naruto. Physical head movement provides 6DoF; controller locomotion,
teleportation, animation retargeting, and choreography reconstruction are future
stages. A real headset test is required before claiming VR validation.

Keep model licenses and attribution with their local project. Do not commit
private downloaded assets to the repository.
