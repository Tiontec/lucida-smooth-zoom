# 接进已有相机

先确定谁负责变焦。宿主只保留一个主动写入端，其他入口转交同一个控制器。将显示倍率 `d` 和硬件倍率 `n` 的映射集中在相机边界。范围改变时重新获取上下限。

## Swift · UIKit 和 AVFoundation

把 [ZoomMotion.swift](../assets/ios/ZoomMotion.swift)、[DualZoomControl.swift](../assets/ios/DualZoomControl.swift)、[CaptureZoom.swift](../assets/ios/CaptureZoom.swift) 加入同一个 App target。独立控件使用 iOS 15+ 的公开接口，编译检查采用 Swift 5 语言模式。宿主仍负责相机授权和捕获会话。

将 `DualZoomControl(frame: .zero)` 添加到预览底部，左右贴边，预留 160 pt 高度，底部避开快门和安全区。在已有串行会话队列完成设备配置后连接。下面示例只展示单个会话的生命周期。

[下载此段示例源码](../examples/ios/ZoomBinding.swift)

```swift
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
```

- 宿主强持有 `ZoomBinding`。切设备前在原会话队列调用 `unbind`，再挂载新设备。`onError` 在会话队列接收错误，更新界面先切回主线程。`CaptureZoom` 会合并未执行的写入并在设备锁内重新限幅。
- `nativeAtOne` 是界面 1× 对应的 `videoZoomFactor`，`n = d × nativeAtOne`。若实测某个虚拟设备的主摄对应原生 2，且原生下限为 1，则显示下限为 0.5×。单广角设备通常取 1。依据设备标定和当前格式决定，不能把第一个镜头切换点一律当作主摄。若宿主使用独立物理镜头，需要由宿主处理切换和各自的倍率映射。
- 主线程调用 `control.zoomTo(3)` 发起平滑点按，`jump(to:)` 静默同步外部状态，`setRange` 同时更新范围和初值。`onSettle` 适合松手停稳后的操作。`speedIndex` 的 0 至 4 对应快扫档 10、15、20、25、30。`equivalentMM` 可接真实等效焦距，`glass` 切换系统材质。
- 如果已有自定义控件，单独接入 `ZoomMotion` 和 `ZoomGesture`。外部捏合在开始时记下 `motion.camera`，每次用起始值乘累计缩放系数调用 `motion.follow`。用同一个 `CADisplayLink` 调用 `motion.advance(dt)`，停稳后暂停。不要在独立控件旁再开一个驱动同一相机的实例。

## Kotlin · Compose 和 CameraX

把 [ZoomMotion.kt](../assets/android/ZoomMotion.kt)、[ZoomAnimator.kt](../assets/android/ZoomAnimator.kt)、[ZoomWheel.kt](../assets/android/ZoomWheel.kt) 加入宿主，保留包名或统一更改导入。后两个文件需要放在同一模块。控件依赖 Android Choreographer、Compose UI、Foundation、Animation、Material 3 和协程。CameraX 由宿主提供。

下例使用 CameraX 返回的倍率作为显示倍率。等待绑定完成并读取有效 `ZoomState`，再显示控件。参数 `sessionKey` 在重新绑定或切模式时改变。

[下载此段示例源码](../examples/android/CameraZoom.kt)

```kotlin
package sample.lucida

import androidx.camera.core.Camera
import androidx.camera.core.ZoomState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import com.littlekenzy.lumencam.ui.camera.LucidaZoomState
import com.littlekenzy.lumencam.ui.camera.LucidaZoomWheel

@Composable
fun CameraZoom(camera: Camera, sessionKey: Any, zoom: ZoomState) {
    val low = zoom.minZoomRatio
    val high = zoom.maxZoomRatio
    if (low <= 0f || high <= low) return
    val controller = remember(camera, sessionKey, low, high) {
        LucidaZoomState(
            lower = low, upper = high, initial = zoom.zoomRatio,
            onFrame = { value ->
                camera.cameraControl.setZoomRatio(value.coerceIn(low, high))
            }
        )
    }
    LucidaZoomWheel(controller)
}
```

- 上例在预览底部对齐。将 `controller` 提升到预览和倍率条的共同父级，就可以从现有按钮调用 `onZoomTo(3f)`，从连续倍率输入调用 `onZoomDrag(ratio)`，从捏合调用 `pinch(本次增量倍数)`。`slider` 为可选回调，再点活动档可切换已有滑条。
- `remember` 的键不要包含当前倍率。`LucidaZoomWheel` 离开组合时重置帧回调，单独使用控制器时在释放会话时调用 `reset(actual)`。所有输入都在主线程提交。
- `setZoomRatio` 异步生效，不要阻塞等待。正式应用应使用已有的 Future 监听器区分被下一帧替代的取消和真正失败的请求。失败后从当前会话重读设备状态，仅当会话仍有效且外部实际值已变化时重置。Camera2、自研管线和独立物理镜头要先处理单位映射。
- `tests/kotlin/Clock.kt` 是 JVM 用的模拟时钟，勿编进 Android 应用。

## 浏览器及其他平台

用浏览器打开 ZIP 内的 `demo.html`，或在仓库打开 [index.html](../assets/web/index.html)。示例使用矢量插画，离线运行，不访问相机。相关源代码为 [zoom.js](../assets/web/zoom.js) 和 [demo.js](../assets/web/demo.js)。

```js
const {ZoomMotion} = require('./assets/web/zoom.js')
const motion = new ZoomMotion(0.5, 9, 0.5)
motion.tap(3)
console.log(motion.selection, motion.camera) // 3，0.5
for (let i = 0; i < 120; i++) motion.advance(1 / 60)
console.log(motion.camera) // 3
```

浏览器全局对象是 `window.LucidaZoom`。真实预览用 `requestAnimationFrame` 的时间戳差除以 1000。若接入异步硬件，限制为一个执行中的请求加一个可被覆盖的最新值，并在关闭时取消。移植到其他语言时先移植运动与手势，再接界面和相机，逐层跑[回放测试](testing.md)。
