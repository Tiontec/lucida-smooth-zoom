/* Lucida Smooth Zoom, MIT. Browser global LucidaZoom or Node require(). */
(function (root) {
  "use strict";
  const {abs, log, exp, ceil, min, max, hypot, atan2, tanh} = Math;
  const clamp = (x,a,b) => min(b,max(a,x));

  class ZoomMotion {
    constructor(lower, upper, initial) {
      if (![lower,upper,initial].every(Number.isFinite) || lower < .01 || lower > upper)
        throw RangeError("Expected positive finite zoom limits in ascending order");
      this.low=lower; this.high=upper;
      this.camera=this.target=this.dial=clamp(initial,lower,upper);
      this.tracking=false; this.velocity=0;
    }
    get moving() {return this.camera!==this.target || this.dial!==this.target}
    get selection() {return this.tracking ? this.dial : this.target}
    tap(value) {
      if(!Number.isFinite(value)) return;
      this.tracking=false; this.target=clamp(value,this.low,this.high); this.dial=this.camera;
    }
    follow(value) {
      if(!Number.isFinite(value)) return;
      this.tracking=true; this.target=clamp(value,this.low,this.high);
    }
    advance(seconds) {
      if(!this.moving || !Number.isFinite(seconds) || seconds<=0) return;
      const dt=min(seconds,.075), n=max(1,ceil(dt*240)), h=dt/n;
      for(let j=0;j<n;j++) {
        if(this.tracking) {
          this.dial=clamp(this.target * exp(log(this.dial/this.target)*exp(-h/.026)),this.low,this.high);
          if(abs(this.dial-this.target)<this.target*.0002) this.dial=this.target;
          if(this.dial>this.camera) this.step(this.dial,7.3,48,h);
          else this.step(this.dial,11,35,h);
        } else {
          const w=this.target>this.camera?10:12;
          this.step(this.target,w,w,h); this.dial=this.camera;
        }
      }
      if((!this.tracking || this.dial===this.target) && abs(this.camera-this.target)<=this.target*.00065) {
        this.camera=this.dial=this.target; this.velocity=0;
      }
    }
    step(goal,a,b,h) {
      const x=this.camera, d=goal-x;
      if(!d) {this.velocity=0;return}
      const v=d*clamp(this.velocity/d,0,b), decay=exp(-a*h);
      let residual,speed;
      if(a===b) {
        const slope=a*d-v;
        residual=(d+slope*h)*decay; speed=(v+a*slope*h)*decay;
      } else {
        const slow=(b*d-v)*decay/(b-a), fast=(v-a*d)*exp(-b*h)/(b-a);
        residual=slow+fast; speed=a*slow+b*fast;
      }
      const rate=this.tracking?18:10.5, factor=exp(rate*h);
      const next=clamp(goal-residual,min(x,goal),max(x,goal)), limited=clamp(next,x/factor,x*factor);
      this.velocity=limited===next?speed:Math.sign(d)*rate*limited;
      this.camera=clamp(limited,this.low,this.high);
    }
  }
  class ZoomGesture {
    constructor(zoom,lower,upper,logStops,width,time,sweep=30) {
      this.low=log(lower);this.high=log(upper);this.pos=log(clamp(zoom,lower,upper));
      this.stops=logStops;this.width=max(1,width);this.time=time;
      this.fastGain=log(max(1,sweep))/.347;this.velocity=0;
    }
    get x(){return clamp(this.pos,this.low,this.high)}
    get edgeOffset(){return .075*tanh((this.pos-this.x)/.12)}
    move(points,time) {
      const dt=clamp(time-this.time,1/240,.1);
      this.time=time;
      const d=points/this.width, u=clamp((abs(d)/dt-.22)/.85,0,1);
      const delta=d*(1/.31+(this.fastGain-1/.31)*u*u*(3-2*u));
      if(delta*this.velocity<0) this.velocity=0;
      this.velocity+=(delta/dt-this.velocity)*(1-exp(-dt/.035));
      if((this.pos<this.low && delta>0)||(this.pos>this.high && delta<0)) this.pos=this.x;
      this.pos=clamp(this.pos+delta,this.low-.18,this.high+.18);
      const x=this.x, mark=this.stops.find(k=>abs(k-x)<.04);
      if(mark===undefined)return exp(x);
      const e=x-mark,t=abs(e)/.04;
      return exp(mark+e*(1-.75*(1-t)*(1-t)));
    }
    released(time,cancelled=false) {
      const x=this.x;
      if(cancelled)return exp(x);
      const mark=this.stops.find(k=>abs(k-x)<.04);
      if(mark!==undefined)return exp(mark);
      const travel=time-this.time<.065?clamp(this.velocity*.012,-.065,.065):0;
      const end=clamp(x+travel,this.low,this.high);
      return exp(this.stops.find(k=>abs(k-end)<.025)??end);
    }
  }
  class ZoomArc {
    constructor(width,height=140) {
      this.cx=width/2;const d=max(60,height-8);
      this.radius=max(160,((this.cx+8)**2+d*d)/(2*d));
      this.cy=8+this.radius;this.scale=max(50,width*.31);
    }
    position(x,y) {return atan2(x-this.cx,this.cy-y)*this.radius}
    travel(x0,y0,x1,y1) {
      const r=hypot(x0-this.cx,this.cy-y0);
      return (this.position(x0,y0)-this.position(x1,y1))*min(1,r/this.radius);
    }
  }
  const api={ZoomMotion,ZoomGesture,ZoomArc};
  if(typeof module==="object" && module.exports) module.exports=api;
  else root.LucidaZoom=api;
})(globalThis);

