// Remote overlay inspired by brightcraft/moonlight-tizen v2.0.0.
// Keep TV navigation out of the keyboard events forwarded to the host.
const StreamTools = (function () {
  let active = null;
  let panel = null;
  let cursor = 0;
  let held = null;

  const actions = [
    ['tools.resume', close],
    ['tools.apps', stop],
    ['Esc', () => chord(0, 0x1B, 0)],
    ['Alt + Tab', () => chord(0xA4, 0x09, 0x04)],
    ['Win + D', () => chord(0x5B, 0x44, 0x08)],
    ['tools.xbox', () => chord(0x5B, 0x7A, 0x08)]
  ];

  function close() {
    if (!panel) return;
    panel.remove();
    panel = null;
    const canvas = document.getElementById('nacl_module');
    if (canvas && active) canvas.focus();
  }

  function chord(modifier, key, mask) {
    close();
    if (!active || !active.connected || active.stopping) return;
    const send = (code, action, flags) =>
      Module.sendLiSendKeyboardEvent(0x8000 | code, action, flags);
    if (modifier) send(modifier, 3, mask);
    try {
      send(key, 3, mask);
      send(key, 4, mask);
    } finally {
      if (modifier) send(modifier, 4, 0);
    }
  }

  function select(index) {
    cursor = (index + actions.length) % actions.length;
    panel.querySelectorAll('button')[cursor].focus();
  }

  function open() {
    if (panel) return close();
    if (!active || !active.connected || active.stopping) return;
    panel = document.createElement('section');
    panel.id = 'stream-tools';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', t('tools.title'));
    const title = document.createElement('strong');
    title.textContent = t('tools.title');
    panel.appendChild(title);
    const info = document.createElement('p');
    info.textContent = t('tools.settings') + ' · ' + active.settings;
    panel.appendChild(info);
    actions.forEach(([label, run]) => {
      const button = document.createElement('button');
      button.textContent = label.startsWith('tools.') ? t(label) : label;
      button.onclick = run;
      panel.appendChild(button);
    });
    document.body.appendChild(panel);
    select(0);
  }

  function reset() {
    if (active) clearTimeout(active.timer);
    active = null;
    close();
  }

  function finish() {
    if (!active) return;
    const host = active.host;
    reset();
    // Never block the UI waiting for an unresponsive PC.
    showApps(host);
    host.refreshServerInfo().then(function () {
      if (api !== host || isInGame) return;
      document.querySelectorAll('#game-grid .game-container').forEach(card => {
        card.classList.toggle('current-game', card.id === 'game-' + host.currentGame);
      });
    }, function () {});
  }

  function stop() {
    const session = active;
    if (!session || session.stopping) return;
    close();
    session.stopping = true;
    clearTimeout(session.timer);
    if (!session.started) return finish();
    session.timer = setTimeout(function () {
      if (active === session) finish();
    }, 4000);
    try {
      Module.stopStream();
    } catch (error) {
      finish();
    }
  }

  function begin(host, settings) {
    reset();
    const session = {host, settings, started: false, connected: false, stopping: false};
    active = session;
    session.timer = setTimeout(function () {
      if (active !== session) return;
      snackbarLogLong(t('tools.timeout'));
      stop();
    }, 30000);
    return session;
  }

  function connected() {
    if (!active || active.stopping || !active.started) return false;
    clearTimeout(active.timer);
    active.connected = true;
    return true;
  }

  function intercept(event) {
    const key = event.keyCode;
    if (event.type === 'keyup') {
      if (held !== key) return;
      held = null;
    } else {
      const back = key === 10009 || event.key === 'XF86Back';
      const media = key === 10252 || key === 415 || key === 19;
      const menuKey = panel && [13, 32, 37, 38, 39, 40, 27].includes(key);
      if (!active && held !== key) return;
      if (held !== key && !(back || media || menuKey || key === 403)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat || held === key) return;
      held = key;
      if (media) return open();
      if (back || key === 403) return panel && back ? close() : stop();
      if (key === 27) return close();
      if (key === 13 || key === 32) return actions[cursor][1]();
      return select(cursor + (key === 37 || key === 38 ? -1 : 1));
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function install() {
    ['MediaPlayPause', 'MediaPlay', 'MediaPause'].forEach(name => {
      try { tizen.tvinputdevice.registerKey(name); } catch (_) { /* Optional on some remotes. */ }
    });
    window.addEventListener('keydown', intercept, true);
    window.addEventListener('keyup', intercept, true);
    window.addEventListener('blur', () => { held = null; });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { held = null; stop(); }
    });
  }

  return {install, begin, reset, connected, finish, current: session => active === session && !session.stopping};
})();
