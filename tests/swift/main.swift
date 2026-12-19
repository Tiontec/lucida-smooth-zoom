import Foundation
for hz in [24,30,60,90,120] {
    let dt = 1.0 / Double(hz)
    var m = ZoomMotion(lower:0.5,upper:100,initial:0.5)
    for t: CGFloat in [3,0.5,1,2,3,30,100,0.5] {
        m.tap(t)
        for _ in 0..<hz*2 {
            m.advance(dt)
            print(m.camera, m.selection, m.dial)
        }
    }
    let marks: [CGFloat] = [0.5,1,2,3,5,10,15,20,25,30,50,80,100].map { CGFloat(log(Double($0))) }
    var g = ZoomGesture(zoom:m.camera, lower:0.5, upper:100, logStops:marks, width:390, sweep:30, time:0)
    for i in 1...240 {
        let v = g.move(points:CGFloat(i%12 - 4)*0.6,time:Double(i)*dt)
        m.follow(v)
        m.advance(dt)
        print(m.camera, m.selection, m.dial, v, g.edgeOffset)
    }
    m.follow(g.released(at: 240*dt, cancelled:false))
    for i in 1...100 {
        if i==4 {m.tap(0.5)}
        if i==8 {m.tap(9)}
        if i==16 {m.follow(2)}
        m.advance([0.011,0.028,0.004,0.031,0.150][i%5])
        print(m.camera, m.selection, m.dial)
    }
}
