const {ZoomMotion,ZoomGesture,ZoomArc}=require('../assets/web/zoom.js');
const assert=require('node:assert/strict');
const marks=[.5,1,2,3,5,10,15,20,25,30,50,80,100].map(Math.log);
for(const hz of [24,30,60,90,120]) {
  const dt=1/hz, m=new ZoomMotion(.5,100,.5);
  const emit=(...xs)=>console.log(m.camera,m.selection,m.dial,...xs);
  for(const t of [3,.5,1,2,3,30,100,.5]){
    m.tap(t);
    for(let j=0;j<2*hz;j++) {m.advance(dt);emit()}
  }
  const g=new ZoomGesture(m.camera,.5,100,marks,390,0);
  for(let i=1;i<=240;i++) {
    const v=g.move((i%12-4)*.6,i*dt);
    m.follow(v);m.advance(dt);emit(v,g.edgeOffset);
  }
  m.follow(g.released(240*dt,false));
  for(let i=1;i<=100;i++) {
    if(i===4)m.tap(.5);
    if(i===8)m.tap(9);
    if(i===16)m.follow(2);
    m.advance([.011,.028,.004,.031,.150][i%5]);emit();
  }
}
for(const w of [320,390,640]){
  const a=new ZoomArc(w), left=a.travel(w/2,118,w/2-10,118);
  assert(left>9.5 && left<=10);
  assert(Math.abs(left+a.travel(w/2,118,w/2+10,118))<1e-9);
}
