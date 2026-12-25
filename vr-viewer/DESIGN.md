# Scene lab · anime motion pass 03

A persistent real-time Three.js/WebXR viewer, separate from HyperFrames video
compositions. Supplied models are the focus. Use amber accents, system typography,
a compact dark control panel, and a collapsible mobile panel. No audio.

Normalize each fighter to 1.7 metres tall and provisionally stage the room at
12 metres wide. Two independently rigged Naruto instances wear orange/blue.
Preserve source assets. Default viewpoint is the existing side ledge; Arena view
is an inspection preset. Camera movement is always viewer-directed.

## Choreography

8.8-second shared timeline: crouched guard, step-in strike/block, counter/parry,
side duck, returning strike, jab-cross combination, defensive backstep, committed
closing strike with held contact, recoil, and foot-lift recovery into guard.
Strike segments accelerate into contact; wind-ups and recoveries stay smooth.
Torso-following guard targets keep the non-attacking hand near the face.

Use pelvis translation, two-bone arm/leg IK, explicit lifted/planted foot keys,
and preserved sole orientations. Paired wrists leave approximately 10 cm for
hand geometry. This is authored animation with approximate contacts, not physics.

## Presentation and VR

Small deterministic world-space impact rings/spokes, narrow strike ribbons, and
low-opacity landing dust. A stronger final impact remains localized. Offer an
effects off switch and optional looping (off by default). No screen-wide flash,
camera shake, camera cuts, or automatic spectator motion. Keep Quest 1 cost low.

Immersive entry uses local-floor and preserves the preview eye position and
horizontal heading. Calibrate against the first tracked head pose so seated or
standing eye height does not add an unwanted vertical offset. Keep pitch/roll
natural. Offer Ledge, Arena, and Ringside presets. Entry starts the exchange.
A controller trigger pauses/resumes/replays. Desktop navigation uses OrbitControls
without Pointer Lock. Physical headset movement provides 6DoF; no locomotion or
collision boundary is implemented. Headset performance needs user validation.
