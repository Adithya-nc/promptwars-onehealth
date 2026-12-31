import { useEffect, useMemo, useRef, useState } from 'react'
import { Box, MoveHorizontal, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { findRegions } from './regions'
import { areaView, createRenderer, loadFigure } from './mannequin'
import './bodyMap.css'

const views = [['Front', 0], ['Right', 90], ['Back', 180], ['Left', 270]]

function Model({ labels, angle, focus, onRotate }) {
  const canvas = useRef(null)
  const drag = useRef(null)
  const [renderer, setRenderer] = useState(null)
  const [failed, setFailed] = useState(false)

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
    const frame = requestAnimationFrame(() => renderer(angle, focus ? areaView(focus) : null))
    return () => cancelAnimationFrame(frame)
  }, [renderer, angle, focus])

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, angle, id: event.pointerId }
  }

  function move(event) {
    if (drag.current?.id !== event.pointerId) return
    const delta = (event.clientX - drag.current.x) * 300 / event.currentTarget.clientWidth
    onRotate((Math.round(drag.current.angle + delta) % 360 + 360) % 360)
  }

  return (
    <>
      {!renderer && <p role="status" className="absolute max-w-56 text-center text-sm">
        {failed ? 'The figure could not load. Your reported areas are listed here.' : 'Loading figure…'}
      </p>}
      <canvas ref={canvas} width="660" height="900" aria-hidden="true"
        className="relative z-10 touch-pan-y cursor-grab active:cursor-grabbing"
        onPointerDown={start} onPointerMove={move}
        onLostPointerCapture={() => { drag.current = null }} />
    </>
  )
}

function Viewer({ labels }) {
  const initial = labels.some(label => areaView(label).angle === 180) ? 180 : 0
  const [angle, setAngle] = useState(initial)
  const [focus, setFocus] = useState(null)
  const marked = useMemo(() => focus ? [focus] : labels, [focus, labels])
  const direction = angle % 360
  const bothSides = labels.some(label => areaView(label).bilateral)
  const view = views.find(([, degrees]) => degrees === direction)?.[0]
  function reset() {
    setAngle(initial)
    setFocus(null)
  }

  function select(label) {
    if (label === focus) return reset()
    setFocus(label)
    setAngle(areaView(label).angle)
  }

  return (
    <section className="body-map" aria-label="3D symptom map">
      <div className="body-stage" data-focused={Boolean(focus)}>
        <span className="pointer-events-none absolute top-4 left-4 z-20 rounded bg-white/80 px-1.5 py-1 text-xs font-semibold text-sky-900">
          {view ? view + ' view' : angle + '°'}
        </span>
        <button type="button" aria-label="Reset body view" onClick={reset}
          className="absolute top-3 right-3 z-20 rounded-full border border-sky-400/25 bg-white/90 p-2.5 text-blue-800 hover:bg-white">
          <RotateCcw size={16} />
        </button>
        {!focus && <div aria-hidden="true" className="body-platform" />}
        <Model labels={marked} angle={angle} focus={focus} onRotate={setAngle} />
        {!focus && (direction === 0 || direction === 180) && (
          <div className="body-sides" aria-hidden="true">
            <span>{direction ? 'L' : 'R'}</span><span>{direction ? 'R' : 'L'}</span>
          </div>
        )}
        <span className="pointer-events-none absolute bottom-3 z-10 inline-flex items-center gap-1.5 text-xs font-medium">
          <MoveHorizontal size={16} /> Drag to rotate
        </span>
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-4 p-4 sm:gap-5 sm:p-7">
        <div>
          <h3 className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
            <Box className="text-blue-600 dark:text-blue-400" size={22} /> 3D symptom map
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {focus ? 'Select the same area again to return to the full figure.' : labels.length
              ? 'Orange marks approximate areas linked to your symptoms. Select an area to zoom in.'
              : 'No specific area identified. Include a location like “left knee” to highlight it here.'}
          </p>
        </div>
        {labels.length > 0 && (
          <div>
            <div className="flex flex-wrap gap-2">
              {labels.map(label => (
                <button type="button" key={label} aria-pressed={focus === label}
                  onClick={() => select(label)} className="body-area">
                  <span className="h-2 w-2 rounded-full bg-orange-500" />
                  {label}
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
          This map illustrates your entries. It cannot determine the cause of symptoms.
        </p>
      </div>
    </section>
  )
}

export default function BodyMap({ symptoms }) {
  const labels = useMemo(() => findRegions(symptoms), [symptoms])
  return <Viewer key={labels.join(',')} labels={labels} />
}
