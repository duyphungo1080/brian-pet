const { screen } = require('electron');

let uIOhook = null;
try {
  ({ uIOhook } = require('uiohook-napi'));
} catch (error) {
  console.warn('uiohook-napi unavailable:', error.message);
}

function createInputTracker({ getWindow, onMouseUp }) {
  let started = false;
  let lastMoveAt = 0;
  let lastCursor = null;
  let down = false;
  let button = 0;

  function send(payload) {
    const win = getWindow();
    if (!win || win.isDestroyed()) return;
    win.webContents.send('pet:input', payload);
  }

  function sendMouse() {
    const win = getWindow();
    if (!win || win.isDestroyed()) return;

    const cursor = screen.getCursorScreenPoint();
    const { x, y, width, height } = win.getBounds();
    if (!width || !height) return;

    const dx = lastCursor ? cursor.x - lastCursor.x : 0;
    const dy = lastCursor ? cursor.y - lastCursor.y : 0;
    lastCursor = { x: cursor.x, y: cursor.y };

    win.webContents.send('pet:input', {
      kind: 'mouse',
      x: (cursor.x - x) / width,
      y: (cursor.y - y) / height,
      dx,
      dy,
      down,
      button,
    });
  }

  function handleKeyDown(event) {
    send({ kind: 'key', keycode: event.keycode });
  }

  function handleMouseMove() {
    const now = Date.now();
    if (now - lastMoveAt < 33) return;
    lastMoveAt = now;
    sendMouse();
  }

  function handleMouseDown(event) {
    down = true;
    button = event.button;
    lastMoveAt = Date.now();
    sendMouse();
  }

  function handleMouseUp(event) {
    down = false;
    button = event.button;
    lastMoveAt = Date.now();
    sendMouse();
    if (onMouseUp) onMouseUp();
  }

  function start() {
    if (!uIOhook || started) return;

    uIOhook.on('keydown', handleKeyDown);
    uIOhook.on('mousemove', handleMouseMove);
    uIOhook.on('mousedown', handleMouseDown);
    uIOhook.on('mouseup', handleMouseUp);

    try {
      uIOhook.start();
      started = true;
    } catch (error) {
      console.warn('uiohook-napi could not start:', error.message);
    }
  }

  function stop() {
    if (!started) return;
    try {
      uIOhook.stop();
    } catch {}
    started = false;
  }

  return { start, stop };
}

module.exports = { createInputTracker };
