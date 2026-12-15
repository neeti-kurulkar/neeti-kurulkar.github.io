// Compress room.glb: Draco geometry (KHR_draco_mesh_compression), drop
// textures the site never samples, drop vertex colours. Node names,
// transforms, extras, materials and UVs are kept.
// usage (from the repo root, on the uncompressed Blender export):
//   node tools/compress-room.cjs room-export.glb public/room/room.glb node_modules
// Uses draco3d from node_modules and Python + Pillow (tools/shrink.py) for images.
const fs = require('fs')
const path = require('path')
const [, , IN, OUT, NM] = process.argv
const draco3d = require(path.join(NM, 'draco3d'))
const crypto = require('crypto')
const { execFileSync } = require('child_process')
const os = require('os')
// cap embedded images at 512 px: they only tint the monitor glow, cut out leaves and texture the pillow
function shrink(bytes) {
  const a = path.join(os.tmpdir(), 'glb-in-' + process.pid + '.webp'), b = path.join(os.tmpdir(), 'glb-out-' + process.pid + '.webp')
  fs.writeFileSync(a, bytes)
  execFileSync('python', ['-I', path.join(__dirname, 'shrink.py'), a, b, '512'])
  const out = fs.readFileSync(b)
  return out.length < bytes.length ? out : bytes
}

const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }

function readGlb(buf) {
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'))
  const binStart = 20 + jsonLen + 8
  const binLen = buf.readUInt32LE(20 + jsonLen)
  return { json, bin: buf.slice(binStart, binStart + binLen) }
}

function accessorData(json, bin, ai) {
  const a = json.accessors[ai]
  const bv = json.bufferViews[a.bufferView]
  const n = NUM[a.type]
  const C = COMP[a.componentType]
  const stride = bv.byteStride || n * C.BYTES_PER_ELEMENT
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0)
  const out = new C(a.count * n)
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength)
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType]
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = dv[get](base + i * stride + k * C.BYTES_PER_ELEMENT, true)
  return { a, n, data: out }
}

