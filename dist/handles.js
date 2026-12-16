// Screen-space handles use the same orthographic projection as the optical models.
(() => {
  'use strict';
  const {editor}=OpticalBench, {view}=editor, {position}=Optics3D;
  const toggle=document.getElementById('handlesBtn'),canvas=view.canvas;
  const layer=document.createElementNS('http://www.w3.org/2000/svg','svg');
  layer.id='handles';layer.setAttribute('viewBox','-96 -96 192 192');
  layer.innerHTML='<circle data-axis="angle" r="50" fill="none" stroke="#cf8217" stroke-width="5"/>'+
    ['x','y','z'].map((key,i)=>'<g data-axis="'+key+'" fill="'+['#ce3449','#068561','#1760dc'][i]+'">'+
      '<path d="M10 -2H54V-6L67 0 54 6V2H10Z"/><circle cx="75" cy="0" r="10"/>'+
      '<text x="75" y="4" fill="white" text-anchor="middle">'+key.toUpperCase()+'</text></g>').join('');
  const axes=Array.from(layer.querySelectorAll('g'));
  const hint=document.createElement('div');hint.className='handle-hint';
  layer.style.display=hint.style.display='none';canvas.after(layer,hint);
  let drag,mode,last;
  const units=[[1,0,0],[0,1,0],[0,0,1]];
  function current(){
    if(view.selected.size!==1||!toggle.classList.contains('active')||mode||document.body.dataset.space!=='design')return null;
    return view.state.components.find(c=>view.selected.has(c.id));
  }
  function draw(){
    const c=current();
    if(!c){layer.style.display='none';last=null;return}
    const center=view.project(position(c));
    const key=[c.id,center.x,center.y,view.camera.az,view.camera.el,view.camera.zoom].join('|');
    if(last===key)return;last=key;
    layer.style.display='block';layer.style.left=center.x+'px';layer.style.top=center.y+'px';
    axes.forEach((g,i)=>{
      const p=view.project(position(c).map((v,j)=>v+units[i][j]));
      const dx=p.x-center.x,dy=p.y-center.y;
      g.style.display=Math.hypot(dx,dy)<.12*view.camera.zoom?'none':'';
      const a=Math.atan2(dy,dx)*180/Math.PI;
      g.setAttribute('transform','rotate('+a+')');g.querySelector('text').setAttribute('transform','rotate('+(-a)+' 75 0)');
    });
  }
  function angleKey(c){return ['hwp','qwp','polarizer','wollaston'].includes(c.type)?'roll':'yaw'}
  function end(cancel){
    if(!drag)return;
    const {id,field,start}=drag;drag=null;
    if(cancel)editor.previewTransform(id,{[field]:start});
    hint.style.display='none';editor.finishTransform();
  }
  layer.onpointerdown=e=>{
    const axis=e.target.closest('[data-axis]')?.dataset.axis,c=current();
    if(!axis||!c||drag||e.button!==0)return;
    e.preventDefault();canvas.focus();layer.setPointerCapture(e.pointerId);
    const a=view.project(position(c)),field=axis==='angle'?angleKey(c):axis,rect=canvas.getBoundingClientRect();
    const p=view.project(position(c).map((v,i)=>v+Number(i==='xyz'.indexOf(axis))));
    const cx=rect.left+a.x,cy=rect.top+a.y;
    drag={id:c.id,field,start:c[field],axis,cx,cy,dx:p.x-a.x,dy:p.y-a.y,x:e.clientX,y:e.clientY,
      angle:Math.atan2(e.clientY-cy,e.clientX-cx)};
  };
  layer.onpointermove=e=>{
    const d=drag;if(!d)return;
    const rotating=d.axis==='angle';
    let delta=rotating?(Math.atan2(e.clientY-d.cy,e.clientX-d.cx)-d.angle)*180/Math.PI:
      ((e.clientX-d.x)*d.dx+(e.clientY-d.y)*d.dy)/(d.dx*d.dx+d.dy*d.dy);
    if(rotating)delta=(delta+540)%360-180;
    const step=e.shiftKey?0.1:rotating?1:0.5;
    let value=+(d.start+Math.round(delta/step)*step).toFixed(6);
    if(d.field==='z')value=Math.max(0,value);
    editor.previewTransform(d.id,{[d.field]:value});draw();
    hint.style.display='block';hint.style.left=e.clientX+12+'px';hint.style.top=e.clientY+12+'px';
    hint.textContent=d.field.toUpperCase()+' '+value+(rotating?'°':' mm');
  };
  layer.onpointerup=()=>end(false);
  layer.onpointercancel=layer.onlostpointercapture=()=>end(true);
  toggle.onclick=()=>{
    toggle.setAttribute('aria-pressed',String(toggle.classList.toggle('active')));
    editor.setMode(null);draw();
    if(toggle.classList.contains('active'))editor.toast('选择单个器件，拖动坐标轴移动，拖动金色环旋转。Shift 精调');
  };
  window.addEventListener('keydown',e=>{
    if(drag){e.stopImmediatePropagation();e.preventDefault();if(e.key==='Escape')end(true);return}
    if(e.key.toLowerCase()==='g'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,select,textarea,[contenteditable]')&&!BenchUI.blocksKeys()&&document.body.dataset.space==='design')toggle.click();
  },true);
  window.BenchHandles={draw,setMode(value){mode=value;draw()},busy:()=>!!drag};
})();

