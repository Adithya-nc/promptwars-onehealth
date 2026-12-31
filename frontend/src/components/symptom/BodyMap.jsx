import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, MoveHorizontal, RotateCcw, ZoomIn, ZoomOut, Plus, Minus } from 'lucide-react'
import { findRegions } from './regions'
import { areaView, createRenderer, loadFigure } from './mannequin'
import './bodyMap.css'

const views = [['Front', 0], ['Right', 90], ['Back', 180], ['Left', 270]]

const home = { zoom: 1, panX: 0, panY: 0 }
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

// Positions are expressed as fractions of the displayed canvas. Zoom around
// the midpoint of the two touches, keeping that surface under the fingers.
function magnify(camera, value, x = 0, y = 0, dx = 0, dy = 0) {
  const zoom = clamp(value, 1, 3)
  const limit = (zoom - 1) / 2
  const ratio = zoom / camera.zoom
  return {
    zoom,
    panX: clamp(x + dx + (camera.panX - x)*ratio, -limit, limit),
    panY: clamp(y + dy + (camera.panY - y)*ratio, -limit, limit),
  }
}

function Markers({ pins, labels, onSelect }) {
  const rows = [[], []]
  return pins.map(({ x, y }, i) => {
    // Keep midline labels on the same side when the mesh shifts by a pixel.
    const side = x < .47 ? 0 : 1
    const edge = side ? .91 : .09
    const desired = clamp(y, .16, .89)
    const lineY = [0, .12, -.12, .24, -.24].map(offset => desired + offset)
      .find(candidate => candidate >= .16 && candidate <= .89 &&
        rows[side].every(row => Math.abs(row-candidate) >= .115))
    if (lineY === undefined) return null
    rows[side].push(lineY)
    return (
      <div key={labels[i]} className="body-leader">
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points={`${x*100},${y*100} ${(x+edge)*50},${lineY*100} ${edge*100},${lineY*100}`}
            fill="none" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        </svg>
        <span style={{ left: x*100+'%', top: y*100+'%' }} />
        <button type="button" style={{ left: edge*100+'%', top: lineY*100+'%' }}
          aria-label={'Zoom to ' + labels[i]} title={labels[i]} onClick={() => onSelect(labels[i])}>
          {i + 1}
        </button>
      </div>
    )
  })
}

