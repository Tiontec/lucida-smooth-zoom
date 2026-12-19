(() => {
  'use strict';
  const {ZoomMotion, ZoomGesture, ZoomArc}=window.LucidaZoom;
  const el=id=>document.getElementById(id);
  const touch=el('touch'),pill=el('pill'), plot=el('plot'),dial=el('dial');
  const stops=[.5,1,2,3,5,9], marks=stops.map(Math.log);
  const z=new ZoomMotion(.5,9,.5);
  const tiles=stops.map(t=>{
    const b=document.createElement('button');
    b.dataset.value=String(t);
    b.setAttribute('aria-label','变焦到 '+t+' 倍');
    b.addEventListener('click',e=>{if(e.detail===0){stopPlay();tap(t)}});
    pill.appendChild(b);
    return b;
  });
  const fmt=t=>t.toFixed(2)+'×';
  const short=t=>Number(t.toFixed(1))+'×';
  let edge=0, aim=0, pointer=null,opened=false,hold,hide,frame=0,last=0,playQueue=[];
  let samples=[];
  function canvas(node) {
    const w=node.clientWidth,h=node.clientHeight,r=Math.min(3,window.devicePixelRatio||1);
    if(node.width!==Math.round(w*r)||node.height!==Math.round(h*r)){
      node.width=Math.round(w*r);node.height=Math.round(h*r);
    }
    const ctx=node.getContext('2d');
    ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);
    return {ctx,w,h};
  }
  function wheel(){
    const {ctx:c,w,h}=canvas(dial), a=new ZoomArc(w,h),r=a.radius;
    const pos=Math.log(z.dial)+edge;
    c.fillStyle='#0d0b19e8';c.strokeStyle='#ffffff68';c.beginPath();
    c.arc(a.cx,a.cy,r,0,Math.PI*2);c.fill();c.stroke();
    c.save();c.translate(a.cx,a.cy);c.textAlign='center';c.lineCap='round';
    let label=-Infinity;
    for(let q=5;q<=90;q+=q<20?1:q<50?2:5){
      const value=q/10, x=(Math.log(value)-pos)*a.scale,angle=x/r;
      if(Math.abs(angle)>1.55)continue;
      const major=stops.includes(value);
      c.save();c.rotate(angle);c.strokeStyle=major?'#f9f5ff':'#ffffff75';
      c.lineWidth=major?2:1;
      c.beginPath();c.moveTo(0,14-r);c.lineTo(0,(major?33:23)-r);c.stroke();
      if(major && Math.abs(x)>32 && x-label>33){
        c.font='600 14px system-ui'; c.fillStyle='#faf8ff'; c.fillText(String(value),0,55-r);label=x;
      }
      c.restore();
    }
    c.restore();c.fillStyle='#ffda46';c.textAlign='center';c.fillRect(a.cx-1.5,4,3,24);
    c.font='700 18px system-ui';c.fillText(short(z.dial),a.cx,59);
  }
  function chart(now) {
    const {ctx:c,w,h}=canvas(plot), x=time=>w-8-(now-time)*(w-49)/2000,
      y=value=>h-13-(h-26)*Math.log(value/.5)/Math.log(18);
    c.font='11px system-ui';c.fillStyle='#b0adbc';
    for(const q of [.5,1,3,9]){
      c.fillText(q+'×',0,y(q)+3.5);c.fillStyle='#ffffff21';c.fillRect(40,y(q),w-47,1);c.fillStyle='#b0adbc';
    }
    while(samples.length>1 && samples[1][0]<now-2000)samples.shift();
    if(!samples.length) return;
    c.save();c.beginPath();c.rect(40,0,w-40,h);c.clip();
    ['#f7f6fc','#ffda46','#c2b4ff'].forEach((color,i)=>{
      c.strokeStyle=color;c.fillStyle=color;c.lineWidth=[1.5,2.3,3.2][i];
      c.setLineDash(i===0?[4,5]:[]);c.beginPath();
      for(const [t,...v]of samples)c.lineTo(x(t),y(v[i]));
      const val=samples[samples.length-1][i+1];
      c.lineTo(x(now),y(val));c.stroke();c.beginPath();c.arc(x(now),y(val),3.7,0,Math.PI*2);c.fill();
    });
    c.restore();
  }
  function draw(now){
    const s=.5/z.camera;
    el('scene').setAttribute('viewBox',[240*(1-s),276*(1-s),480*s,600*s].join(' '));
    el('view').textContent=el('live').textContent=fmt(z.camera);
    el('goal').textContent=fmt(z.target);el('read').textContent=fmt(z.dial);
    const index=stops.filter(s=>z.selection>=s-.001).length-1;
    tiles.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===index));
      b.textContent=i===index?short(z.selection):stops[i];
    });
    if(opened)wheel();
    chart(now);
  }
  function tick(now){
    frame=0;
    const dt=Math.max(0,(now-last)/1000);
    if(dt>0) last=now;
    z.advance(dt);
    edge+=(aim-edge)*(1-Math.exp(-dt/.045));
    if(Math.abs(edge-aim)<.0002)edge=aim;
    samples.push([now,z.target,z.dial,z.camera]);
    draw(now);
    if(z.moving || edge!==aim)frame=requestAnimationFrame(tick);
  }
  function wake(){
    const t=performance.now();
    if(frame)return;
    if(!samples.length)samples.push([t-2000,z.camera,z.camera,z.camera]);
    const tail=samples[samples.length-1];
    samples.push([t-0.01,tail[1],tail[2],tail[3]]);
    last=t;frame=requestAnimationFrame(tick);
  }
  function open(value){
    clearTimeout(hide);opened=value;touch.classList.toggle('open',value);
    if(value)wheel();
  }
  function later(){if(opened)hide=setTimeout(()=>open(false),1700)}
  function tap(t){ z.tap(t);aim=0;wake();draw(performance.now()); }
  function stopPlay(){
    playQueue.forEach(clearTimeout);playQueue=[];el('play').textContent='演示推拉';
  }
  function xy(e){
    const b=touch.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];
  }
  touch.addEventListener('pointerdown',e=>{
    if(pointer || e.button!==0 || (!opened && !pill.contains(e.target)))return;
    stopPlay();clearTimeout(hide);
    const [x,y]=xy(e),arc=new ZoomArc(touch.clientWidth);
    let t=Number(e.target.dataset.value);
    if(opened){
      let min=29;t=NaN;
      for(let i=0;i<marks.length;i++){
        const gap=Math.abs((marks[i]-Math.log(z.dial)-edge)*arc.scale-arc.position(x,y));
        if(gap<min){t=stops[i];min=gap}
      }
    }
    pointer={id:e.pointerId,x,y,old:[x,y],time:e.timeStamp/1000,t,arc};
    touch.setPointerCapture(e.pointerId);
    if(!opened)hold=setTimeout(()=>{if(pointer){pointer.t=NaN;open(true)}},300);
  });
  function move(e){
    const p=pointer;
    if(!p||e.pointerId!==p.id)return;
    const [x,y]=xy(e),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
    if(!p.drag){
      if(d<=6)return;
      clearTimeout(hold);open(true);
      p.old=[p.x+6*dx/d,p.y+6*dy/d];
      p.drag=new ZoomGesture(z.dial,.5,9,marks,touch.clientWidth,p.time);
    }
    const travel=p.arc.travel(...p.old,x,y);p.old=[x,y];
    if(Math.abs(travel)>.001){
      z.follow(p.drag.move(travel,e.timeStamp/1000));aim=p.drag.edgeOffset;wake();
    }
  }
  touch.addEventListener('pointermove',e=>{
    const batch=e.getCoalescedEvents?.();if(batch?.length)batch.forEach(move);else move(e);
  });
  function finish(e,cancel){
    const p=pointer;if(!p||e.pointerId!==p.id)return;
    if(!cancel)move(e);
    clearTimeout(hold);pointer=null;
    if(p.drag){z.follow(p.drag.released(e.timeStamp/1000,cancel));aim=0;wake()}
    else if(!cancel&&Number.isFinite(p.t))tap(p.t);
    later();
  }
  touch.addEventListener('pointerup',e=>finish(e,false));
  for(const t of ['pointercancel','lostpointercapture'])touch.addEventListener(t,e=>finish(e,true));
  el('play').onclick=()=>{
    if(playQueue.length){stopPlay();return}
    open(false);
    el('play').textContent='停止演示';
    for(const [t,v]of [[0,.5],[930,3],[2100,.5],[3040,9],[3330,1],[4470,3],[5550,.5]]){
      playQueue.push(setTimeout(()=>tap(v),t));
    }
    playQueue.push(setTimeout(stopPlay,6550));
  };
  el('reset').onclick=()=>{stopPlay();open(false);tap(.5)};
  window.addEventListener('resize',()=>draw(performance.now()));
  wake();draw(performance.now());
})();
