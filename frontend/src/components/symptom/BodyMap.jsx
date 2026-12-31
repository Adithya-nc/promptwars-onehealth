import { useEffect, useRef, useState } from 'react'
import { Scene, OrthographicCamera, Mesh, BufferGeometry, Float32BufferAttribute, Color, MeshLambertMaterial, AmbientLight, DirectionalLight } from 'three'
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js'
import { findRegions } from './regions'

function createFigure(regions, host) {
  const renderer = new SVGRenderer()
  renderer.setSize(260, 340)
  const scene = new Scene()
  scene.background = null
  const camera = new OrthographicCamera(-2.6, 2.6, 3.4, -3.4, 0.1, 30)
  camera.position.z = 10
  const light = new DirectionalLight(0xffffff, 1.7)
  light.position.set(-4, 6, 5)
  scene.add(light, new AmbientLight(0xffffff, 1.4))
  // Join elliptical cross sections to form continuous, independently shaded areas.
  // Each row describes y, x offset, width radius, depth radius, region below, z offset.
  const vertices = []
  const colors = []
  const blue = new Color(0x4284ad)
  const orange = new Color(0xff532b)
  function surface(rows, side = 0, slices = 20) {
    function point([y, x, radius, depth, , z = 0], angle) {
      return [side * x + radius * Math.sin(angle), y, z + depth * Math.cos(angle)]
    }
    for (let j = 1; j < rows.length; j++) {
      const upper = rows[j - 1]
      const lower = rows[j]
      for (let i = 0; i < slices; i++) {
        const a = i * 2 * Math.PI / slices
        const b = (i + 1) * 2 * Math.PI / slices
        const rear = Math.cos((a + b) / 2) < 0
        const name = !side && rear && ['Chest', 'Abdomen'].includes(upper[4]) ? 'Back' : upper[4]
        const label = (side > 0 ? 'left ' : 'right ') + name.toLowerCase()
        const marked = regions.includes(name) || (side && regions.includes(label))
        const tone = marked ? orange : blue
        const top = point(upper, a)
        const bottom = point(lower, b)
        vertices.push(...top, ...point(lower, a), ...bottom, ...top, ...bottom, ...point(upper, b))
        for (let k = 0; k < 6; k++) colors.push(tone.r, tone.g, tone.b)
      }
    }
  }
  surface([
    [3.26, 0, 0, 0, 'Head'], [3.22, 0, .18, .2, 'Head'],
    [3.12, 0, .29, .33, 'Head'], [2.94, 0, .35, .39, 'Head'],
    [2.74, 0, .34, .39, 'Head'], [2.53, 0, .28, .32, 'Head', .05],
    [2.41, 0, .19, .25, 'Head', .09], [2.36, 0, .16, .19, 'Neck', .03],
    [2.22, 0, .19, .21, 'Neck'], [2.13, 0, .3, .26, 'Chest'],
    [2.02, 0, .65, .32, 'Chest'], [1.86, 0, .76, .37, 'Chest'],
    [1.63, 0, .7, .43, 'Chest'], [1.45, 0, .65, .4, 'Chest'],
    [1.2, 0, .57, .36, 'Abdomen'], [.86, 0, .5, .33, 'Abdomen'],
    [.56, 0, .56, .37, 'Pelvis'], [.24, 0, .64, .41, 'Pelvis'],
    [.03, 0, .63, .4, 'Pelvis'], [-.17, 0, .38, .3, 'Pelvis'], [-.22, 0, 0, 0],
  ])
  surface([[2.89, 0, 0, 0, 'Head', .38], [2.68, 0, .066, .08, 'Head', .395],
    [2.64, 0, .055, .04, 'Head', .36]], 0, 10)
  for (const side of [-1, 1]) {
    surface([[2.88, .326, 0, 0, 'Head'], [2.8, .337, .058, .07, 'Head'],
      [2.64, .32, .028, .04, 'Head'], [2.62, .306, 0, 0]], side, 10)
    surface([
      [2.025, .665, 0, 0, 'Shoulder'], [1.97, .72, .18, .2, 'Shoulder'],
      [1.83, .76, .24, .25, 'Shoulder'], [1.63, .84, .226, .225, 'Arm'],
      [1.32, .94, .195, .2, 'Arm'], [.94, 1.035, .145, .16, 'Arm'],
      [.74, 1.105, .169, .175, 'Arm'], [.52, 1.18, .154, .16, 'Arm', .035],
      [.08, 1.31, .103, .11, 'Hand', .095], [-.09, 1.36, .115, .15, 'Hand', .12],
      [-.32, 1.4, .09, .13, 'Hand', .14], [-.49, 1.42, .04, .08, 'Hand', .17],
      [-.53, 1.42, 0, 0, 'Hand', .17],
    ], side, 16)
    surface([
      [.23, .31, .31, .36, 'Leg'], [-.12, .34, .313, .367, 'Leg'],
      [-.42, .375, .297, .32, 'Leg'], [-.83, .395, .244, .27, 'Leg'],
      [-1.22, .404, .19, .2, 'Knee'], [-1.4, .41, .19, .22, 'Knee', .015],
      [-1.59, .416, .17, .184, 'Leg'], [-1.95, .435, .215, .235, 'Leg', -.055],
      [-2.2, .45, .19, .2, 'Leg', -.06], [-2.69, .46, .116, .13, 'Leg'],
      [-2.84, .46, .12, .14, 'Foot'], [-2.98, .46, .146, .23, 'Foot', .065],
      [-3.08, .475, .17, .36, 'Foot', .19], [-3.18, .475, .17, .365, 'Foot', .19],
      [-3.2, .475, 0, 0, 'Foot', .19],
    ], side, 16)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const material = new MeshLambertMaterial({ vertexColors: true })
  scene.add(new Mesh(geometry, material))
  host.replaceChildren(renderer.domElement)
  return {
    draw(angle) {
      const radians = angle * Math.PI / 180
      camera.position.set(-10 * Math.sin(radians), 0, 10 * Math.cos(radians))
      camera.lookAt(0, 0, 0)
      light.position.set(-4, 6, 5).applyAxisAngle(camera.up, -radians)
      renderer.render(scene, camera)
      renderer.domElement.style.backgroundColor = 'transparent'
    },
    dispose() {
      renderer.domElement.remove()
      geometry.dispose()
      material.dispose()
    },
  }
}

export default function BodyMap({ symptoms }) {
  const regions = findRegions(symptoms)
  const [angle, setAngle] = useState(regions.includes('Back') ? 180 : 0)
  const host = useRef(null)
  const figure = useRef(null)
  useEffect(() => {
    figure.current = createFigure(findRegions(symptoms), host.current)
    return () => figure.current.dispose()
  }, [symptoms])
  useEffect(() => { figure.current.draw(angle) }, [angle, symptoms])
  return (
    <section className="grid items-center gap-5 rounded-3xl border border-sky-200/40 bg-sky-100/30 p-5 dark:bg-sky-950/30 sm:grid-cols-2">
      <div ref={host} aria-hidden="true" className="flex min-w-0 justify-center [&>svg]:max-w-full" />
      <div className="min-w-0 space-y-4">
        <h3 className="text-lg font-bold">3D symptom map</h3>
        <div className="flex flex-wrap gap-2">
          {regions.map(name => <span key={name} className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold capitalize text-orange-900">{name}</span>)}
        </div>
        <p className="text-sm">{regions.length
          ? 'Orange shows approximate areas associated with your symptoms. Both sides light up when no side is specified. This cannot identify the cause.'
          : 'No specific area identified. For a more precise map, include a location such as “left knee” in your symptoms.'}</p>
        <label className="block text-sm font-semibold">Rotate figure · {angle}°
          <input type="range" min="0" max="360" step="5" value={angle} onChange={e => setAngle(Number(e.target.value))} className="mt-2 block w-full accent-sky-600" />
        </label>
        <div className="flex flex-wrap gap-2">{['Front', 'Side', 'Back'].map((label, i) =>
          <button key={label} onClick={() => setAngle(i*90)} className="rounded-xl border border-sky-500/40 px-3 py-2 text-sm font-semibold">{label}</button>)}</div>
      </div>
    </section>
  )
}
