(function(root){
'use strict';
function installViewDial(view,document){
  const $=id=>document.getElementById(id);
  // Use the same world-to-screen basis as the bench. Moving the compass only
  // changes the camera. Panning and zooming leave the direction unchanged.
  const dial=$('orientation'), title=$('viewTitle'), list=$('viewList');
  const names={iso:'立体',front:'正视',side:'右视',top:'俯视',left:'左视',back:'后视',free:'自由'};
  function svgNode(parent,tag,attrs={}){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
    parent.append(node);
    return node;
  }
  for(let i=0;i<36;i++){
    svgNode($('dialTicks'),'path',{d:'M0 -52 v'+(i%9===0?5:2),transform:'rotate('+(10*i)+')'});
  }
  const endpoints=[
    [0,1,'X','side','#cd3c55'], [1,1,'Y','back','#118461'], [2,1,'Z','top','#2865dc'],
    [0,-1,'−X','left','#cd3c55'], [1,-1,'−Y','front','#118461']
  ].map(([axis,sign,label,key,color])=>{
    const line=svgNode($('axisLines'),'line',{stroke:color,'stroke-dasharray':sign<0?'2 3':'none'});
    const group=svgNode($('axisEnds'),'g',{role:'button',tabindex:0,'aria-label':names[key]+' ('+label+')'});
    svgNode(group,'title').textContent=names[key]+' · '+label;
    svgNode(group,'circle',{r:13,fill:'transparent'});
    svgNode(group,'circle',{class:'axis-dot',r:sign>0?10:8.5,fill:sign>0?color:'#fff',stroke:sign>0?'#fff':color});
    svgNode(group,'text',{y:3.6,fill:sign>0?'white':color,'font-size':sign>0?11:9}).textContent=label;
    group.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();goTo(key)}
    };
    return {axis,sign,key,line,group};
  });
  function menu(open){
    list.hidden=!open;
    title.setAttribute('aria-expanded',String(open));
  }
  function goTo(key){
    list.querySelector('[data-view="'+key+'"]').click();
  }
  title.onclick=()=>menu(list.hidden);
  list.onclick=()=>{menu(false);title.focus()};
  document.addEventListener('pointerdown',e=>{if(!list.contains(e.target)&&!title.contains(e.target))menu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!list.hidden){menu(false);title.focus();e.preventDefault()}
  });
  let lastAz,lastEl;
  view.drawNavigation=()=>{
    const {az,el}=view.camera;
    if(az===lastAz&&el===lastEl)return;
    lastAz=az;lastEl=el;
    const {u,v,n}=view.axes(),current=view.orientation();
    // Place the nearest endpoint last so that it receives clicks when
    // looking along an axis. Suppress the obscured label at the pole.
    const rendered=[];
    const ordered=endpoints.slice().sort((a,b)=>b.sign*n[b.axis]-a.sign*n[a.axis]);
    for(const p of ordered){
      const x=38*p.sign*u[p.axis],y=-38*p.sign*v[p.axis];
      const occluded=rendered.some(q=>Math.hypot(q.x-x,q.y-y)<18);
      p.line.setAttribute('x2',x);p.line.setAttribute('y2',y);
      p.line.style.opacity=occluded?0:p.sign>0?0.85:0.6;
      p.group.style.display=occluded?'none':'';
      p.group.setAttribute('transform','translate('+x+' '+y+')');
      if(!occluded)rendered.push({x,y});
    }
    for(const p of ordered.reverse())$('axisEnds').append(p.group);
    $('azIndicator').setAttribute('transform','rotate('+(-90-az)+')');
    const hint=names[current]+' · 方位 '+Math.round((az%360+360)%360)%360+'° · 仰角 '+Math.round(el)+'°';
    title.textContent=names[current];title.title=hint+'，点击切换视角';
    for(const item of list.children)item.setAttribute('aria-pressed',String(current===item.dataset.view));
  };
  view.drawNavigation();
  let orbit=null;
  dial.onpointerdown=e=>{
    if(e.button!==0||orbit)return;
    e.preventDefault();
    const end=endpoints.find(p=>p.group.contains(e.target));
    orbit={id:e.pointerId,x:e.clientX,y:e.clientY,az:view.camera.az,el:view.camera.el,key:end?.key,moved:false};
    dial.setPointerCapture(e.pointerId);
  };
  dial.onpointermove=e=>{
    if(orbit?.id!==e.pointerId)return;
    const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
    if(!orbit.moved&&Math.hypot(dx,dy)<4)return;
    orbit.moved=true;
    view.camera.az=orbit.az-dx*0.8;
    view.camera.el=Math.min(90,Math.max(0,orbit.el+dy*0.8));
    view.dirty=true;
  };
  dial.onpointerup=e=>{
    if(orbit?.id!==e.pointerId)return;
    if(!orbit.moved&&orbit.key)goTo(orbit.key);
    orbit=null;
  };
  dial.onpointercancel=dial.onlostpointercapture=e=>{
    if(orbit?.id===e.pointerId)orbit=null;
  };
}
if(typeof module!=='undefined'&&module.exports)module.exports=installViewDial;
else root.installViewDial=installViewDial;
})(typeof window==='undefined'?globalThis:window);
