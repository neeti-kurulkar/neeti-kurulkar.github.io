/* Each stop: the GLB's CAM_/LOOK_ empties, a horizontal field of view, and a
   horizontal shift of the picture (fraction of the width) so the subject sits
   beside the text instead of under it. Adjust here, not in Blender. */
export const STOPS = {
  hero: { hfov: 84, shift: 0, exp: 1 },
  desk: { hfov: 62, shift: 0.16, exp: 1, cam: [0.95, 1.22, -0.55], look: [-0.35, 1.0, -1.85] },
  projects: { hfov: 72, shift: 0.14, exp: 1, cam: [0.8, 1.26, -0.42], look: [0.86, 0.84, -1.85] },
  skills: { hfov: 60, shift: -0.17, exp: 2.4, cam: [-0.3, 1.38, -0.66], look: [-2.12, 1.32, -0.66] },
  education: { hfov: 46, shift: 0.18, exp: 1.9 },
  experience: { hfov: 44, shift: -0.16, exp: 2.1, cam: [1.86, 1.42, -1.66], look: [2.12, 1.4, -1.2] },
  awards: { hfov: 56, shift: 0, exp: 1.8, cam: [1.05, 1.92, -0.66], look: [2.12, 1.96, -0.66] },
  window: { hfov: 74, shift: -0.1, exp: 1, cam: [0.15, 1.45, -1.05], look: [0.05, 1.62, -3.0] },
}

/* Camera exposure, read by the exposure effect below. */
export const view = { exposure: 1 }
