// Camera opt-in: theo dõi nét mặt/ánh mắt ngay trong trình duyệt (MediaPipe). Không lưu, không gửi hình trừ khi snapshot() được gọi.
// Không tính tuổi, giới tính, danh tính hay độ hấp dẫn.
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

export type Gaze = 'man_hinh' | 'trai' | 'phai' | 'len' | 'xuong'
export type CamEvent = {
  type: 'present' | 'absent' | 'look_away' | 'look_back' | 'smile' | 'yawn' | 'frown' | 'eyes_closed' | 'head_tilt'
  detail?: string
}
export type CamState = { on: boolean; present: boolean; gaze: Gaze; smiling: boolean; yawning: boolean; frowning: boolean; eyesClosed: boolean }

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const FRAME_MS = 125 // ~8 fps
const HOLD_MS = 1200 // trạng thái phải giữ ngần này mới bắn sự kiện
const MIN_GAP_MS = 8000 // cùng loại sự kiện cách nhau tối thiểu

let landmarker: FaceLandmarker | null = null
let stream: MediaStream | null = null
let vid: HTMLVideoElement | null = null
let raf = 0
let lastFrame = 0
const listeners = new Set<(e: CamEvent) => void>()
const state: CamState = { on: false, present: false, gaze: 'man_hinh', smiling: false, yawning: false, frowning: false, eyesClosed: false }

// debounce: mỗi cờ có since (lúc bắt đầu đúng) và lastFire
const since: Record<string, number> = {}
const lastFire: Record<string, number> = {}
let baseYaw = 0, basePitch = 0, baseN = 0

export function onCameraEvent(cb: (e: CamEvent) => void): () => void {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}
export function cameraState(): CamState { return { ...state } }

function emit(e: CamEvent, now: number) {
  if (now - (lastFire[e.type] ?? -1e9) < MIN_GAP_MS) return
  lastFire[e.type] = now
  listeners.forEach((cb) => { try { cb(e) } catch { /* bỏ qua lỗi của người nghe */ } })
}

// cờ `key` đang đúng/sai; trả true đúng 1 lần khi đã giữ đủ HOLD_MS (hoặc holdMs tuỳ chọn)
function held(key: string, cond: boolean, now: number, holdMs = HOLD_MS): boolean {
  if (!cond) { delete since[key]; return false }
  if (since[key] === undefined) since[key] = now
  if (now - since[key] >= holdMs) { since[key] = Infinity; return true }
  return false
}

function bs(cats: { categoryName: string; score: number }[]) {
  const m: Record<string, number> = {}
  cats.forEach((c) => { m[c.categoryName] = c.score })
  return (k: string) => m[k] ?? 0
}

