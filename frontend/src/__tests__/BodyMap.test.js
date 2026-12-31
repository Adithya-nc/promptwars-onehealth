import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { areaView, createRenderer, loadFigure } from '../components/symptom/mannequin'
import { findRegions } from '../components/symptom/regions'

it('distinguishes smaller joints from their neighboring body areas', () => {
  const labels = findRegions(['left elbow', 'right wrist', 'ankles', 'left calf', 'right thigh'])
  expect(labels).toEqual(['left elbow', 'right wrist', 'Ankle', 'left calf', 'right thigh'])
  expect(areaView('left calf').angle).toBe(180)
  expect(areaView('right wrist').distance(-36, 96, 3)).toBe(0)
  expect(areaView('right wrist').distance(36, 96, 3)).toBeGreaterThan(1)
})

it('renders the actual mesh, reverses screen sides on rotation and enlarges focused highlights', async () => {
  const file = readFileSync('src/assets/mannequin.bin')
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true, arrayBuffer: async () => Uint8Array.from(file).buffer,
  })
  const mesh = await loadFigure().finally(() => request.mockRestore())
  const width = 200, height = 280
  const data = new Uint8ClampedArray(width * height * 4)
  const canvas = { width, height, getContext: () => ({
    createImageData: () => ({ data }), putImageData: vi.fn(),
  }) }
  const draw = createRenderer(canvas, mesh, ['left knee'])
  function highlightedPixels() {
    const xs = []
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > data[i + 2]) xs.push((i / 4) % width)
    }
    return xs
  }
  const [knee] = draw(0)
  expect(draw.pick(knee.x*width, knee.y*height)).toBe('left knee')
  expect(draw.pick(width-knee.x*width, knee.y*height)).toBeNull()
  expect(draw.pick(0, 0)).toBeNull()
  const front = highlightedPixels()
  expect(front.length).toBeGreaterThan(50)
  expect(Math.min(...front)).toBeGreaterThan(width / 2)
  const [rear] = draw(180)
  expect(draw.pick(rear.x*width, rear.y*height)).toBe('left knee')
  expect(Math.max(...highlightedPixels())).toBeLessThan(width / 2)
  draw(0, areaView('left knee'))
  expect(highlightedPixels().length).toBeGreaterThan(front.length * 4)
  const chest = createRenderer(canvas, mesh, ['Chest'])
  const [pin] = chest(0)
  expect(chest.pick(pin.x*width, pin.y*height)).toBe('Chest')
  expect(chest(180)).toHaveLength(0)
  expect(chest.pick(pin.x*width, pin.y*height)).toBeNull()
  chest(0, null, { zoom: 2, panX: 0, panY: .35 })
  expect(chest.pick(width/2, height*(.85 - 44/99))).toBe('Chest')
  createRenderer(canvas, mesh, [])(0)
  expect(highlightedPixels()).toHaveLength(0)
})
