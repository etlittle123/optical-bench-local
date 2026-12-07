(()=>{'use strict';
const $=id=>document.getElementById(id),C=LabLogCore,app=OpticalBench,copy=x=>JSON.parse(JSON.stringify(x));
const today=()=>new Date().toLocaleDateString('sv-SE');
const defaults=()=>({meta:{title:'实验日志',date:today()},data:null});
let draft=defaults();
const note=t=>$('logStatus').textContent=t;
function download(name,text,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function safeName(s){s=String(s||'实验笔记').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/g,'').slice(0,70);return s||'实验笔记'}
function fields(){draft.meta.title=$('log_title').value;draft.meta.date=$('log_date').value}
function persist(){fields();app.setLabLog(copy(draft))}
function measured(){
 if(!draft.data)return{summary:'尚未导入数据。'};
 try{const mapped=C.map(C.parse(draft.data.raw,draft.data.parser),draft.data.mapping),labels=[draft.data.mapping.xLabel||'X',draft.data.mapping.yLabel||'Y'];
  return{mapped,labels,summary:['- 数据文件：'+draft.data.filename,'- 横轴：'+labels[0],'- 纵轴：'+labels[1],'- 有效点：'+mapped.points.length+' / '+mapped.total+'；排除 '+mapped.rejected.length+' 行'].join('\n')};
 }catch(e){return{error:e.message,summary:'数据无法解析：'+e.message}}
}
function fitMarkdown(){const f=draft.workbench?.fitResult;if(!f)return'';const lines=['**拟合结果**','','公式：'+(f.equation||draft.workbench?.config?.expression||'')];for(const [k,v]of Object.entries(f.params||{}))lines.push('- '+k+' = '+Number(v).toPrecision(7));lines.push('','R² = '+(f.r2??'—')+'；RMSE = '+(f.RMSE??f.rmse??'—')+'；数值收敛：'+(f.converged?'是':'否'));return lines.join('\n')}
function renderAnalysis(){
 const a=measured(),el=$('logAnalysisPreview');el.innerHTML='';
 $('logDataSummary').textContent=a.mapped?(draft.data.filename+' · '+a.mapped.points.length+' 个有效点 · 排除 '+a.mapped.rejected.length+' 行'):(a.error?'数据无法解析：'+a.error:'尚未导入数据。可在“数据表与绘图”中导入或粘贴采样点。');
 if(!a.mapped?.points.length)return;
 const cfg={...(draft.workbench?.config||{}),xLabel:a.labels[0],yLabel:a.labels[1]};
 el.innerHTML=window.DataWorkbenchCore.plot(a.mapped.points,cfg,draft.workbench?.fitResult);
 if(cfg.showPolar&&cfg.kind!=='polar')el.innerHTML+='<h3>Polar plot</h3>'+window.DataWorkbenchCore.plot(a.mapped.points,{...cfg,kind:'polar'},draft.workbench?.fitResult);
}
function renderSheets(){const b=app.exportDesign().experimentBook,host=$('logSheets');host.replaceChildren();if(!b?.sheets)return;for(const sh of b.sheets){const btn=document.createElement('button');btn.textContent=sh.name;btn.setAttribute('role','tab');btn.setAttribute('aria-selected',String(sh.id===b.active));btn.onclick=()=>{persist();app.switchSheet(sh.id);open()};host.appendChild(btn);const del=document.createElement('button');del.textContent='×';del.className='sheet-delete';del.title='删除实验：'+sh.name;del.setAttribute('aria-label','删除实验：'+sh.name);del.disabled=b.sheets.length<=1;del.onclick=()=>{if(window.experimentLocked)return;persist();const live=app.exportDesign().experimentBook.sheets.find(x=>x.id===sh.id);if(!live)return;if(!confirm('删除实验「'+live.name+'」？\n该 Sheet 的光路、数据和日志都会删除，其他实验不受影响。此操作不能撤销。'))return;try{app.deleteSheet(sh.id);open();note('已删除实验「'+live.name+'」。请保存或导出 JSON 以保留更改。')}catch(e){note(e.message)}};host.appendChild(del)}const add=document.createElement('button');add.textContent='＋ 新实验';add.onclick=()=>{persist();app.newSheet();open()};host.appendChild(add)}
function open(){
 if(window.experimentLocked)return;
 draft=copy(app.exportDesign().labLog||defaults());draft.meta={title:draft.meta?.title||'实验日志',date:draft.meta?.date||today()};
 $('labLogPanel').hidden=false;renderSheets();
 $('log_title').value=draft.meta.title;$('log_date').value=draft.meta.date;
 renderAnalysis();note(draft.data?'':'尚未导入数据。打开“数据表与绘图”后，此处会显示曲线。');
}
async function svgToPng(svg){
 if(typeof svg!=='string'||!svg.startsWith('<svg'))return'';
 let s=svg;const vb=/viewBox="([\d.]+) ([\d.]+)"/.exec(s),w=vb?+vb[1]:760,h=vb?+vb[2]:420;
 if(!/\sxmlns=/.test(s.slice(0,160)))s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');
 if(!/\swidth=/.test(s.slice(0,160)))s=s.replace('<svg','<svg width="'+w+'" height="'+h+'"');
 const url=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));
 try{
  const image=new Image();await new Promise((res,rej)=>{image.onload=res;image.onerror=()=>rej(Error('曲线图片生成失败'));image.src=url});
  const canvas=document.createElement('canvas');canvas.width=Math.min(2400,Math.round(w*2));canvas.height=Math.min(2400,Math.round(h*2));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/png');
 }finally{URL.revokeObjectURL(url)}
}
async function chartImages(a){
 const cfg={...(draft.workbench?.config||{}),xLabel:a.labels[0],yLabel:a.labels[1]},out=[];
 const mainLabel=cfg.kind==='scatter'?'数据散点图':cfg.kind==='polar'?'Polar plot':'数据曲线';
 const main=await svgToPng(window.DataWorkbenchCore.plot(a.mapped.points,cfg,draft.workbench?.fitResult));if(main)out.push({label:mainLabel,image:main});
 if(cfg.showPolar&&cfg.kind!=='polar'){const polar=await svgToPng(window.DataWorkbenchCore.plot(a.mapped.points,{...cfg,kind:'polar'},draft.workbench?.fitResult));if(polar)out.push({label:'Polar plot',image:polar})}
 return out;
}
async function buildNote(){
 const design=app.exportDesign(),diagram={...design};delete diagram.labLog;delete diagram.experimentBook;
 const shot=window.captureOpticalDiagram(diagram),a=measured(),charts=a.mapped?.points.length?await chartImages(a):[];
 return C.note({meta:draft.meta,image:shot.image,charts,summary:a.summary,fit:a.mapped?.points.length?fitMarkdown():''});
}
async function exportMarkdown(){
 try{
  persist();
  const md=await buildNote();
  download(safeName(draft.meta.title)+'.md',md,'text/markdown;charset=utf-8');
  note('已导出 Markdown 笔记：标题、日期、光路图与数据分析图。');
 }catch(e){note(e.message)}
}
 $('labLogBtn').onclick=open;$('logClose').onclick=()=>{persist();$('labLogPanel').hidden=true};
 $('logMarkdown').onclick=exportMarkdown;
 for(const key of ['title','date'])$('log_'+key).onchange=()=>{persist();if(key==='title')renderSheets()};
 $('labLogPanel').addEventListener('keydown',e=>e.stopPropagation());
 $('logWorkbenchBtn').onclick=()=>{persist();DataWorkbenchUI.open()};$('dataWorkbenchBtn').onclick=()=>{if(!$('labLogPanel').hidden)persist();DataWorkbenchUI.open()};
 window.addEventListener('workbench-saved',()=>{if(!$('labLogPanel').hidden)open()});
 window.LabLogUI={open,saveDraft:persist,buildNote};
})();
