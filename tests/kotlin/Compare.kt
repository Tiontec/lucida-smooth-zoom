import com.littlekenzy.lumencam.domain.model.*
import kotlin.math.ln
fun main(){
    for(hz in listOf(24,30,60,90,120)){
        val dt = 1.0 / hz
        val m = ZoomMotion(.5,100.0,.5)
        for(t in listOf(3.0,.5,1.0,2.0,3.0,30.0,100.0,.5)){
            m.tap(t)
            repeat(hz*2){
                m.advance(dt)
                println(listOf(m.camera,m.selection,m.dial).joinToString(" "))
            }
        }
        val marks=ZoomArc.stops(.5f,100f).map { ln(it.toDouble()) }
        val g=ZoomGesture(m.camera,.5,100.0,marks,390.0,0.0)
        for(i in 1..240){
            val v=g.move((i%12-4)*.6,i*dt)
            m.follow(v)
            m.advance(dt)
            println(listOf(m.camera,m.selection,m.dial,v,g.edgeOffset).joinToString(" "))
        }
        m.follow(g.released(240*dt,false))
        for(i in 1..100){
            if(i==4)m.tap(.5)
            if(i==8)m.tap(9.0)
            if(i==16)m.follow(2.0)
            m.advance(listOf(.011,.028,.004,.031,.150)[i%5])
            println(listOf(m.camera,m.selection,m.dial).joinToString(" "))
        }
    }
}
