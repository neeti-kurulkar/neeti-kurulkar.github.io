import { useSyncExternalStore } from 'react'

/* One small shared state for the DOM and the 3D room.
   project: id of the project whose book is open (null = all on the shelf)
   archive: the open spread of the past-work book (-1 = on the shelf)
   skill:   index of the skill group on the monitors (-1 = the desktop)
   lamp:    the desk lamp, on or off
   ready:   the room has loaded and drawn its first frame
   webgl:   false when the browser cannot draw the room */
const state = { project: null, archive: -1, skill: -1, lamp: true, ready: false, webgl: true }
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
