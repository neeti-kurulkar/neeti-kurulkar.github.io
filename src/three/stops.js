/* Camera stops, in scroll order. Each has a camera position and a point it
   looks at (three.js coordinates: x right, y up, -z towards the window), a
   horizontal field of view, a sideways shift of the picture (fraction of the
   width, so the subject sits beside the text) and an exposure. Stops without
   cam/look use the GLB's CAM_/LOOK_ empties. Adjust here, not in Blender. */
export const STOPS = {
  // The field of view stays close to 60° everywhere (74° for the wide
  // opening shot): changing it while the camera moves reads as a warp, so
  // framing is done by moving the camera instead.
  hero: { hfov: 74, shift: 0, exp: 1, cam: [0, 1.28, 2.0], look: [0, 1.28, -2.1] },
  projects: { hfov: 62, shift: -0.12, exp: 2.3, cam: [0.55, 1.36, -0.62], look: [-2.12, 1.22, -0.66] },
  research: { hfov: 58, shift: 0.12, exp: 1.1, cam: [-0.05, 1.32, -0.6], look: [-0.62, 1.12, -1.75] },
  skills: { hfov: 62, shift: 0.12, exp: 1, cam: [0.9, 1.32, -0.25], look: [0.9, 0.98, -1.85] },
  education: { hfov: 58, shift: 0.12, exp: 2.0, cam: [-0.1, 1.5, -0.62], look: [-2.06, 1.48, -0.66] },
  experience: { hfov: 58, shift: -0.12, exp: 2.2, cam: [1.44, 1.52, -1.98], look: [2.1, 1.5, -1.2] },
  awards: { hfov: 60, shift: 0.1, exp: 1.9, cam: [0.7, 1.98, -0.66], look: [2.12, 2.0, -0.66] },
  window: { hfov: 64, shift: -0.08, exp: 1, cam: [0.15, 1.45, -0.85], look: [0.05, 1.62, -3.0] },
}

/* The opening shot: close on the glass looking out at the skyline. The
   camera pulls back from here into the hero framing once the room is ready. */
export const INTRO = { hfov: 66, cam: [0.05, 1.5, -1.35], look: [0.05, 1.62, -3.0], seconds: 3.4 }

/* Camera exposure, read by the exposure effect. */
export const view = { exposure: 1 }
