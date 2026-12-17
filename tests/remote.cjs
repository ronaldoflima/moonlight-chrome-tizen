const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(__dirname + '/../' + file, 'utf8');

function setup() {
  const events = {}, timers = new Map(), log = [];
  let focused, panel;
  function element(tag) {
    return { tag, children: [], focus() { focused = this; },
      remove() { panel = null; },
      setAttribute() {}, appendChild(child) { this.children.push(child); },
      querySelectorAll(name) { return this.children.filter(c => c.tag === name); }
    };
  }
  const host = { refreshServerInfo: () => new Promise(() => {}) };
  const ctx = vm.createContext({
    navigator: {language: 'pt-BR'}, window: {addEventListener(k, fn) {events[k] = fn;}},
    setTimeout(fn, delay) { timers.set(delay, fn); return delay; },
    clearTimeout(id) { timers.delete(id); },
    document: {readyState:'loading', addEventListener(k,fn) {events[k] = fn;},
      createElement:element, getElementById: () => null,
      body: {appendChild(el) {panel = el;}}},
    Module: { stopStream() { log.push('stop'); },
      sendLiSendKeyboardEvent(...args) {log.push(args);} },
    tizen: { tvinputdevice: {registerKey() {}} },
    api: host, snackbarLogLong: m => log.push(m), showApps: h => { assert.equal(h,host); log.push('apps'); }
  });
  for(const file of ['i18n','stream_tools']) vm.runInContext(read('wasm/platform/'+file+'.js'),ctx);
  const tools = vm.runInContext('StreamTools',ctx);
  tools.install();
  function press(keyCode, type='keydown', repeat=false) {
    let blocked = false;
    events[type]({type,keyCode,repeat,preventDefault(){},stopImmediatePropagation(){blocked=true;}});
    return blocked;
  }
  function tap(k) { const b = press(k); press(k,'keyup'); return b; }
  function start() { const s=tools.begin(host,'1080p'); s.started=true; tools.connected(); }
  return {ctx,events,tools,timers,host,log,press,tap,start,
    panel:()=>panel, focus:()=>focused.textContent};
}

test('Back disconnects once without quitting the host, even when refresh stalls',()=>{
  const x=setup(); x.start();
  assert.ok(x.press(10009)); x.press(10009,'keydown',true);
  x.tools.finish(); x.tools.finish(); x.press(10009,'keyup');
  assert.deepEqual(x.log,['stop','apps']);
  assert.equal(x.tap(10009),false);
});
test('Play/Pause opens tools, Back dismisses, ordinary keys pass through',()=>{
  const x=setup(); x.start(); assert.equal(x.tap(65),false);
  x.tap(10252); assert.equal(x.focus(),'Continuar');
  x.tap(10009); assert.equal(x.panel(),null); assert.deepEqual(x.log,[]);
  x.tap(415); x.tap(40); x.tap(13); assert.deepEqual(x.log,['stop']);
  x.timers.get(4000)(); assert.deepEqual(x.log,['stop','apps']);
});
test('Xbox shortcut sends Win + F11 and releases in reverse order',()=>{
  const x=setup(); x.start(); x.tap(10252); x.tap(38); x.tap(13);
  assert.deepEqual(x.log,[[0x805b,3,8],[0x807a,3,8],[0x807a,4,8],[0x805b,4,0]]);
  assert.equal(x.panel(),null);
});
test('Back during launch invalidates late replies without stopping an idle decoder',()=>{
  const x=setup(), s=x.tools.begin(x.host,''); x.tap(10009);
  assert.equal(x.tools.current(s),false); assert.equal(x.tools.connected(),false);
  assert.deepEqual(x.log,['apps']);
});
test('Connection timeout, backgrounding, repeated red key and late callbacks',()=>{
  const x=setup(); x.tools.begin(x.host,''); x.timers.get(30000)();
  assert.equal(x.log.pop(),'apps'); x.log.length=0;
  x.start(); assert.equal(x.timers.size,0);
  x.ctx.document.hidden=true; x.events.visibilitychange(); x.tap(403);
  assert.equal(x.tools.connected(),false);
  x.tools.finish(); assert.deepEqual(x.log,['stop','apps']);
});
test('All markup and literal translation keys exist in each locale',()=>{
  const x=setup(), html=read('wasm/index.html');
  const keys=Array.from(html.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g),m=>m[1]);
  for(const file of ['index','messages','stream_tools','navigation']){
    const src=read('wasm/platform/'+file+'.js');
    keys.push(...Array.from(src.matchAll(/\bt\(['"]([\w.]+)['"]/g),m=>m[1]));
  }
  for(const table of Object.values(vm.runInContext('I18N_STRINGS',x.ctx))){
    for(const k of keys) assert.ok(table[k],k);
  }
  const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
});
test('1080p60 profiles apply once and Manual preserves custom values',()=>{
  const data={}, slider={MaterialSlider:{change(v){slider.value=v;}}};
  const toggle={MaterialIconToggle:{check(){},uncheck(){}}};
  const ctx=vm.createContext({window:{addEventListener(){}},document:{querySelector:()=>toggle},
    $:id=>({0:slider,val:()=>slider.value,html(){},data:()=>id==='#selectResolution'?'1920:1080':'60'})});
  vm.runInContext(read('wasm/platform/index.js'),ctx);
  ctx.storeData=(k,v)=>data[k]=v;
  ctx.applyProfile('cable');assert.deepEqual(data,{framePacing:false,audioSync:false,bitrate:'20'});
  ctx.applyProfile('wifi');assert.deepEqual(data,{framePacing:true,audioSync:true,bitrate:'12'});
  slider.value='17.5';ctx.applyProfile('manual');assert.equal(slider.value,'17.5');
});

test('Remote navigation goes from apps to hosts to the normal Tizen exit prompt',()=>{
  const ctx=vm.createContext({window:{addEventListener(){}},document:{getElementById(id){
    if (id==='backIcon') return {click:()=>ctx.backToPC()};
    return {children:[]};
  }},tvKey:{KEY_RETURN:10009}});
  for(const name of ['navigation','remote_controller']) vm.runInContext(read('wasm/platform/'+name+'.js'),ctx);
  let count=0;
  ctx.showTerminateMoonlightDialog=()=>count++;
  ctx.backToPC=()=>vm.runInContext('Navigation.pop()',ctx);
  vm.runInContext('Navigation.start();Navigation.push(Views.Hosts);Navigation.push(Views.Apps)',ctx);
  const back=repeat=>ctx.remoteControllerHandler({keyCode:10009,repeat,preventDefault(){}});
  back(false);assert.equal(vm.runInContext('Navigation.onApps()',ctx),false);
  back(true);assert.equal(count,0);
  back(false);assert.equal(count,1);
});

test('No external application launch privilege, duplicate dialogs or missing scripts',()=>{
  assert.doesNotMatch(read('res/config.xml'),/privilege\/application\.launch/);
  const src=read('wasm/index.html');
  for(const [,file] of src.matchAll(/src="(platform\/[^"]+.js)"/g)){
    new vm.Script(read('wasm/'+file));
  }
  assert.match(read('wasm/platform/index.js'),/getCurrentApplication\(\)\.exit\(\)/);
});
