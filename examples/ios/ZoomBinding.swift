import UIKit
import AVFoundation

final class ZoomBinding {
    private let queue: DispatchQueue
    private var active: CaptureZoom?  // 只在 queue 读写

    init(sessionQueue: DispatchQueue) { queue = sessionQueue }

    // 在 sessionQueue 调用。设备必须已经配置完成。
    func bind(_ device: AVCaptureDevice, nativeAtOne: CGFloat,
              control: DualZoomControl, onError: @escaping (Error) -> Void) {
        dispatchPrecondition(condition: .onQueue(queue))
        active?.invalidate()
        let bridge = CaptureZoom(device: device, sessionQueue: queue,
                                 nativeAtOne: nativeAtOne, onError: onError)
        active = bridge
        let range = bridge.snapshot()
        DispatchQueue.main.async { [weak control, weak bridge] in
            guard let control, let bridge else { return }
            control.setRange(lo: range.low, hi: range.high, current: range.current)
            control.onZoom = { [weak bridge] ratio in bridge?.send(ratio) }
        }
    }

    func unbind(_ control: DualZoomControl) {
        dispatchPrecondition(condition: .onQueue(queue))
        active?.invalidate()
        active = nil
        DispatchQueue.main.async { [weak control] in
            guard let control else { return }
            control.onZoom = nil
            control.jump(to: control.zoom)
        }
    }
}
