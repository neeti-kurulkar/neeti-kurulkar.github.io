import * as THREE from 'three'
import { useMemo } from 'react'

/* World positions of the GLB's named empties: camera stops and content slots. */
export function useAnchors(scene) {
  return useMemo(() => {
    const out = {}
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (/^(CAM_|LOOK_|CRATE_|SHELF_\d|HOOK_\d_anchor|AWARD_)/.test(o.name)) {
        out[o.name] = o.getWorldPosition(new THREE.Vector3())
      }
    })
    return out
  }, [scene])
}