;(async () => {
  const encoderModule = await draco3d.createEncoderModule({})
  const { json, bin } = readGlb(fs.readFileSync(IN))

  // ---- textures: keep base colour everywhere, the pillow's normal map
  const keepTex = new Set()
  for (const m of json.materials) {
    const pbr = m.pbrMetallicRoughness || {}
    if (pbr.baseColorTexture) keepTex.add(pbr.baseColorTexture.index)
    else delete pbr.baseColorTexture
    if (m.name === 'MAT_pillow' && m.normalTexture) keepTex.add(m.normalTexture.index)
    else delete m.normalTexture
    delete pbr.metallicRoughnessTexture
    delete m.occlusionTexture
    delete m.emissiveTexture
    for (const ext of Object.values(m.extensions || {})) {
      for (const k of Object.keys(ext)) if (/Texture$/.test(k)) delete ext[k]
    }
  }

  // ---- new binary: images we keep + one Draco blob per primitive
  const chunks = []
  let offset = 0
  const newViews = []
  const push = (bytes) => {
    const pad = (4 - (offset % 4)) % 4
    if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad }
    const view = { buffer: 0, byteOffset: offset, byteLength: bytes.length }
    chunks.push(Buffer.from(bytes)); offset += bytes.length
    newViews.push(view)
    return newViews.length - 1
  }

  // remap textures/images
  const texMap = new Map()
  const newTextures = []
  const newImages = []
  const imgMap = new Map()
  const byHash = new Map()
  json.textures.forEach((t, i) => {
    if (!keepTex.has(i)) return
    const src = t.extensions?.EXT_texture_webp?.source ?? t.source
    if (!imgMap.has(src)) {
      const im = json.images[src]
      const bv = json.bufferViews[im.bufferView]
      const bytes = bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)
      const hash = crypto.createHash('sha1').update(bytes).digest('hex')
      if (byHash.has(hash)) imgMap.set(src, byHash.get(hash)) // same picture stored once
      else {
        const small = im.mimeType === 'image/webp' ? shrink(bytes) : bytes
        imgMap.set(src, newImages.length)
        byHash.set(hash, newImages.length)
        newImages.push({ ...im, bufferView: push(small) })
      }
    }
    const nt = JSON.parse(JSON.stringify(t))
    if (nt.extensions?.EXT_texture_webp) nt.extensions.EXT_texture_webp.source = imgMap.get(src)
    if (nt.source !== undefined) nt.source = imgMap.get(src)
    texMap.set(i, newTextures.length)
    newTextures.push(nt)
  })
  const fixTex = (o) => { if (o && o.index !== undefined) o.index = texMap.get(o.index) }
  for (const m of json.materials) {
    fixTex(m.pbrMetallicRoughness?.baseColorTexture)
    fixTex(m.normalTexture)
  }

  // geometry
  const newAccessors = []
  const accMap = new Map()
  const keepAccessor = (ai) => {
    const a = { ...json.accessors[ai] }
    delete a.bufferView; delete a.byteOffset
    newAccessors.push(a)
    return newAccessors.length - 1
  }
  let before = 0
  for (const mesh of json.meshes) {
    for (const prim of mesh.primitives) {
      const enc = new encoderModule.Encoder()
      const builder = new encoderModule.MeshBuilder()
      const dmesh = new encoderModule.Mesh()
      const idx = accessorData(json, bin, prim.indices)
      before += idx.data.byteLength
      const faces = new Uint32Array(idx.data)
      builder.AddFacesToMesh(dmesh, faces.length / 3, faces)
      const ids = {}
      const newAttrs = {}
      for (const [sem, ai] of Object.entries(prim.attributes)) {
        if (/^COLOR_/.test(sem)) continue // vertex colours are not used by the site
        const { a, n, data } = accessorData(json, bin, ai)
        before += data.byteLength
        if (a.componentType !== 5126) throw new Error(`non-float attribute ${sem} on ${mesh.name}`)
        const type = sem === 'POSITION' ? encoderModule.POSITION : sem === 'NORMAL' ? encoderModule.NORMAL : /^TEXCOORD_/.test(sem) ? encoderModule.TEX_COORD : encoderModule.GENERIC
        ids[sem] = builder.AddFloatAttributeToMesh(dmesh, type, a.count, n, data)
        newAttrs[sem] = keepAccessor(ai)
      }
      // precision: 16-bit UVs keep lightmap lookups exact; positions to ~0.1 mm
      enc.SetAttributeQuantization(encoderModule.POSITION, +(process.env.QP || 16))
      enc.SetAttributeQuantization(encoderModule.NORMAL, +(process.env.QN || 12))
      enc.SetAttributeQuantization(encoderModule.TEX_COORD, 16)
      enc.SetAttributeQuantization(encoderModule.GENERIC, 16)
      if (process.env.SEQ) enc.SetEncodingMethod(encoderModule.MESH_SEQUENTIAL_ENCODING)
      enc.SetSpeedOptions(+(process.env.SPD || 3), +(process.env.SPD || 3))
      const out = new encoderModule.DracoInt8Array()
      const len = enc.EncodeMeshToDracoBuffer(dmesh, out)
      if (!len) throw new Error(`Draco failed on ${mesh.name}`)
      const bytes = new Uint8Array(len)
      for (let i = 0; i < len; i++) bytes[i] = out.GetValue(i)
      encoderModule.destroy(out); encoderModule.destroy(dmesh); encoderModule.destroy(builder); encoderModule.destroy(enc)
      const view = push(bytes)
      prim.indices = keepAccessor(prim.indices)
      prim.attributes = newAttrs
      prim.extensions = { ...(prim.extensions || {}), KHR_draco_mesh_compression: { bufferView: view, attributes: ids } }
    }
  }
  // any other accessor users (none expected): fail loudly
  if (json.skins?.length || json.animations?.length) throw new Error('skins/animations not handled')

  json.accessors = newAccessors
  json.bufferViews = newViews
  json.textures = newTextures
  json.images = newImages
  json.buffers = [{ byteLength: offset }]
  json.extensionsUsed = [...new Set([...(json.extensionsUsed || []), 'KHR_draco_mesh_compression'])]
  json.extensionsRequired = [...new Set([...(json.extensionsRequired || []), 'KHR_draco_mesh_compression'])]
  if (!newImages.some((im) => im.mimeType === 'image/webp') && !newTextures.some((t) => t.extensions?.EXT_texture_webp)) {
    json.extensionsUsed = json.extensionsUsed.filter((e) => e !== 'EXT_texture_webp')
    if (json.extensionsRequired) json.extensionsRequired = json.extensionsRequired.filter((e) => e !== 'EXT_texture_webp')
  }

  // write GLB
  let jsonBuf = Buffer.from(JSON.stringify(json), 'utf8')
  jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc((4 - (jsonBuf.length % 4)) % 4, 0x20)])
  let binBuf = Buffer.concat(chunks)
  binBuf = Buffer.concat([binBuf, Buffer.alloc((4 - (binBuf.length % 4)) % 4)])
  const header = Buffer.alloc(12)
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8)
  const jh = Buffer.alloc(8); jh.writeUInt32LE(jsonBuf.length, 0); jh.writeUInt32LE(0x4e4f534a, 4)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(binBuf.length, 0); bh.writeUInt32LE(0x004e4942, 4)
  fs.writeFileSync(OUT, Buffer.concat([header, jh, jsonBuf, bh, binBuf]))
  console.log(`geometry before ${(before / 1e6).toFixed(2)} MB; textures kept ${newTextures.length}/${texMap.size + (json.textures.length - newTextures.length)}; file ${(fs.statSync(IN).size / 1e6).toFixed(2)} MB -> ${(fs.statSync(OUT).size / 1e6).toFixed(2)} MB`)
})().catch((e) => { console.error(e); process.exit(1) })
