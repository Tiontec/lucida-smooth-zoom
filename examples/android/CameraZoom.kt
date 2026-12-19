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
