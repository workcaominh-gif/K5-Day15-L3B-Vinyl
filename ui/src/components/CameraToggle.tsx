import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { IconCamera, IconCameraOff } from '@tabler/icons-react'
import { cameraState, onCameraEvent, startCamera, stopCamera, type CamEvent, type CamState } from '../camera'
import '../camera.css'

let roomShare = false
/** Người học đã tick "Cho các bạn xem phòng" chưa. */
export function roomSharingEnabled(): boolean { return roomShare }

/** Nghe sự kiện camera (tự huỷ khi unmount). */
export function useCameraEvents(cb: (e: CamEvent) => void) {
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => onCameraEvent((e) => ref.current(e)), [])
}

const GAZE: Record<string, string> = { man_hinh: '👀 nhìn màn hình', trai: '👈 nhìn trái', phai: '👉 nhìn phải', len: '👆 nhìn lên', xuong: '👇 nhìn xuống' }

function statusLine(s: CamState): string {
  if (!s.present) return '🫥 không thấy bạn'
  const hand = s.hand === 'raise' ? '✋' : s.hand === 'thumb' ? '👍' : s.hand === 'peace' ? '✌️' : ''
  const mood = s.yawning ? '🥱' : s.smiling ? '🙂' : s.frowning ? '😕' : s.eyesClosed ? '😴' : ''
  return `${GAZE[s.gaze]}${mood ? ' · ' + mood : ''}${hand ? ' · ' + hand : ''}`
}

export function CameraToggle() {
  const video = useRef<HTMLVideoElement>(null)
  const [on, setOn] = useState(false)
  const [ask, setAsk] = useState(false)
  const [share, setShare] = useState(false)
  const [err, setErr] = useState('')
  const [st, setSt] = useState<CamState>(cameraState())

  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setSt(cameraState()), 500)
    return () => clearInterval(t)
  }, [on])
  useEffect(() => () => { stopCamera(); roomShare = false }, [])

  async function enable() {
    setErr('')
    roomShare = share
    setAsk(false)
    setOn(true) // render <video> trước để startCamera có phần tử
    try {
      await new Promise((r) => setTimeout(r, 0))
      await startCamera(video.current!)
    } catch (e) {
      setOn(false)
      roomShare = false
      setErr('Không bật được camera: ' + String((e as Error).message || e).slice(0, 80))
    }
  }
  function disable() { stopCamera(); roomShare = false; setOn(false) }

  return (
    <div className="cam-toggle">
      <button className={'cam-btn' + (on ? ' on' : '')} onClick={() => (on ? disable() : setAsk((v) => !v))} aria-pressed={on}>
        {on ? <IconCameraOff size={16} /> : <IconCamera size={16} />}
        {on ? 'Tắt camera' : 'Bật camera'}
      </button>
      {ask && !on && (
        <div className="cam-pop" role="dialog">
          <p>Camera chạy ngay trong trình duyệt để các bạn học trêu theo nét mặt/ánh mắt của bạn. Không lưu hình. Giơ tay (cao) để hỏi, giơ ngón cái khi đã hiểu, giơ chữ V để sang slide sau.</p>
          <label><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
            <span>Cho các bạn xem phòng (gửi 1 ảnh nhỏ ~1 phút/lần cho AI, không lưu)</span></label>
          <div className="row">
            <button className="cam-btn" onClick={() => setAsk(false)}>Thôi</button>
            <button className="cam-btn on" onClick={enable}>Bật</button>
          </div>
        </div>
      )}
      {err && <div className="cam-pop" role="alert">{err}</div>}
      {on && createPortal( // hiện ở góc trang, không bị ẩn theo menu ⋯
        <div className="cam-pip">
          <video ref={video} muted playsInline />
          <div className="cam-status">{statusLine(st)}</div>
        </div>, document.body)}
    </div>
  )
}
