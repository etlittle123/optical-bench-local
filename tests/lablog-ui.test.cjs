// DOM-adapter check for the simplified log panel and its Markdown note.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../dist/index.html','utf8');
class Element{
 constructor(id=''){this.id=id;this.style={};this.dataset={};this.events={};this.children=[];this.value='';this.type='';this.textContent='';this.disabled=false;this.classes=new Set();this.classList={toggle:(c,force)=>{const on=force??!this.classes.has(c);on?this.classes.add(c):this.classes.delete(c);return on},contains:c=>this.classes.has(c),add:c=>this.classes.add(c),remove:c=>this.classes.delete(c)};}
 set innerHTML(x){this.html=x;this.inputs=[...x.matchAll(/<(input|select)\b([^>]*)>/g)].map(m=>{const el=new Element();for(const a of m[2].matchAll(/([\w-]+)="([^"]*)"/g)){if(a[1]==='data-key')el.dataset.key=a[2];else el[a[1]]=a[2]}return el})}
 get innerHTML(){return this.html||''}
 querySelectorAll(s){return s==='[data-key]'?this.inputs||[]:[]}
 querySelector(){return null}
 addEventListener(k,f){(this.events[k]??=[]).push(f)}
 appendChild(el){this.children.push(el)} append(el){this.children.push(el)} replaceChildren(){this.children=[]} remove(){} focus(){} click(){this.onclick?.({currentTarget:this,target:this})}
 matches(s){return false} getBoundingClientRect(){return{width:900,height:650,left:0,top:0}} getContext(){return{fillStyle:'',fillRect(){},drawImage(){},setTransform(){},clearRect(){},createLinearGradient:()=>({addColorStop(){}})}} setPointerCapture(){}hasPointerCapture(){return false}releasePointerCapture(){} setAttribute(){} showModal(){this.open=true} close(){this.open=false} select(){}
}
const els={};for(const m of html.matchAll(/id="([^"]+)"/g))els[m[1]]=new Element(m[1]);
const presets=['iso','top','front','side'].map(v=>{const e=new Element();e.dataset.view=v;return e});
const win=new Element(),local=new Map();Object.assign(win,{devicePixelRatio:1,innerWidth:1400,innerHeight:900});
class ImageStub{set src(v){this._src=v;Promise.resolve().then(()=>this.onload&&this.onload())}}
function create(tag){const e=new Element();if(tag==='canvas'){e.getContext=()=>({fillStyle:'',fillRect(){},drawImage(){}});e.toDataURL=()=> 'data:image/png;base64,FAKE';}return e}
const doc={querySelector:s=>s.startsWith('#')?els[s.slice(1)]||null:null,querySelectorAll:s=>s==='[data-view]'?presets:[],createElement:create,getElementById:id=>els[id]||null,body:new Element()};
const context={window:win,document:doc,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},devicePixelRatio:1,innerWidth:1400,innerHeight:900,requestAnimationFrame:()=>{},ResizeObserver:class{constructor(f){this.f=f}observe(){}},console,setTimeout:()=>{},Blob,URL,Image:ImageStub};
vm.createContext(context);
for(const name of ['components','engine3d','view3d','sheets']){vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),context);Object.assign(context,win)}
vm.runInContext(fs.readFileSync(__dirname+'/../dist/app8.js','utf8'),context);
for(const name of ['lablog','data-workbench','lablog-ui']){vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),context);Object.assign(context,win)}
const app=win.OpticalBench,UI=win.LabLogUI;
win.captureOpticalDiagram=()=>({image:'data:image/png;base64,SHOT'});
win.DataWorkbenchCore.plot=()=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><rect width="100" height="50"/></svg>';
assert.equal(html.includes('id="logFolder"'),false);assert.equal(html.includes('id="logArchive"'),false);assert.equal(html.includes('id="logNotion"'),false);assert.equal(html.includes('id="logExport"'),false);
assert.equal((html.match(/id="logMarkdown"/g)||[]).length,1);

const log={meta:{title:'实验 A',date:'2026-12-07',author:'旧记录人',purpose:'旧目的'},data:{filename:'scan.csv',raw:'x,y\n0,1\n1,2',parser:{delimiter:'comma',header:true,skip:0},mapping:{x:0,y:1,xScale:1,yScale:1,xLabel:'delay / ps',yLabel:'signal / mV'}},workbench:{config:{kind:'line',showPolar:true},fitResult:{equation:'a*x+b',params:{a:1,b:0},r2:.99,RMSE:.01,converged:true}}};
app.setLabLog(log);UI.open();
assert.equal(els.labLogPanel.hidden,false);assert.equal(els.log_title.value,'实验 A');assert.equal(els.log_date.value,'2026-12-07');
els.log_title.value='实验 B';els.log_title.onchange();els.log_date.value='2026-12-08';els.log_date.onchange();
assert.equal(app.exportDesign().labLog.meta.title,'实验 B');assert.equal(app.exportDesign().labLog.meta.date,'2026-12-08');
assert.ok(!('author' in app.exportDesign().labLog.meta));
(async()=>{
 const md=await UI.buildNote();
 assert.ok(md.startsWith('# 实验 B\n\n日期：2026-12-08'),md.slice(0,80));
 assert.ok(md.includes('## 光路图')&&md.includes('![当前模拟光路](data:image/png;base64,SHOT)'));
 assert.ok(md.includes('## 数据分析')&&md.includes('scan.csv'));
 assert.equal((md.match(/data:image\/png;base64,FAKE/g)||[]).length,2);
 assert.ok(md.includes('R² = 0.99')&&md.includes('公式：a*x+b'));
 for(const absent of ['旧记录人','旧目的','预设动作','实验目的','记录人'])assert.ok(!md.includes(absent),absent);
 app.setLabLog({meta:{title:'空',date:'2026-12-09'},data:null});UI.open();const empty=await UI.buildNote();
 assert.ok(empty.includes('# 空')&&empty.includes('尚未导入数据'));
 console.log('PASS simplified log panel keeps title/date/analysis and exports a minimal Markdown note with light path and chart images');
})().catch(e=>{console.error(e);process.exit(1)});
