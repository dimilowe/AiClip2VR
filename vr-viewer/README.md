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

The scene contains two independently rigged instances of the supplied Naruto
model, with orange and blue clothing to distinguish them. No second download
is required. Ledge view is the default; Arena view moves closer for inspection,
and Ringside view places you beside the action.
Drag to orbit, scroll to zoom, right-drag to pan, WASD to translate the view,
and R to return to the ledge. Desktop navigation has no collision detection.
The skeleton toggle shows both rigs.

Play exchange starts a 8.8-second sequence: crouched guard, orange step-in
punch, blue block, counter/parry, a high strike that orange ducks sideways, a
returning strike, jab-cross combination, defensive retreat, and a driving final
clash before stepping back into guard. Play/Pause, scrubbing, and
1× / 0.5× / 0.25× playback are available. Fighting stance resets the exchange;
Rest pose restores both source poses. Loop exchange repeats continuously and is
off by default. Guard hands follow the torso during footwork.

The choreography is authored locally with a shared clock, model-specific bone
mapping, and two-bone arm IK. No animation service or downloaded motion is used.
The room width is provisionally 12 metres and each character 1.7 metres tall.
These are staging choices, not verified original dimensions.

## Headset access

Immersive VR requires a WebXR-compatible browser and a secure origin (HTTPS,
except trusted loopback). A headset's `localhost` is the headset itself.
To use a standalone headset, serve this app through a trusted HTTPS reverse
proxy or device-development port forwarding. For a LAN reverse proxy, start
with `HOST=0.0.0.0 npm run dev:vr`; only share the app with intended devices.
Plain HTTP on a LAN address will generally not enable WebXR.

Enter VR preserves the preview camera's selected eye position and horizontal
facing direction. Move/zoom the preview first, or choose Ringside view for an
immediate close-up. The first tracked headset pose calibrates the viewer rig,
including real seated/standing eye height and initial head position. Real head
pitch and roll remain natural; the preview's camera tilt is not imposed on VR.
Physical head movement remains 1:1. The exchange starts after entry.

Ledge view remains an optional preset: its floor is approximately y=3.52 m,
above the arena floor at y=0.99 m. Either controller trigger pauses/resumes or
replays the exchange. Exit restores the chosen desktop view. Alignment math has
unit coverage; the new entry behavior needs an actual headset check.

Controller locomotion, teleportation, general animation retargeting, and
reference-footage choreography reconstruction remain future stages.

Keep model licenses and attribution with their local project. Do not commit
private downloaded assets to the repository.

## Custom motion scope

The exchange coordinates hips, bent knees, foot lifts and plants, arms, head,
torso twist, and recoil. Two-bone leg IK tracks authored ankle targets while
preserving the source sole orientation. Paired wrists keep approximately 10 cm
separation at six staged contacts, allowing space for the hand meshes.
Impact effects toggles small world-space rings/streaks, narrow strike ribbons, and landing dust. There
is no camera shake, global flash, or audio. This remains a hand-authored motion
study with approximate contacts, not collision physics or captured choreography. The motion module assumes the
supplied Naruto rig at the staged scale; its target points follow each actor's
position and facing direction.

To repeat headless checks with Pointer Lock disabled:

```sh
CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node scripts/review-vr.mjs
```

Review frames and verification notes stay under the gitignored prototype project.

## Temporary wireless headset link

With the user's approval to relay the viewer/models through Cloudflare, install
Cloudflare's official `cloudflared` client and run:

```sh
CLOUDFLARED_PATH=/path/to/cloudflared npm run dev:vr:wireless
```

This starts a separate, loopback-only server on a temporary port and prints a
random access code and an HTTPS `trycloudflare.com` URL. Open that URL in the
headset browser, enter the code, then select Enter VR after the scene loads.
Either controller trigger pauses/resumes/replays the exchange. The desktop
server on port 4173 is independent and stays available.

The URL is externally reachable; access to app files and the two active models
requires pairing. Other private assets are not served. Traffic passes through
Cloudflare. Authentication uses an HttpOnly session cookie, Secure on the HTTPS
relay, with failed-code rate limiting. Keep the URL/code private. Stop the
wireless process with Ctrl+C to close its server and tunnel. Restarting generates
a new URL and code. This is temporary development access, not a deployment.
