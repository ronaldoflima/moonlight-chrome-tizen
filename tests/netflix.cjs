const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(__dirname + '/../wasm/platform/index.js','utf8');
const handler = src.match(/var netflixExitPending[\s\S]*?\n\}/)[0];

for (const mode of ['visible then hidden', 'hidden before callback', 'error', 'exception', 'timeout']) {
  test(mode, () => {
    let timer, changed, success, failure, target, launches = 0, exits = 0, messages = 0;
    const document = {
      hidden: false,
      addEventListener(name, fn) { assert.equal(name,'visibilitychange'); changed = fn; },
      removeEventListener(name, fn) { assert.equal(changed,fn); changed = null; }
    };
    const application = {
      getCurrentApplication: () => ({exit() { exits++; }}),
      launch(id, ok, fail) {
        launches++;
        target = id;
        success = ok;
        failure = fail;
        if (mode === 'exception') throw Error('Unavailable');
      }
    };
    const context = {document, tizen: {application}, snackbarLogLong() { messages++; },
      setTimeout(fn) { timer = fn; }, clearTimeout() { timer = null; }};
    vm.runInNewContext(handler, context);
    context.exitToNetflix();
    assert.equal(target, 'org.tizen.netflix-app');
    assert.equal(exits, 0);
    if (mode === 'error') failure();
    if (mode === 'timeout') timer();
    if (mode.includes('hidden')) {
      context.exitToNetflix();
      if (mode.startsWith('visible')) success();
      assert.equal(exits, 0);
      document.hidden = true;
      changed();
      success();
      assert.equal(exits, 1);
      assert.equal(messages, 0);
    } else {
      assert.equal(exits, 0);
      assert.equal(messages, 1);
    }
    assert.equal(launches, 1);
    assert.equal(context.netflixExitPending, false);
    assert.equal(changed, null);
    assert.equal(timer, null);
  });
}
