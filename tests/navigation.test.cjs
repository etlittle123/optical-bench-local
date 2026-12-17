'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {BenchView}=require('../dist/view3d.js');
const install=require('../dist/navigation.js');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(ids.length,new Set(ids).size,'Duplicated IDs in the entry point');
const src=[...html.matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]);
assert.equal(src.length,new Set(src).size);
assert.ok(src.includes('navigation.js')&&src.indexOf('navigation.js')<src.indexOf('v15.js'));
for(const dir of ['dist','tests']){
  for(const file of fs.readdirSync(path.join(__dirname,'..',dir))){
    if(!/\.(c?js|html|css)$/.test(file))continue;
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'..',dir,file),'utf8'),/^(?:<{7}|={7}|>{7})/m,file);
  }
}
class Element {
  constructor(){this.style={};this.children=[];this.attrs={};this.dataset={}}
  setAttribute(key,v){this.attrs[key]=String(v)}
  append(child){this.children=this.children.filter(x=>x!==child);this.children.push(child)}
  contains(x){return x===this||this.children.includes(x)}
  setPointerCapture(){}
  focus(){}
}
const elements=Object.fromEntries(ids.map(x=>[x,new Element()]));
const document={getElementById:id=>elements[id],createElementNS:()=>new Element(),addEventListener(){}};
const view=new BenchView({getContext:()=>({})});
view.state={boards:[{x:0,y:0,cols:25,rows:20,spacing:25}],components:[]};
const {viewList:list,orientation:dial,axisEnds:ends,viewTitle:title}=elements;
for(const key of Object.keys(BenchView.presets)){
  assert.ok(html.includes('data-view="'+key+'"'));
  const option=new Element();option.dataset.view=key;
  option.click=()=>{view.preset(key);list.onclick()};
  list.append(option);
}
list.querySelector=sel=>list.children.find(item=>sel.includes('"'+item.dataset.view+'"'));
install(view,document);
assert.equal(title.textContent,'立体');
assert.equal(ends.children.length,5);
const event=(target,clientX=0,clientY=0)=>({target,clientX,clientY,button:0,pointerId:1,preventDefault(){}});
for(const [axis,key,label] of [['Z','top','俯视'],['−Y','front','正视'],['X','side','右视'],['Y','back','后视'],['−X','left','左视']]){
  const handle=ends.children.find(c=>c.attrs['aria-label'].endsWith('('+axis+')'));
  assert.notEqual(handle.style.display,'none');
  dial.onpointerdown(event(handle));dial.onpointerup(event(handle));
  view.drawNavigation();assert.equal(view.orientation(),key);assert.equal(title.textContent,label);
  assert.equal(list.children.find(btn=>btn.attrs['aria-pressed']==='true').dataset.view,key);
}
view.preset('iso');view.drawNavigation();
const origin=JSON.stringify(view.state),zoom=view.camera.zoom;
dial.onpointerdown(event(ends.children[0]));
dial.onpointermove(event(dial,32,16));
dial.onpointerup(event(dial,32,16));
view.drawNavigation();
assert.equal(title.textContent,'自由');
assert.equal(view.camera.zoom,zoom);
assert.equal(JSON.stringify(view.state),origin);
assert.equal(view.camera.az,-85.6);
assert.equal(view.camera.el,48.8);
const {u,v}=view.axes();
for(const endpoint of ends.children){
  const label=endpoint.attrs['aria-label'];
  const i='XYZ'.indexOf(label.at(-2)),k=label.includes('−')?-38:38;
  assert.equal(endpoint.attrs.transform,'translate('+k*u[i]+' '+(-k*v[i])+')');
}
view.camera.az=270;view.camera.el=0;view.drawNavigation();
assert.equal(title.textContent,'正视');
console.log('PASS V15.1 conflict scan, navigation click/drag, preset labels and camera projection');
