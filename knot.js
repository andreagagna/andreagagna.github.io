// Orthographic projection of a tube around a (2,3) torus knot.
// Build a depth buffer from the tube, then ink only the visible grid lines.
(() => {
  const canvas = document.querySelector('#knot');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {sin, cos, PI, hypot, min, max, floor} = Math;
  const TAU = 2*PI;
  const U=720, V=96;
  const mesh = new Float32Array(U*V*3);
  const points = new Float32Array(mesh.length);
  const idx = (i,j) => ((i%U)*V+(j%V))*3;
  const unit = a => a.map(x=>x/hypot(...a));
  const cross = ([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  function curve(t) {
    return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.11*sin(3*t)];
  }
  for(let i=0;i<U;i++){
    const u=i/U*TAU, center=curve(u), before=curve(u-.001);
    const tangent=unit(curve(u+.001).map((x,k)=>x-before[k]));
    const normal=unit(cross(tangent,[0,0,1]));
    const binormal=cross(tangent,normal);
    for(let j=0;j<V;j++){
      const v=TAU*j/V;
      for(let k=0;k<3;k++){
        mesh[idx(i,j)+k]=center[k]+.563*(cos(v)*normal[k]+sin(v)*binormal[k]);
      }
    }
  }

  let width, height, depth, scale;
  function triangle(a,b,c) {
    const x=points[a],y=points[a+1],z=points[a+2];
    const x1=points[b], y1=points[b+1], x2=points[c], y2=points[c+1];
    const dx=x1-x, dy=y1-y, dx2=x2-x, dy2=y2-y;
    const det=dx*dy2-dx2*dy;
    if(Math.abs(det)<.00001)return;
    const l=max(0,Math.ceil(min(x,x1,x2))),r=min(width-1,floor(max(x,x1,x2)));
    const t=max(0,Math.ceil(min(y,y1,y2))),bt=min(height-1,floor(max(y,y1,y2)));
    for(let py=t;py<=bt;py++){
      for(let px=l;px<=r;px++){
        const s=((px-x)*dy2-(py-y)*dx2)/det;
        const v=((py-y)*dx-(px-x)*dy)/det;
        if(s<0||v<0||s+v>1)continue;
        const p=py*width+px;
        depth[p]=max(depth[p],z+s*(points[b+2]-z)+v*(points[c+2]-z));
      }
    }
  }
  let reflected=false;
  const initial = [.32,-.24,.34];
  let [pitch,yaw,roll]=initial;
  function project(){
    const a=cos(pitch),b=sin(pitch),c=cos(yaw),d=sin(yaw),e=cos(roll),f=sin(roll);
    let L=Infinity,R=-Infinity,T=Infinity,B=-Infinity;
    for(let i=0;i<mesh.length;i+=3){
      const h=reflected?-mesh[i+2]:mesh[i+2];
      const x=mesh[i],y=mesh[i+1]*a-h*b,z=mesh[i+1]*b+h*a;
      const X=x*c+z*d;
      const px=points[i]=e*X-f*y, py=points[i+1]=f*X+e*y;
      points[i+2]=z*c-x*d;
      L=min(L,px); R=max(R,px); T=min(T,py); B=max(B,py);
    }
    scale=min(width*.964/(R-L),height*.967/(B-T));
    for(let i=0;i<points.length;i+=3){
      points[i]=width/2+(points[i]-(L+R)/2)*scale;
      points[i+1]=height/2+(points[i+1]-(B+T)/2)*scale;
      points[i+2]*=scale;
    }
  }
  function ink(count,steps,at,weight,opacity){
    ctx.lineWidth=weight*width/520;
    ctx.globalAlpha=opacity;
    ctx.beginPath();
    for(let i=0;i<count;i++){
      let down=false;
      for(let j=0;j<=steps;j++){
        const a=at(i,j),x=points[a],y=points[a+1];
        const on=points[a+2]>=depth[Math.round(y)*width+Math.round(x)]-3.1;
        if(on){
          if(down) ctx.lineTo(x,y);
          else ctx.moveTo(x,y);
        }
        down=on;
      }
    }
    ctx.stroke();
  }
  let frame=0;
  function draw(){
    frame=0;
    project();
    depth.fill(-Infinity);
    for(let i=0;i<U;i+=2){
      for(let j=0;j<V;j+=2){
        const a=idx(i,j),b=idx(i+2,j),c=idx(i+2,j+2),d=idx(i,j+2);
        triangle(a,b,c); triangle(a,c,d);
      }
    }
    ctx.clearRect(0,0,width,height);
    ctx.strokeStyle=getComputedStyle(canvas).color;
    ctx.lineJoin='round';
    ink(U/3,V,(i,j)=>idx(i*3,j),.88,.94);
    ink(V/2,U,(i,j)=>idx(j,i*2),.74,.79);
  }
  const render=()=>{if(!frame)frame=requestAnimationFrame(draw)};
  new ResizeObserver(()=>{
    width=canvas.width=1080; height=canvas.height=Math.round(1080*canvas.clientHeight/canvas.clientWidth);
    depth=new Float32Array(width*height);
    render();
  }).observe(canvas);
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  let drag=null;
  const reset=document.querySelector('#reset');
  const hint=document.querySelector('#drag-hint');
  function turn(dx,dy){
    yaw+=dx; pitch-=dy;
    reset.hidden=false; hint.hidden=true;
    render();
  }
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag=e;
  };
  canvas.onpointermove=e=>{
    if(drag?.pointerId!==e.pointerId)return;
    turn((e.clientX-drag.clientX)*.009,(e.clientY-drag.clientY)*.009);
    drag=e;
  };
  canvas.onlostpointercapture=()=>drag=null;
  const equation=document.getElementById('equation');
  function reflect(value){
    reflected=value;
    document.getElementById('knot-name').textContent=reflected?'Mirror trefoil':'Trefoil knot';
    equation.querySelector('.math').innerHTML='x = sin t + 2 sin 2t<br>y = cos t − 2 cos 2t<br>z = '+(value?'':'−')+'1.11 sin 3t';
    equation.querySelector('.reflect').textContent=reflected?'Reflect it back':'Reflect the knot';
    render();
  }
  equation.onclose=()=>{
    if(equation.returnValue!=='mirror')return;
    equation.returnValue='';
    reflect(!reflected);
    turn(0,0);
  };
  reset.onclick=()=>{
    reflect(false);
    [pitch,yaw,roll]=initial;
    hint.hidden=false;reset.hidden=true;
    canvas.focus({preventScroll:true});
    render();
  };
  canvas.onkeydown=e=>{
    const change={ArrowUp:[0,-.12],ArrowDown:[0,.12],ArrowLeft:[-.12,0],ArrowRight:[.12,0]}[e.key];
    if(change){e.preventDefault();turn(...change)}
    if(e.key==='Home')reset.click();
  };
  // An occasional visitor follows the knot's centreline and then takes flight.
  // Read opposite vertices from the projected mesh to find each ring's centre.
  function visit(){
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches || Math.random()>=1/8)return;
    const target=canvas.parentElement;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.intersectionRatio>=.65))return;
      observer.disconnect();
      const bug=document.createElement('span');
      bug.className='ladybird';
      bug.setAttribute('aria-hidden','true');
      bug.innerHTML=`<svg viewBox="-20 -20 40 40" fill="#192139" stroke="#151b28" stroke-width="1.5" stroke-linecap="round">
        <path class="feet" d="M-8-4l-6-4m6 9-7 1m8 4-6 5M8-4l6-4M8 1l7 1M7 6l6 5"/>
        <path d="M-2-10q0-6-5-7m9 7q0-6 5-7" fill="none"/>
        <circle cy="-8" r="6"/>
        <ellipse rx="8" ry="11" cy="1"/>
        <g class="wing">
          <path d="M0-8C-13-10-14 12 0 12Z" fill="#eb4836"/>
          <circle cx="-5" cy="-2" r="1.5"/><circle cx="-4" cy="6" r="1.1"/>
          <ellipse cx="-5" cy="-5.5" rx="1.6" ry=".7" fill="white" stroke="none"/>
        </g>
        <g class="wing">
          <path d="M0-8C13-10 14 12 0 12Z" fill="#fc5842"/>
          <circle cx="5" cy="-2" r="1.5"/><circle cx="4" cy="6" r="1.1"/>
          <ellipse cx="5" cy="-5.5" rx="1.6" ry=".7" fill="white" stroke="none"/>
        </g></svg>`;
      target.append(bug);
      const wings=bug.querySelectorAll('.wing');
      function centre(ring){
        const i=floor(ring), f=ring-i;
        const axis=k=>(points[idx(k,0)]+points[idx(k,V/2)])/2;
        const ordinate=k=>(points[idx(k,0)+1]+points[idx(k,V/2)+1])/2;
        return [(axis(i)*(1-f)+axis(i+1)*f)/width,
                (ordinate(i)*(1-f)+ordinate(i+1)*f)/height];
      }
      const path=t=>{
        if(t<=3.35)return centre(264-130*(1-(1-t/3.35)**1.25));
        const [x,y]=centre(134);
        const f=max(0,(t-3.68)/1.1);
        return [x+.13*f+.04*sin(PI*f),y-.98*f*f];
      };
      let animation;
      const start=performance.now()+350;
      function step(now){
        const t=(now-start)/1000;
        if(t>4.78 || motion.matches || drag || reflected || pitch!==initial[0] ||
           yaw!==initial[1] || document.hidden || document.querySelector('dialog[open]')){
          bug.remove();
          return;
        }
        if(t>=0 && width){
          const [x,y]=path(t);
          const [u,v]=path(min(t,3.349)-.015);
          const walk=Math.atan2((y-v)*height,(x-u)*width)+PI/2;
          const angle=t<3.35?walk+.055*sin(t*31):1.66-1.42*min(1,(t-3.35)/.48);
          const size=min(1,t*3,max(0,(4.78-t)*2.1));
          const flap=min(1,max(0,(t-3.52)*7))*(.85+.22*sin(t*85));
          bug.style.left=x*100+'%';
          bug.style.top=y*canvas.clientHeight+'px';
          bug.style.transform='translate(-50%,-50%) rotate('+angle+'rad) scale('+size+')';
          wings[0].setAttribute('transform','rotate('+(flap*57)+' 0 -7)');
          wings[1].setAttribute('transform','rotate('+(-flap*57)+' 0 -7)');
        }
        animation=requestAnimationFrame(step);
      }
      animation=requestAnimationFrame(step);
      window.addEventListener('pagehide',()=>{
        cancelAnimationFrame(animation);
        bug.remove();
      },{once:true});
    },{threshold:.65});
    observer.observe(canvas);
  }
  visit();
})();
