// V15 workspace controls. The optical engine and the v8 document format remain shared.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const app = window.OpticalBench, editor = app.editor, view = editor.view;
  const canvas = $('canvas3d'), body = document.body, defs = window.OPTICAL_COMPONENTS;
  const element = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const icons = {
    toggleLeft:'M3 4h18v16H3z M9 4v16', toggleRight:'M3 4h18v16H3z M15 4v16',
    undoBtn:'M9 5 3 11l6 6 M4 11h10q7 0 7 8', redoBtn:'M15 5l6 6-6 6 M20 11H10q-7 0-7 8',
    pickBtn:'M5 3 20 13 13 14 9 21Z',orbitBtn:'M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0 M2 17Q13 17 22 7 M17 6l5 1-1 5',
    rotateBtn:'M4 10a8 8 0 1 1 1 7 M4 4v6h6',copyBtn:'M9 9h12v12H9z M6 15H3V3h12v3',
    deleteBtn:'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
    measureBtn:'M2 16 16 2l6 6L8 22Z M6 12l3 3 M10 8l3 3 M14 4l3 3',
    alignBtn:'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M12 2v6 M12 16v6 M2 12h6 M16 12h6',
    waveFilterBtn:'M2 12Q12-3 22 12 12 27 2 12 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    saveBtn:'M4 3h13l4 4v14H4Z M8 3v6h8V3 M8 21v-7h9v7',
    laser:'M2 7h12v10H2z M14 12h8 M17 9l4-3 M17 15l4 3',mirror:'M3 19 19 3 M6 21 21 6',
    beamsplitter:'M3 3h18v18H3z M3 21 21 3',pbs:'M4 4h16v16H4z M4 20 20 4 M1 12h12V1',
    dichroic:'M4 20 20 4 M3 12h9V3 M15 12h6',wollaston:'M3 6h11v12H3z M4 6l9 12 M14 12l7-5 M14 12l7 5',
    hwp:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M7 17 17 7',qwp:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M8 17 18 7 M6 15 16 5',
    polarizer:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 6v12 M9 9l3-3 3 3 M9 15l3 3 3-3',
    lens:'M12 2Q2 12 12 22 22 12 12 2 M1 12h5 M18 12h5', iris:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    nd:'M4 4h16v16H4z M4 12l8-8 M4 20 20 4 M12 20l8-8', spectralFilter:'M4 4h16v16H4z M4 9h16 M4 15h16',
    material:'M2 9 12 3 22 9v7l-10 5-10-5z M2 9l10 5 10-5 M12 14v7',
    delay:'M2 6h13a6 6 0 0 1 0 12H3 M7 14l-4 4 4 4',
    detector:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M3 12h18 M8 17h8',
    chopper:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 3v9h9 M12 21v-9H3'
  };
  function icon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    svg.innerHTML='<path d="'+icons[name]+'"/>';
    return svg;
  }
  for(const id of Object.keys(icons)){
    const btn=$(id);if(!btn || btn.tagName!=='BUTTON')continue;
    if(['deleteBtn','copyBtn','undoBtn','redoBtn'].includes(id)){
      btn.setAttribute('aria-label',btn.textContent);btn.textContent='';
    }
    btn.prepend(icon(id));
  }

  // A recovery draft never replaces the user's explicit checkpoint.
  let autosave, sheetTimer, worksheetDirty=false;
  function message(text,error=false){
    $('saveState').textContent=text;
    $('saveState').classList.toggle('error',error);
    $('saveState').title=error?'本机存储失败，请导出工程 JSON':'恢复草稿独立于上次手动存档';
  }
  function changed(){
    message('未保存');
    clearTimeout(autosave);
    autosave=setTimeout(flush,850);
  }
  function flush(){
    if(editor.dirty()&&editor.storageInvalid){saveError();return}
    if(editor.dirty()&&!window.experimentLocked){
      if(!editor.save(true)&&$('saveState').textContent==='未保存')autosave=setTimeout(flush,850);
    }
  }
  function saved(draft){clearTimeout(autosave);message(draft?'草稿已保存':'已保存到本机')}
  function saveError(){message('保存失败，请导出',true)}
  function writeTable(){
    if($('dataWorkbench').hidden||!worksheetDirty)return true;
    try{DataWorkbenchUI.save(true);worksheetDirty=false;return true}
    catch(e){editor.toast(e.message);return false}
  }
  function queueTable(){
    worksheetDirty=true;message('未保存');clearTimeout(sheetTimer);
    sheetTimer=setTimeout(writeTable,450);
  }
  function tableEdit(e){
    if(!e.target.closest('.dw-import,#dwPasteBox')&&e.target.id!=='dwFile')queueTable();
  }
  $('dataWorkbench').addEventListener('change',tableEdit);
  $('dataWorkbench').addEventListener('input',tableEdit);
  window.addEventListener('workbench-saved',()=>{worksheetDirty=false;clearTimeout(sheetTimer)});
  window.addEventListener('pagehide',()=>{writeTable();flush()});
  window.addEventListener('beforeunload',e=>{
    if(worksheetDirty){e.preventDefault();e.returnValue=''}
  });
  if(editor.restoredDraft)message('已恢复草稿');
  if(editor.storageInvalid)saveError();

  // Workspaces use the original panel actions, including their validation and return logic.
  const tabs={design:'designBtn',flow:'experimentBtn',data:'dataWorkbenchBtn',log:'labLogBtn'};
  const openFlow=$('experimentBtn').onclick;
  const workspace=()=>!$('dataWorkbench').hidden?'data':!$('labLogPanel').hidden?'log':!$('experimentPanel').hidden?'flow':'design';
  function refreshWorkspace(){
    const next=workspace();
    if(body.dataset.space!==next){
      body.dataset.space=next;
      for(const [key,id] of Object.entries(tabs))$(id).setAttribute('aria-current',key===next?'page':'false');
      $('waveFilterPanel').hidden=true;
      $('waveFilterBtn').classList.remove('active');
      $('waveFilterBtn').setAttribute('aria-expanded','false');
      editor.setMode(null);
      $('snapMenu').open=false;
      document.querySelector('.app-shell').inert=!!window.experimentLocked||['log','data'].includes(next);
      if(next==='flow')requestAnimationFrame(()=>$('fitBtn').click());
    }
  }
  const observer=new MutationObserver(refreshWorkspace);
  for(const id of ['experimentPanel','dataWorkbench','labLogPanel'])observer.observe($(id),{attributes:true,attributeFilter:['hidden']});
  function navigate(next,action){
    if(window.experimentLocked)return;
    if(next===workspace()&&!action)return;
    if(!writeTable())return;
    if(!$('labLogPanel').hidden)LabLogUI.saveDraft();
    if(!$('experimentPanel').hidden)$('expClose').click();
    $('dataWorkbench').hidden=true;$('labLogPanel').hidden=true;
    if(action)action();
    if(next==='flow')openFlow();
    if(next==='data')DataWorkbenchUI.open();
    if(next==='log')LabLogUI.open();
    refreshWorkspace();
  }
  for(const [key,id] of Object.entries(tabs))$(id).onclick=()=>navigate(key);
  $('sheetSelect').onchange=e=>{const id=e.target.value;navigate(workspace(),()=>app.switchSheet(id))};
  $('newSheet').onclick=()=>navigate('design',()=>app.newSheet());
  $('restoreSaved').onclick=()=>{
    if(confirm('用上次手动保存的工程替换当前工作簿？当前恢复草稿将更新。')){
      try{navigate('design',editor.restore)}catch(e){editor.toast(e.message)}
    }
  };
  const demo=$('demoBtn').onclick;
  $('demoBtn').onclick=()=>navigate('design',demo);
  const importFile=$('importInput').onchange;
  $('importInput').onchange=e=>navigate('design',()=>importFile(e));
  for(const id of ['saveBtn','exportBtn']){
    const fn=$(id).onclick;
    $(id).onclick=()=>{if(writeTable())fn()};
  }
  for(const id of ['fileMenu','snapMenu']){
    const menu=$(id);
    document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.open=false});
    menu.addEventListener('click',e=>{if(e.target.closest('button,label'))menu.open=false});
  }
  const blocksKeys=()=>['data','log'].includes(workspace()) || !!document.querySelector('dialog[open],#componentPackPanel:not([hidden])');
  $('toggleLeft').onclick=()=>body.classList.toggle('no-left');
  $('toggleRight').onclick=()=>body.classList.toggle('no-right');
  $('copyBtn').onclick=editor.duplicate;
  $('pickBtn').onclick=()=>editor.setMode(null);
  $('beamSnap').onclick=()=>$('beamSnap').classList.toggle('active');
  function snapStatus(){
    $('snapState').textContent=['snapBtn','beamSnap','moveZBtn'].filter(id=>$(id).classList.contains('active')).map(id=>$(id).textContent).join(' · ')||'自由移动';
  }
  $('snapMenu').addEventListener('click',snapStatus);
  snapStatus();
  document.addEventListener('keydown',e=>{
    if(window.experimentLocked||e.isComposing)return;
    const key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
    if(mod&&key==='s'&&!document.querySelector('dialog[open]')){
      e.preventDefault();e.target.blur?.();$('saveBtn').click();return;
    }
    if(key==='escape'){
      $('fileMenu').open=false;$('snapMenu').open=false;
    }
    if(blocksKeys()||e.target.closest('input,select,textarea,[contenteditable]'))return;
    if(mod&&key==='d'){e.preventDefault();editor.duplicate()}
    if(!mod&&key==='v')$('pickBtn').click();
    if(!mod&&key==='tab'&&e.target===canvas&&workspace()==='design'){
      e.preventDefault();body.classList.toggle('focus-mode')
    }
  },true);
  $('labelStyle').onchange=e=>editor.setDisplay({labelStyle:e.target.value});
  for(const btn of document.querySelectorAll('[data-preset]')){
    btn.onclick=()=>{
      const preset=btn.dataset.preset;
      editor.setDisplay({showBoards:preset!=='present',showNames:true,showWavelengths:preset!=='present',
        labels:preset==='inspect',polarization:preset==='inspect',labelStyle:preset==='inspect'?'detail':'short'});
    };
  }
  const cube=$('cube');
  let orbit, dragged=false;
  cube.addEventListener('pointerdown',e=>{
    orbit={x:e.clientX,y:e.clientY,...view.camera};dragged=false;
    e.target.setPointerCapture(e.pointerId);
  });
  cube.addEventListener('pointermove',e=>{
    if(!orbit)return;
    const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
    if(!dragged&&Math.hypot(dx,dy)<3)return;
    dragged=true;view.camera.az=orbit.az-dx;view.camera.el=Optics3D.clamp(orbit.el+dy,0,90);view.dirty=true;
  });
  cube.onpointerup=cube.onpointercancel=()=>orbit=null;
  cube.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true);
  cube.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.closest('[data-view]')?.onclick()}};


  const groups=[
    ['光源与反射',['laser','mirror','beamsplitter','dichroic']],
    ['偏振光学',['hwp','qwp','polarizer','pbs','wollaston']],
    ['聚焦与滤光',['lens','iris','nd','spectralFilter']],
    ['材料与测量',['material','detector','delay','chopper']]
  ];
  const alias={laser:'LD',mirror:'M',beamsplitter:'BS',dichroic:'DM',hwp:'HWP',qwp:'QWP',polarizer:'POL Analyzer',pbs:'PBS',wollaston:'WP',lens:'Lens',iris:'Iris',nd:'ND',spectralFilter:'LP SP BP',material:'BBO SHG',detector:'PD',delay:'Delay',chopper:'Chopper'};
  const lib=$('componentLibrary'), cards=Array.from(lib.children);
  const extras=cards.map(c=>c.dataset.type).filter(t=>!groups.some(([,items])=>items.includes(t)));
  if(extras.length)groups.push(['其他器件',extras]);
  let dragType;
  const ghost=element('div',null,'drag-preview');
  canvas.parentElement.append(ghost);ghost.hidden=true;
  function dragEnd(){dragType=null;ghost.hidden=true}
  for(const [label,types] of groups){
    const section=element('details');section.open=true;
    const grid=element('div',null,'category-grid');
    section.append(element('summary',label),grid);lib.append(section);
    for(const t of types){
      const card=cards.find(c=>c.dataset.type===t);if(!card)continue;
      grid.append(card);
      card.draggable=true;card.title='拖入画布快速放置，点击选择型号';
      if(icons[t])card.querySelector('.icon').replaceChildren(icon(t));
      card.ondragstart=e=>{
        dragType=t;e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('text/plain',t);
      };
      card.ondragend=dragEnd;
    }
  }
  function point(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  canvas.ondragover=e=>{
    if(!dragType||window.experimentLocked)return;
    e.preventDefault();e.dataTransfer.dropEffect='copy';
    const at=editor.placement(point(e)),p=view.project(at);
    ghost.style.left=p.x+'px';ghost.style.top=p.y+'px';ghost.hidden=false;
    ghost.textContent=defs[dragType].name+' · '+at.map(n=>+n.toFixed(1)).join(', ')+' mm';
  };
  canvas.ondragleave=()=>ghost.hidden=true;
  canvas.ondrop=e=>{
    if(!dragType||window.experimentLocked)return;
    e.preventDefault();editor.addAt(dragType,editor.placement(point(e)));dragEnd();
  };
  function filter(){
    const q=$('libSearch').value.toLowerCase().trim();
    if(!$('sceneTree').hidden){
      for(const item of $('sceneTree').children)item.hidden=!item.textContent.toLowerCase().includes(q);
      return;
    }
    for(const card of cards)card.hidden=!(card.textContent+' '+alias[card.dataset.type]).toLowerCase().includes(q);
    for(const section of lib.children){
      section.hidden=!section.querySelector('button:not([hidden])');
      if(q)section.open=true;
    }
    const skus=$('skuResults');skus.replaceChildren();
    const hits=q?ComponentPicker.search(q):[];
    for(const item of hits){
      const btn=element('button',item.vendor+' · '+item.sku);
      btn.onclick=()=>ComponentPicker.open(item.baseType,item.sku);skus.append(btn);
    }
    if(q&&!hits.length&&cards.every(card=>card.hidden))skus.append(element('p','未找到器件或型号'));
  }
  $('libSearch').oninput=filter;
  for(const id of ['libTab','sceneTab'])$(id).onclick=()=>{
    const scene=id==='sceneTab';
    $('sceneTree').hidden=!scene;$('libraryBody').hidden=scene;
    $('libTab').classList.toggle('active',!scene);$('sceneTab').classList.toggle('active',scene);
    $('libSearch').value='';$('libSearch').placeholder=scene?'搜索场景中的器件':'搜索器件或型号';filter();
  };

  let lastTree,lastSheets,lastId,openSections=new Set(['空间位置']);
  function sync(state,selection,board,mode){
    window.BenchHandles?.setMode(mode);
    for(const id of ['rayToggleBtn','polBtn','boardVisBtn','namesBtn','waveBtn','labelsBtn'])$(id).setAttribute('aria-pressed',String($(id).classList.contains('active')));
    $('deleteBtn').disabled=!selection.size&&(!board||state.boards.length<2);
    $('rotateBtn').disabled=$('copyBtn').disabled=!selection.size;
    $('pickBtn').classList.toggle('active',!mode);
    $('labelStyle').value=view.labelStyle;
    $('animateBtn').disabled=!view.polarization;
    const tree=JSON.stringify(state.components.map(c=>[c.id,c.name,selection.has(c.id)]));
    if(tree!==lastTree){
      lastTree=tree;
      $('sceneTree').replaceChildren(...state.components.map(c=>{
        const btn=element('button',c.name,selection.has(c.id)?'active':'');
        if(icons[c.type])btn.prepend(icon(c.type));
        btn.onclick=e=>{editor.setMode(null);editor.selectId(c.id,e.shiftKey)};
        return btn;
      }));
      if(!$('sceneTree').hidden)filter();
    }
    const book=state.experimentBook,active=book?.active||'sheet-1';
    const options=(book?.sheets||[{id:active,name:'实验 1'}]).map(sh=>[sh.id,sh.id===active&&state.labLog?.meta?.title||sh.name]);
    const key=JSON.stringify([active,options]);
    if(lastSheets!==key||$('sheetSelect').value!==active){
      $('sheetSelect').replaceChildren(...options.map(([id,name])=>new Option(name,id,false,id===active)));
      lastSheets=key;
    }
  }
  const priority={
    laser:['wavelength','power','polarization'],mirror:['reflectivity'],lens:['focalLength'],delay:['travel','targetDelay'],
    material:['interaction','nonlinear','phaseMatchAngle','opticAzimuth'],dichroic:['dichroicType','cutoffWavelength'],
    spectralFilter:['filterType','cutoffWavelength','centerWavelength','bandwidth'],nd:['opticalDensity'],iris:['aperture'],
    detector:['minWavelength','maxWavelength'],chopper:['dutyCycle'],beamsplitter:['reflectivity','transmission']
  };
  function inspector(el,c,result){
    if(c.id!==lastId){
      openSections=new Set(['空间位置']);lastId=c.id;
      document.querySelector('.right-panel').scrollTop=0;
    }
    const field=k=>el.querySelector('[data-key="'+k+'"]')?.closest('label');
    const quick=element('div',null,'quick'),pose=element('div'),pos=element('div'),optics=element('div'),notes=element('div');
    const name=field('name'),xy=field('x').parentElement,angles=field('yaw').parentElement;
    pos.append(xy,field('z'));
    const rollFirst=['polarizer','hwp','qwp','wollaston'].includes(c.type);
    const yawFirst=['mirror','beamsplitter','dichroic','pbs'].includes(c.type);
    (yawFirst?quick:pose).append(angles);
    (rollFirst?quick:pose).append(field('roll'));
    if(rollFirst){
      const steps=element('div',null,'steps');
      for(const delta of [-5,-0.1,0.1,5]){
        const btn=element('button',(delta>0?'+':'')+delta+'°');
        btn.onclick=()=>{const input=field('roll').querySelector('input');input.value=+(c.roll+delta).toFixed(6);input.onchange()};
        steps.append(btn);
      }
      quick.append(steps);
    }
    for(const k of priority[c.type]||[]){
      const row=field('param.'+k);if(!row)continue;
      const basis=row.nextElementSibling;
      quick.append(row);
      if(basis?.classList.contains('catalog-basis'))quick.append(basis);
    }
    name.remove();
    const meta=el.querySelector('.catalog-meta');meta?.remove();
    for(const child of Array.from(el.children)){
      if(child.matches('label,.catalog-advanced'))optics.append(child);
      else if(child.matches('button,.scan-chart')||child.querySelector('button'))quick.append(child);
      else notes.append(child);
    }
    el.replaceChildren(name);
    if(quick.childElementCount)el.append(quick);
    const rays=result.segments.filter(r=>!r.internal&&(r.toId===c.id||r.fromId===c.id));
    if(rays.length){
      const live=element('div',null,'live-readout');
      for(const r of rays.slice(0,6)){
        const incoming=r.toId===c.id,beam=incoming?r.beamEnd:r.beam;
        const angle=Optics3D.polState(beam.field,r.d);
        const pol=Math.abs(angle.ellipticity)<0.1?angle.angle.toFixed(1)+'°':Math.abs(angle.ellipticity)>44.9?'圆偏振':'椭圆偏振';
        live.append(element('div',(incoming?'入射':'出射')+'  '+beam.wavelength.toFixed(0)+' nm · '+Optics3D.formatSignal(beam.power)+' mW · '+pol));
      }
      el.append(live);
    }
    function fold(title,content){
      if(!content?.childElementCount)return;
      const d=element('details');d.open=openSections.has(title);d.append(element('summary',title),content);
      d.ontoggle=()=>{if(d.isConnected&&lastId===c.id)d.open?openSections.add(title):openSections.delete(title)};
      el.append(d);
    }
    fold('空间位置',pos);fold('安装姿态',pose);fold('光学参数',optics);fold('厂商与型号',meta);fold('模型说明',notes);
  }

  window.BenchUI={sync,inspector,changed,saved,saveError,flush,blocksKeys,queueTable};
  refreshWorkspace();editor.refresh();
})();

