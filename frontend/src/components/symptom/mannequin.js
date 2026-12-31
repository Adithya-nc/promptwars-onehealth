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
    name, x: side * x, y, z, offset: x, bilateral: !side && x > 0,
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
  const nearest = new Uint16Array(vertices.length / 6)
  const weights = new Float32Array(vertices.length / 6)
  for (let i = 0; i < vertices.length; i += 6) {
    let d = Infinity
    for (let j = 0; j < targets.length; j++) {
      const distance = targets[j].distance(vertices[i], vertices[i+1], vertices[i+2])
      if (distance < d) {
        d = distance
        nearest[i/6] = j
      }
    }
    weights[i/6] = Math.min(4, Math.sqrt(d))
  }

  // Unproject the visible surface only. A highlight behind an arm, for
  // example, must not be selectable through that arm.
  let view
  function pick(col, row) {
    if (!view || col < 0 || row < 0 || col >= width || row >= height) return null
    col = Math.floor(col)
    row = Math.floor(row)
    const depthHere = depth[row*width + col]
    if (!Number.isFinite(depthHere)) return null
    const { scale, axis, center, cos, sin } = view
    const horizontal = (col - width/2) / scale + axis
    const x = horizontal*cos - depthHere*sin
    const z = horizontal*sin + depthHere*cos
    const y = center - (row - height/2)/scale
    let closest = 1.15
    let answer = null
    targets.forEach((area, i) => {
      const distance = area.distance(x, y, z)
      if (distance < closest) {
        closest = distance
        answer = labels[i]
      }
    })
    return answer
  }

  function draw(degrees, focus, { zoom = 1, panX = 0, panY = 0 } = {}) {
    const radians = degrees * Math.PI / 180
    const cos = Math.cos(radians)
    const sin = Math.sin(radians)
    const scale = height * zoom / (focus?.span ?? 198)
    const axis = (focus?.x ?? 0)*cos + (focus?.z ?? 0)*sin - panX*width/scale
    const center = panY*height/scale + (focus ? Math.max(focus.span*.39, Math.min(180-focus.span*.39, focus.y)) : 90)
    view = { axis, center, scale, cos, sin }
    for (let i = 0; i < vertices.length; i += 6) {
      const x = vertices[i], y = vertices[i+1], z = vertices[i+2]
      projected[i] = width/2 + (x*cos + z*sin - axis) * scale
      projected[i+1] = height/2 - (y-center) * scale
      projected[i+2] = z*cos - x*sin

      const nx = vertices[i+3]*cos + vertices[i+5]*sin
      const ny = vertices[i+4]
      const nz = Math.max(0, vertices[i+5]*cos - vertices[i+3]*sin)
      // Soft key, cool bounce and a narrow rim preserve detail in profile.
      const key = Math.max(0, -.56*nx + .71*ny + .43*nz)
      const fill = Math.max(0, .84*nx - .28*ny + .35*nz)
      const spec = Math.max(0, -.32*nx + .41*ny + .85*nz)
      projected[i+3] = .12 + .7*key + .25*fill + .09*nz
      projected[i+4] = 95*(1-nz)**3 + 57*spec**26
      projected[i+5] = weights[i/6]
    }
    image.data.fill(0)
    depth.fill(-Infinity)
    for (let i = 0; i < indices.length; i += 3) {
      triangle(indices[i]*6, indices[i+1]*6, indices[i+2]*6)
    }
    context.putImageData(image, 0, 0)

    // Anchor leaders to visible vertices near the middle of each area.
    const pins = []
    if (!focus && zoom === 1 && targets.length) {
      const anchors = targets.map(target => ({
        x: width/2 + ((target.bilateral ? target.offset : target.x)*cos + target.z*sin)*scale,
        y: height/2 - (target.y-center)*scale,
      }))
      for (let i = 0; i < weights.length; i++) {
        if (weights[i] > .98) continue
        const j = nearest[i]
        const x = projected[6*i], y = projected[6*i+1]
        const z = depth[Math.round(y)*width + Math.round(x)]
        if (Math.abs(z - projected[6*i+2]) > .6) continue
        const dx = x - anchors[j].x
        const dy = y - anchors[j].y
        const score = (dx*dx + dy*dy)/(scale*scale) + 8*weights[i]
        if (!pins[j] || pins[j].score > score) pins[j] = { x: x/width, y: y/height, score }
      }
    }
    return pins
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
        const light = w*p[a+3] + u*p[b+3] + v*p[c+3]
        const shine = w*p[a+4] + u*p[b+4] + v*p[c+4]
        // Interpolate the distance before shading to keep borders smooth at high zoom.
        const d = w*p[a+5] + u*p[b+5] + v*p[c+5]
        const t = Math.max(0, Math.min(1, (1.21-d)*2.45))
        const heat = t*t*(3-2*t)
        const cool = 1-heat
        image.data[4*at] = cool*(21 + 159*light) + heat*(196 + 90*light) + shine
        image.data[4*at+1] = cool*(71 + 159*light) + heat*(34 + 120*light) + shine
        image.data[4*at+2] = cool*(124 + 127*light) + heat*(6 + 62*light) + shine
        image.data[4*at+3] = 255
      }
    }
  }
  draw.pick = pick
  return draw
}
