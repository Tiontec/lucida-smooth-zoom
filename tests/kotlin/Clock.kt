package android.view
class Choreographer {
    interface FrameCallback { fun doFrame(frameTimeNanos:Long) }
    val queue = mutableListOf<FrameCallback>()
    fun postFrameCallback(f:FrameCallback){ queue.add(f); check(queue.size == 1) }
    fun removeFrameCallback(f: FrameCallback){queue.remove(f)}
    fun next(t:Long){queue.removeAt(0).doFrame(t)}
    companion object { private val c=Choreographer(); fun getInstance()= c }
}
