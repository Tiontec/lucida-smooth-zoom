import AVFoundation
import Foundation

/// Use one instance per active device. Create, invalidate and reconfigure on sessionQueue.
/// Retain this bridge while using it. The UI submits the smoothed display ratio via send.
final class CaptureZoom {
    private let device: AVCaptureDevice
    private let sessionQueue: DispatchQueue
    private let mailbox = ZoomMailbox()
    private let nativeAtOne: CGFloat
    private let report: (Error) -> Void
    private var live = true  // sessionQueue only

    init(device: AVCaptureDevice, sessionQueue: DispatchQueue,
         nativeAtOne: CGFloat, onError: @escaping (Error) -> Void) {
        precondition(nativeAtOne.isFinite && nativeAtOne > 0)
        self.device = device
        self.sessionQueue = sessionQueue
        self.nativeAtOne = nativeAtOne
        self.report = onError
    }

    func snapshot() -> (low: CGFloat, high: CGFloat, current: CGFloat) {
        dispatchPrecondition(condition: .onQueue(sessionQueue))
        return (device.minAvailableVideoZoomFactor / nativeAtOne,
                device.maxAvailableVideoZoomFactor / nativeAtOne,
                device.videoZoomFactor / nativeAtOne)
    }

    func invalidate() {
        dispatchPrecondition(condition: .onQueue(sessionQueue))
        live = false
    }

    func send(_ display: CGFloat) {
        guard display.isFinite, display > 0 else { return }
        mailbox.send(display, on: sessionQueue) { [weak self] value in
            guard let self = self, self.live else { return }
            let device = self.device
            do {
                try device.lockForConfiguration()
                defer { device.unlockForConfiguration() }
                if device.isRampingVideoZoom { device.cancelVideoZoomRamp() }
                let ratio = value * self.nativeAtOne
                let low = device.minAvailableVideoZoomFactor
                let high = device.maxAvailableVideoZoomFactor
                guard high >= low, ratio.isFinite else { return }
                device.videoZoomFactor = min(high, max(low, ratio))
            } catch {
                self.report(error)
            }
        }
    }
}
