import modelUrl from '../../assets/mannequin.bin?url'

// Ellipsoids in the mannequin's coordinate system, in cm. The last two
// values are the depth of the highlight and the height of its close-up.
const areas = {
  head: [0, 168, 1, 11, 14, 17, 54],
  neck: [0, 154, 0, 9, 6, 9, 60],
  chest: [0, 134, 10, 20, 14, 13, 81],
  abdomen: [0, 111, 9, 16, 16, 13, 77],
  back: [0, 124, -9, 19, 28, 12, 91],
  pelvis: [0, 93, 0, 21, 12, 15, 81],
  shoulder: [21, 141, 0, 9, 10, 11, 66],
  arm: [28, 119, 0, 10, 25, 10, 85],
  elbow: [27, 119, -1, 7, 7, 7, 60],
  wrist: [36, 96, 3, 5, 5, 6, 57],
  hand: [39, 87, 5, 8, 12, 6, 60],
  leg: [11, 49, 0, 11, 48, 13, 123],
  thigh: [10, 70, 0, 11, 19, 12, 73],
  knee: [10.5, 50, 1, 7, 8, 8, 59],
  calf: [11, 31, -3, 8, 14, 9, 65],
  ankle: [12, 9, -1, 5, 6, 7, 51],
  foot: [13, 5, 6, 7, 8, 15, 56],
}

export function areaView(label) {
  const words = label.toLowerCase().split(' ')
  const name = words.at(-1)
  const [x, y, z, width, height, depth, span] = areas[name]
  const side = words[0] === 'left' ? 1 : words[0] === 'right' ? -1 : 0
  return {
    name, x: side * x, y, z, bilateral: !side && x > 0,
    span: !side && x ? Math.max(span, 3 * x + 28) : span,
    angle: name === 'back' || name === 'calf' ? 180 : 0,
    distance(px, py, pz) {
      const offset = name === 'arm' ? (119 - py) * .33 : 0
      const dx = x ? (side ? side * px : Math.abs(px)) - x - offset : px
      return (dx / width) ** 2 + ((py - y) / height) ** 2 + ((pz - z) / depth) ** 2
    },
  }
}

let pending
export function loadFigure() {
  if (!pending) {
    pending = fetch(modelUrl).then(response => {
      if (!response.ok) throw new Error('Could not load the body model')
      return response.arrayBuffer()
    }).then(buffer => {
      // See scripts/build_body.py for the packed mesh format.
      const count = new DataView(buffer).getUint32(0, true)
      const packed = new Int16Array(buffer, 4, count * 6)
      const vertices = Float32Array.from(packed, (n, i) => n / (i % 6 < 3 ? 128 : 32767))
      return { vertices, indices: new Uint16Array(buffer, 4 + packed.byteLength) }
    }).catch(error => {
      pending = undefined
      throw error
    })
  }
  return pending
}

// Shaded orthographic projection with a depth buffer, including on devices
// without WebGL. Only draw on interaction. No continuous animation loop.
export function createRenderer(canvas, { vertices, indices }, labels) {
  const context = canvas.getContext('2d')
  const width = canvas.width
  const height = canvas.height
  const image = context.createImageData(width, height)
  const depth = new Float32Array(width * height)
  const projected = new Float32Array(vertices.length)
  const targets = labels.map(areaView)
  const weights = new Float32Array(vertices.length / 6)
  for (let i = 0; i < vertices.length; i += 6) {
    let d = Infinity
    for (const target of targets) {
      d = Math.min(d, target.distance(vertices[i], vertices[i+1], vertices[i+2]))
    }
    const t = Math.max(0, Math.min(1, (1.42 - d) / .86))
    weights[i/6] = t*t*(3 - 2*t)
  }

  function draw(degrees, focus) {
    const radians = degrees * Math.PI / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    const scale = height / (focus?.span ?? 198)
    const axis = (focus?.x ?? 0)*cos + (focus?.z ?? 0)*sin
    const center = focus ? Math.max(focus.span*.39, Math.min(180-focus.span*.39, focus.y)) : 90
    for (let i = 0; i < vertices.length; i += 6) {
      const x = vertices[i], y = vertices[i+1], z = vertices[i+2]
      projected[i] = width/2 + (x*cos + z*sin - axis) * scale
      projected[i+1] = height/2 - (y-center) * scale
      projected[i+2] = z*cos - x*sin

      const nx = vertices[i+3]*cos + vertices[i+5]*sin
      const ny = vertices[i+4]
      const nz = Math.max(0, vertices[i+5]*cos - vertices[i+3]*sin)
      const light = Math.max(0, -.49*nx + .68*ny + .54*nz)
      const rim = (1-nz)**3
      const specular = Math.max(0, -.29*nx + .36*ny + .88*nz)**22
      const shine = 63*specular + 68*rim
      const heat = weights[i/6]
      projected[i+3] = (47 + 110*light)*(1-heat) + heat*(210 + 52*light) + shine
      projected[i+4] = (97 + 108*light)*(1-heat) + heat*(48 + 81*light) + shine
      projected[i+5] = (143 + 85*light)*(1-heat) + heat*(21 + 30*light) + shine
    }
    image.data.fill(0)
    depth.fill(-Infinity)
    for (let i = 0; i < indices.length; i += 3) {
      triangle(indices[i]*6, indices[i+1]*6, indices[i+2]*6)
    }
    context.putImageData(image, 0, 0)
  }

  // Interpolate depth and lighting across each projected triangle.
  function triangle(a, b, c) {
    const p = projected
    const x = p[a], y = p[a+1]
    const bx = p[b]-x, by = p[b+1]-y, cx = p[c]-x, cy = p[c+1]-y
    const det = bx*cy - cx*by
    if (Math.abs(det) < .001) return
    const x0 = Math.max(0, Math.ceil(Math.min(x, p[b], p[c])))
    const x1 = Math.min(width-1, Math.floor(Math.max(x, p[b], p[c])))
    const y0 = Math.max(0, Math.ceil(Math.min(y, p[b+1], p[c+1])))
    const y1 = Math.min(height-1, Math.floor(Math.max(y, p[b+1], p[c+1])))
    for (let row = y0; row <= y1; row++) {
      for (let col = x0; col <= x1; col++) {
        const u = ((col-x)*cy - (row-y)*cx) / det
        const v = ((row-y)*bx - (col-x)*by) / det
        const w = 1-u-v
        if (u < 0 || v < 0 || w < 0) continue
        const at = row*width + col
        const z = w*p[a+2] + u*p[b+2] + v*p[c+2]
        if (z <= depth[at]) continue
        depth[at] = z
        for (let k = 0; k < 3; k++) {
          image.data[4*at+k] = w*p[a+3+k] + u*p[b+3+k] + v*p[c+3+k]
        }
        image.data[4*at+3] = 255
      }
    }
  }
  return draw
}
