/* Camera stops, in scroll order. Each has a camera position and a point it
   looks at (three.js coordinates: x right, y up, -z towards the window), a
   horizontal field of view, a sideways shift of the picture (fraction of the
   width, so the subject sits beside the text) and an exposure. Stops without
   cam/look use the GLB's CAM_/LOOK_ empties. Adjust here, not in Blender. */
export const STOPS = {
  hero: { hfov: 84, shift: 0, exp: 1 },
  projects: { hfov: 72, shift: -0.16, exp: 2.3, cam: [0.2, 1.36, -0.62], look: [-2.12, 1.22, -0.66] },
  skills: { hfov: 70, shift: 0.16, exp: 1, cam: [0.9, 1.3, -0.5], look: [0.9, 0.98, -1.85] },
  education: { hfov: 62, shift: 0.16, exp: 2.0, cam: [-0.3, 1.5, -0.62], look: [-2.06, 1.48, -0.66] },
  experience: { hfov: 64, shift: -0.15, exp: 2.1, cam: [1.45, 1.44, -1.92], look: [2.12, 1.42, -1.2] },
  awards: { hfov: 64, shift: 0.12, exp: 1.9, cam: [0.82, 1.98, -0.66], look: [2.12, 2.0, -0.66] },
  window: { hfov: 74, shift: -0.1, exp: 1, cam: [0.15, 1.45, -1.05], look: [0.05, 1.62, -3.0] },
}

/* The opening shot: close on the glass looking out at the skyline. The
   camera pulls back from here into the hero framing once the room is ready. */
export const INTRO = { hfov: 58, cam: [0.05, 1.5, -1.35], look: [0.05, 1.62, -3.0], seconds: 3.4 }

/* Camera exposure, read by the exposure effect. */
export const view = { exposure: 1 }
