import { useSyncExternalStore } from 'react'

/* One small shared state for the DOM and the 3D room.
   project: id of the project on the monitors (null = the default code screen)
   skill:   index of the skill group whose books are pulled out (-1 = none)
   lamp:    the desk lamp, on or off
   ready:   the room has loaded and drawn its first frame
   webgl:   false when the browser cannot draw the room */
const state = { project: null, skill: -1, lamp: true, ready: false, webgl: true }
const listeners = new Set()

export function set(patch) {
  let changed = false
  for (const k in patch) if (state[k] !== patch[k]) { state[k] = patch[k]; changed = true }
  if (changed) listeners.forEach((l) => l())
}

export function get() {
  return state
}

function subscribe(l) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore(pick) {
  return useSyncExternalStore(subscribe, () => pick(state))
}