function step(now: number) {
  if (!landmarker || !vid || vid.readyState < 2) return
  const res = landmarker.detectForVideo(vid, now)
  const lm = res.faceLandmarks?.[0]
  if (!lm) {
    state.smiling = state.yawning = state.frowning = state.eyesClosed = false
    for (const k of ['smile', 'yawn', 'frown', 'eyes', 'away', 'back', 'tilt']) delete since[k]
    if (state.present && held('absent', true, now)) { state.present = false; emit({ type: 'absent' }, now) }
    return
  }
  delete since['absent']
  if (!state.present) { state.present = true; emit({ type: 'present' }, now) }

  const b = bs(res.faceBlendshapes?.[0]?.categories ?? [])
  // tư thế đầu từ landmark: mũi (1) so với 2 khoé mắt ngoài (33, 263)
  const a = lm[33], c = lm[263], n = lm[1]
  const eyeDist = Math.hypot(c.x - a.x, c.y - a.y) || 1
  const yaw = -((n.x - (a.x + c.x) / 2) / eyeDist) // + = quay sang phải (trong gương)
  const pitch = (n.y - (a.y + c.y) / 2) / eyeDist // + = cúi
  if (baseN < 25) { baseYaw += yaw / 25; basePitch += pitch / 25; baseN++ }
  const dy = baseN < 25 ? 0 : yaw - baseYaw
  const dp = baseN < 25 ? 0 : pitch - basePitch

  const right = (b('eyeLookInLeft') + b('eyeLookOutRight')) / 2
  const left = (b('eyeLookInRight') + b('eyeLookOutLeft')) / 2
  const up = (b('eyeLookUpLeft') + b('eyeLookUpRight')) / 2
  const down = (b('eyeLookDownLeft') + b('eyeLookDownRight')) / 2
  let gaze: Gaze = 'man_hinh'
  if (dy > 0.18 || right > 0.5) gaze = 'phai'
  else if (dy < -0.18 || left > 0.5) gaze = 'trai'
  else if (dp < -0.12 || up > 0.5) gaze = 'len'
  else if (dp > 0.15 || down > 0.55) gaze = 'xuong'

  state.smiling = (b('mouthSmileLeft') + b('mouthSmileRight')) / 2 > 0.55
  state.yawning = b('jawOpen') > 0.6
  state.frowning = (b('browDownLeft') + b('browDownRight')) / 2 > 0.55
  const blink = (b('eyeBlinkLeft') + b('eyeBlinkRight')) / 2 > 0.6
  state.eyesClosed = false

  // nhìn đi chỗ khác / quay lại
  const away = gaze !== 'man_hinh'
  if (held('away', away, now) && state.gaze === 'man_hinh') { state.gaze = gaze; emit({ type: 'look_away', detail: gaze }, now) }
  else if (away && state.gaze !== 'man_hinh') state.gaze = gaze
  if (!away && state.gaze !== 'man_hinh') {
    if (held('back', true, now, 600)) { state.gaze = 'man_hinh'; emit({ type: 'look_back' }, now) }
  } else delete since['back']

  if (held('smile', state.smiling, now)) emit({ type: 'smile' }, now)
  if (held('yawn', state.yawning, now, 900)) emit({ type: 'yawn' }, now)
  if (held('frown', state.frowning, now)) emit({ type: 'frown' }, now)
  if (held('eyes', blink, now, 1200)) { state.eyesClosed = true; emit({ type: 'eyes_closed' }, now) }
  if (blink && since['eyes'] === Infinity) state.eyesClosed = true
  const tilt = Math.abs(Math.atan2(c.y - a.y, c.x - a.x)) > 0.3 // ~17°
  if (held('tilt', tilt, now, 1500)) emit({ type: 'head_tilt' }, now)
}

function loop() {
  raf = requestAnimationFrame(loop)
  const now = performance.now()
  if (now - lastFrame < FRAME_MS) return
  lastFrame = now
  try { step(now) } catch { /* bỏ khung lỗi */ }
}

export async function startCamera(video: HTMLVideoElement): Promise<void> {
  if (state.on) return
  stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
  video.srcObject = stream
  video.muted = true
  video.playsInline = true
  await video.play()
  vid = video
  if (!landmarker) {
    const fileset = await FilesetResolver.forVisionTasks(WASM)
    landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL },
      runningMode: 'VIDEO',
      outputFaceBlendshapes: true,
      numFaces: 1,
    })
  }
  baseYaw = basePitch = baseN = 0
  for (const k in since) delete since[k]
  state.on = true
  state.present = true
  raf = requestAnimationFrame(loop)
}

export function stopCamera() {
  cancelAnimationFrame(raf)
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  if (vid) vid.srcObject = null
  vid = null
  Object.assign(state, { on: false, present: false, gaze: 'man_hinh', smiling: false, yawning: false, frowning: false, eyesClosed: false })
}

/** Ảnh JPEG nhỏ (data URL, chất lượng 0.6) của khung hiện tại, hoặc null nếu camera tắt. Gọi chỉ khi người học đã đồng ý chia sẻ phòng. */
export function snapshot(maxW = 384): string | null {
  if (!vid || !state.on || !vid.videoWidth) return null
  const w = Math.min(maxW, vid.videoWidth)
  const h = Math.round((vid.videoHeight * w) / vid.videoWidth)
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  cv.getContext('2d')!.drawImage(vid, 0, 0, w, h)
  return cv.toDataURL('image/jpeg', 0.6)
}