function Model({ labels, angle, focus, onRotate, onSelect, camera, onCamera }) {
  const canvas = useRef(null)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const [renderer, setRenderer] = useState(null)
  const [failed, setFailed] = useState(false)
  const [pins, setPins] = useState([])

  useEffect(() => {
    let active = true
    loadFigure().then(mesh => {
      if (!active) return
      const draw = createRenderer(canvas.current, mesh, labels)
      setRenderer(() => draw)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [labels])

  useEffect(() => {
    if (!renderer) return
    const frame = requestAnimationFrame(() => {
      setPins(renderer(angle, focus ? areaView(focus) : null, camera))
    })
    return () => cancelAnimationFrame(frame)
  }, [renderer, angle, focus, camera])

  function measure() {
    const [a, b = a] = pointers.current.values()
    return { x: (a.x+b.x)/2, y: (a.y+b.y)/2, distance: Math.hypot(b.x-a.x, b.y-a.y) }
  }

  function start(event) {
    if (event.button !== 0 || pointers.current.size >= 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    gesture.current = { ...measure(), angle, camera, moved: pointers.current.size === 2 }
  }

  function move(event) {
    const start = gesture.current
    if (!pointers.current.has(event.pointerId) || !start) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const point = measure()
    if (!start.moved && Math.hypot(point.x-start.x, point.y-start.y) < 5) return
    start.moved = true
    const rect = event.currentTarget.getBoundingClientRect()
    const dx = (point.x-start.x) / rect.width
    const dy = (point.y-start.y) / rect.height
    if (pointers.current.size === 2 || start.camera.zoom > 1) {
      const ratio = start.distance ? point.distance/start.distance : 1
      onCamera(magnify(start.camera, start.camera.zoom*ratio,
        (start.x-rect.left)/rect.width-.5, (start.y-rect.top)/rect.height-.5, dx, dy))
    } else {
      onRotate((Math.round(start.angle + dx*300) % 360 + 360) % 360)
    }
  }

  function finish(event) {
    if (!pointers.current.delete(event.pointerId)) return
    const start = gesture.current
    gesture.current = null
    if (event.type !== 'pointerup' || !start || start.moved || !renderer) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX-rect.left)/rect.width * event.currentTarget.width
    const y = (event.clientY-rect.top)/rect.height * event.currentTarget.height
    if (Math.hypot(event.clientX-start.x, event.clientY-start.y) >= 5) return
    const label = renderer.pick(x, y)
    if (label) onSelect(label)
  }

  return (
    <div className="body-viewport">
      {!renderer && <p role="status" className="absolute max-w-56 text-center text-sm">
        {failed ? 'The figure could not load. Your reported areas are listed here.' : 'Loading figure…'}
      </p>}
      {camera.zoom === 1 && !focus && <div aria-hidden="true" className="body-platform" />}
      <canvas ref={canvas} width="660" height="900" aria-hidden="true"
        className="relative touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={start} onPointerMove={move} onPointerUp={finish}
        onPointerCancel={finish} onLostPointerCapture={finish} />
      {!focus && camera.zoom === 1 && <Markers pins={pins} labels={labels} onSelect={onSelect} />}
    </div>
  )
}

function Viewer({ labels }) {
  const initial = labels.some(label => areaView(label).angle === 180) ? 180 : 0
  const [angle, setAngle] = useState(initial)
  const [camera, setCamera] = useState(home)
  const [focus, setFocus] = useState(null)
  const marked = useMemo(() => focus ? [focus] : labels, [focus, labels])
  const direction = angle % 360
  const bothSides = labels.some(label => areaView(label).bilateral)
  const view = views.find(([, degrees]) => degrees === direction)?.[0]
  function reset() {
    setCamera(home)
    setAngle(initial)
    setFocus(null)
  }

  function select(label) {
    if (label === focus) return reset()
    setCamera(home)
    setFocus(label)
    setAngle(areaView(label).angle)
  }

  return (
    <section className="body-map" aria-label="3D symptom map">
      <div className="body-stage" data-focused={Boolean(focus) || camera.zoom > 1}>
        <span className="pointer-events-none absolute top-4 left-4 z-20 rounded bg-white/80 px-1.5 py-1 text-xs font-semibold text-sky-900">
          {view ? view + ' view' : angle + '°'}
        </span>
        <button type="button" aria-label="Reset body view" onClick={reset}
          className="absolute top-3 right-3 z-20 rounded-full border border-sky-400/25 bg-white/90 p-2.5 text-blue-800 hover:bg-white">
          <RotateCcw size={16} />
        </button>
        <Model labels={marked} angle={angle} focus={focus} onRotate={setAngle}
          camera={camera} onCamera={setCamera} onSelect={select} />
        <div className="body-tools">
          <button type="button" aria-label="Zoom out" disabled={camera.zoom === 1 && !focus}
            onClick={() => camera.zoom === 1 ? reset() : setCamera(magnify(camera, camera.zoom-.5))}><Minus size={16} /></button>
          <span>{Math.round(camera.zoom * (focus ? 198 / areaView(focus).span : 1) * 100)}%</span>
          <button type="button" aria-label="Zoom in" disabled={camera.zoom === 3}
            onClick={() => setCamera(magnify(camera, camera.zoom+.5))}><Plus size={16} /></button>
        </div>
        <span className="body-hint">
          <MoveHorizontal size={15} /> {camera.zoom > 1 ? 'Drag to pan' : 'Drag to rotate'}
        </span>
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-4 p-4 sm:gap-5 sm:p-7">
        <div>
          <h3 className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
            <Box className="text-blue-600 dark:text-blue-400" size={22} /> 3D symptom map
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {focus ? 'Select the same area again to return to the full figure.' : labels.length
              ? 'Tap an orange area or its label to see a closer view. Pinch to zoom.'
              : 'No specific area identified. Include a location like “left knee” to highlight it here.'}
          </p>
        </div>
        {labels.length > 0 && (
          <div>
            <div className="flex flex-wrap gap-2">
              {labels.map((label, i) => (
                <button type="button" key={label} aria-pressed={focus === label}
                  onClick={() => select(label)} className="body-area">
                  <span className="body-index" aria-hidden="true">{i + 1}</span>
                  <span>{label}</span>
                  {focus === label ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
                </button>
              ))}
            </div>
            {bothSides && !focus && (
              <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                Both sides are shown if you didn’t specify a side.
              </p>
            )}
          </div>
        )}
        <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
          <label className="block text-sm font-semibold">
            <span className="flex justify-between">Rotation <span className="tabular-nums">{angle}°</span></span>
            <input aria-label="Rotate figure" type="range" min="0" max="360" step="1"
              value={angle} onChange={e => setAngle(Number(e.target.value))}
              className="mt-1 block h-6 w-full cursor-pointer accent-blue-600" />
          </label>
          <div className="body-presets">
            {views.map(([label, degrees]) =>
              <button key={label} type="button" aria-pressed={direction === degrees}
                onClick={() => setAngle(degrees)}>{label}</button>)}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
          Highlights show approximate locations based on your entries. They cannot identify the cause.
        </p>
      </div>
    </section>
  )
}

export default function BodyMap({ symptoms }) {
  const labels = useMemo(() => findRegions(symptoms), [symptoms])
  return <Viewer key={labels.join(',')} labels={labels} />
}
