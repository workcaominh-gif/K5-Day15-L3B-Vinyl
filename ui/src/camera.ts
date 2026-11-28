// Camera opt-in: theo dõi nét mặt/ánh mắt ngay trong trình duyệt (MediaPipe). Không lưu, không gửi hình trừ khi snapshot() được gọi.
// Không tính tuổi, giới tính, danh tính hay độ hấp dẫn.
import { FaceLandmarker, FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision'

export type Gaze = 'man_hinh' | 'trai' | 'phai' | 'len' | 'xuong'
export type CamEvent = {
  type: 'present' | 'absent' | 'look_away' | 'look_back' | 'smile' | 'yawn' | 'frown' | 'eyes_closed' | 'head_tilt' | 'raise_hand' | 'thumbs_up' | 'peace'
  detail?: string
}
export type CamState = { on: boolean; present: boolean; gaze: Gaze; smiling: boolean; yawning: boolean; frowning: boolean; eyesClosed: boolean; hand?: string }

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const GESTURE_MODEL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task'
const FRAME_MS = 125 // ~8 fps (mặt và tay xen kẽ → mỗi loại ~4 fps khi có model tay)
const HOLD_MS = 1200 // trạng thái phải giữ ngần này mới bắn sự kiện
const MIN_GAP_MS = 8000 // cùng loại sự kiện cách nhau tối thiểu

let landmarker: FaceLandmarker | null = null
let gesturer: GestureRecognizer | null = null
let frameN = 0
let handUntil = 0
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
export function cameraState(): CamState { return { ...state, hand: performance.now() < handUntil ? state.hand : undefined } }

const GAP: Record<string, number> = { raise_hand: 6000, thumbs_up: 5000, peace: 4000 }
function emit(e: CamEvent, now: number) {
  if (now - (lastFire[e.type] ?? -1e9) < (GAP[e.type] ?? MIN_GAP_MS)) return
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

// cử chỉ tay (~4 fps, xen kẽ với khuôn mặt): giơ tay = bàn tay mở/ngón trỏ lên, cổ tay ở nửa trên khung ≥ 0,8 s; ngón cái = Thumb_Up ≥ 0,6 s
function stepHand(now: number) {
  if (!gesturer || !vid || vid.readyState < 2) return
  const r = gesturer.recognizeForVideo(vid, now)
  const g = r.gestures?.[0]?.[0]
  const name = g && g.score > 0.5 ? g.categoryName : ''
  // xoè đủ 5 ngón = giơ tay (ở đâu trong khung cũng được): mô hình nhận Open_Palm, hoặc tự đếm ngón duỗi từ các điểm mốc
  const lm = r.landmarks?.[0]
  let fingers = 0
  if (lm && lm.length >= 21) {
    for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) if (lm[tip].y < lm[pip].y) fingers++
    const dx = (a: number, b: number) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y)
    if (dx(4, 5) > dx(3, 5) * 1.1) fingers++ // ngón cái duỗi ra xa gốc ngón trỏ
  }
  const raised = name === 'Open_Palm' || fingers >= 5
  state.hand = raised ? 'raise' : name === 'Thumb_Up' ? 'thumb' : name === 'Victory' ? 'peace' : undefined
  if (state.hand) handUntil = now + 1500
  if (held('hand_raise', raised, now, 500)) emit({ type: 'raise_hand' }, now)
  if (held('hand_thumb', name === 'Thumb_Up', now, 600)) emit({ type: 'thumbs_up' }, now)
  if (held('hand_peace', name === 'Victory', now, 700)) emit({ type: 'peace' }, now) // chữ V → sang slide sau
}

function step(now: number) {
  if (gesturer && ++frameN % 2 === 0) { stepHand(now); return }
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
  if (!gesturer) {
    try {
      const fs2 = await FilesetResolver.forVisionTasks(WASM)
      gesturer = await GestureRecognizer.createFromOptions(fs2, { baseOptions: { modelAssetPath: GESTURE_MODEL }, runningMode: 'VIDEO', numHands: 1 })
    } catch { gesturer = null /* không tải được model tay: các sự kiện mặt vẫn chạy */ }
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
  Object.assign(state, { on: false, present: false, gaze: 'man_hinh', smiling: false, yawning: false, frowning: false, eyesClosed: false, hand: undefined })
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
