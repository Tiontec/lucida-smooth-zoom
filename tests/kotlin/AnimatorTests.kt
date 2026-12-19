package com.littlekenzy.lumencam.ui.camera
import android.view.Choreographer
fun main(){
  val clock=Choreographer.getInstance()
  var st=ZoomUi(.5f,100f,1f)
  var readout:Float?=null
  var y:Float?=null
  var calls=0
  val anim=ZoomAnimator{z,p,d,e->
    check(z in st.minZoom..st.maxZoom && kotlin.math.abs(e)<=.075f)
    st=st.copy(zoom=z);readout=p;y=d;calls++
  }
  fun drain(){
    var now=System.nanoTime();var frame=0
    while(clock.queue.isNotEmpty()){now+=16666667;clock.next(now); frame++;check(frame<400)}
  }
  anim.request(st,3.0,false)
  check(st.zoom==1f && readout==3f)
  drain()
  check(st.zoom==3f && readout==null)
  repeat(500) {anim.request(st,(it+1)/5.0,true)}
  check(clock.queue.size==1)
  drain()
  check(st.zoom==100f && y==null)
  anim.request(st,.5,false);clock.next(System.nanoTime()+16666667)
  check(st.zoom < 100f)
  anim.reset()
  check(clock.queue.isEmpty())
  st=ZoomUi(.5f,8f,1f)
  repeat(5){anim.request(st,1.25,true,relative=true)}
  drain()
  check(kotlin.math.abs(st.zoom-3.0517578125)<1e-5)
  anim.request(st,100.0,true,.065)
  drain()
  check(st.zoom==8f)
  anim.request(st,8.0,true)
  drain()
  anim.reset()
  println("PASS: $calls updates, 500-sample burst, stop/reset, lens range, pinch accumulation & edge return")
}
