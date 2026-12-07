const assert=require('node:assert/strict');
global.window={};require('../dist/components.js');
const defs=window.OPTICAL_COMPONENTS,O=require('../dist/engine3d.js'),P=require('../dist/component-packs.js');
const {BenchView}=require('../dist/view3d.js');
const c=(id,type,x,y,yaw=0,params={})=>({id,type,name:id,x,y,z:100,yaw,pitch:0,roll:0,params:{...defs[type].defaults,...params}});
const scene=(params,wave)=>({version:8,boards:[{id:'b',x:0,y:0,cols:40,rows:40,spacing:25}],
 components:[c('L','laser',0,100,0,{wavelength:wave,power:100}),c('DM','dichroic',150,100,135,params)]});
const split=(params,wave)=>{const s=scene(params,wave);const segs=O.trace(s,defs).segments.filter(r=>r.fromId==='DM');const R=segs.filter(r=>r.branch.endsWith('R')).reduce((n,r)=>n+r.beamEnd.power,0),T=segs.filter(r=>r.branch.endsWith('T')).reduce((n,r)=>n+r.beamEnd.power,0);return{R,T}};
const approx=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);

// One selectable device type, two switchable behaviours.
assert.deepEqual(Object.keys(defs).filter(k=>/dichro/i.test(k)),['dichroic']);
assert.equal(defs.dichroic.name,'二向色镜');
assert.equal(defs.dichroic.rayBehavior,'dichroic');
assert.equal(defs.dichroic.defaults.dichroicType,'longpass');
assert.equal(defs.dichroic.defaults.reflectBand,undefined);
assert.equal(defs.longpassDichroic,undefined);assert.equal(defs.shortpassDichroic,undefined);

// Long pass transmits the long band and reflects the short band; short pass is mirrored.
const lp={dichroicType:'longpass',cutoffWavelength:650,reflection:98,transmission:95};
let out=split(lp,532);approx(out.R,98);approx(out.T,0);
out=split(lp,700);approx(out.R,0);approx(out.T,95);
const sp={dichroicType:'shortpass',cutoffWavelength:650,reflection:98,transmission:95};
out=split(sp,532);approx(out.R,0);approx(out.T,95);
out=split(sp,700);approx(out.R,98);approx(out.T,0);
// Boundary belongs to the transmitted band of a long pass and the reflected band of a short pass.
approx(split(lp,650).T,95);approx(split(sp,650).R,98);

// Old reflectBand designs are migrated instead of being reinterpreted silently.
const legacy=(reflectBand)=>({version:7,boards:[{id:'b',x:0,y:0,cols:20,rows:20,spacing:25}],
 components:[{id:'d',type:'dichroic',name:'d',x:100,y:100,height:100,rotation:45,params:{reflectBand,cutoffWavelength:650}}]});
assert.equal(O.migrate(legacy('short'),defs).components[0].params.dichroicType,'longpass');
assert.equal(O.migrate(legacy('long'),defs).components[0].params.dichroicType,'shortpass');
assert.equal(O.migrate(legacy('long'),defs).components[0].params.reflectBand,undefined);
assert.equal(O.migrate({version:8,boards:[{id:'b',x:0,y:0,cols:20,rows:20,spacing:25}],components:[c('d','dichroic',100,100,135)]},defs).components[0].params.dichroicType,'longpass');

// The type choice is a regular model parameter, so packs accept only the two known values.
const pack=t=>P.validate({kind:'optical-bench-components',version:1,id:'p',templates:[{id:'d',name:'DM',baseType:'dichroic',params:t}]},defs).templates[0].params;
assert.equal(pack({dichroicType:'shortpass',cutoffWavelength:760}).dichroicType,'shortpass');
assert.throws(()=>pack({dichroicType:'bandpass'}),/枚举/);
// The label names the active band, using the same LP/SP vocabulary as the wavelength filters.
const view=new BenchView({getContext:()=>({})});
assert.equal(view.componentName(c('a','dichroic',0,0,0,{dichroicType:'longpass',cutoffWavelength:650})),'长通二向色镜\n650 nm');
assert.equal(view.componentName(c('b','dichroic',0,0,0,{dichroicType:'shortpass',cutoffWavelength:760})),'短通二向色镜\n760 nm');
console.log('PASS single dichroic entry, long/short behaviour, boundary rule, legacy migration and pack validation');
