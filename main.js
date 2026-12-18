const { app, BrowserWindow, Menu, ipcMain, screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { createInputTracker } = require('./inputTracker');

const BASE_WINDOW_SIZE = 280;
const SCREEN_MARGIN = 24;
const MIN_SCALE = 0.5;
const MAX_SCALE = 2;

const DEFAULT_SETTINGS = { scale: 1, x: null, y: null };
const OPEN_SETTINGS_ON_START = process.argv.includes('--settings');

let petWindow = null;
let settingsWindow = null;
let settings = { ...DEFAULT_SETTINGS };
let dragTimer = null;
let dragOffset = null;
let lastDragPosition = null;
let saveTimer = null;

const inputTracker = createInputTracker({
  getWindow: () => petWindow,
  onMouseUp: () => stopDrag(),
});

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function petSize(scale = settings.scale) {
  return Math.round(BASE_WINDOW_SIZE * scale);
}

function settingsFilePath() {
  return path.join(app.getPath('userData'), 'brian-settings.json');
}

function loadSettings() {
  try {
    const saved = JSON.parse(fs.readFileSync(settingsFilePath(), 'utf8'));
    if (Number.isFinite(saved.scale)) settings.scale = clamp(saved.scale, MIN_SCALE, MAX_SCALE);
    if (Number.isFinite(saved.x)) settings.x = Math.round(saved.x);
    if (Number.isFinite(saved.y)) settings.y = Math.round(saved.y);
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const [x, y] = petWindow.getPosition();
  settings.x = x;
  settings.y = y;
  try {
    fs.writeFileSync(settingsFilePath(), JSON.stringify(settings, null, 2));
  } catch (error) {
    console.warn('Could not save settings:', error.message);
  }
}

function scheduleSaveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveSettings();
  }, 200);
}

function clampToWorkArea(x, y, width, height) {
  const display = screen.getDisplayNearestPoint({
    x: Math.round(x + width / 2),
    y: Math.round(y + height / 2),
  });
  const area = display.workArea;
  return {
    x: Math.round(clamp(x, area.x, area.x + area.width - width)),
    y: Math.round(clamp(y, area.y, area.y + area.height - height)),
  };
}

function getSettingsState() {
  const fallbackArea = screen.getPrimaryDisplay().workArea;
  const size = petSize();
  const bounds = petWindow && !petWindow.isDestroyed()
    ? petWindow.getBounds()
    : {
        x: Number.isFinite(settings.x) ? settings.x : fallbackArea.x,
        y: Number.isFinite(settings.y) ? settings.y : fallbackArea.y,
        width: size,
        height: size,
      };

  return {
    scale: settings.scale,
    x: bounds.x,
    y: bounds.y,
    size: bounds.width,
    workArea: screen.getDisplayMatching(bounds).workArea,
  };
}

function broadcastSettings() {
  if (!settingsWindow || settingsWindow.isDestroyed()) return;
  settingsWindow.webContents.send('settings:state', getSettingsState());
}

function placePet(x, y, size = petSize()) {
  if (!petWindow || petWindow.isDestroyed()) return;
  petWindow.setBounds({ x, y, width: size, height: size });
}

function movePet(x, y) {
  const size = petSize();
  const position = clampToWorkArea(x, y, size, size);
  placePet(position.x, position.y, size);
  settings.x = position.x;
  settings.y = position.y;
}

function applyScale(rawScale) {
  if (!petWindow || petWindow.isDestroyed()) return;
  const scale = clamp(Math.round(rawScale * 100) / 100, MIN_SCALE, MAX_SCALE);
  if (Math.abs(scale - settings.scale) < 0.001) return;

  const bounds = petWindow.getBounds();
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  settings.scale = scale;
  const size = petSize();
  const position = clampToWorkArea(centerX - size / 2, centerY - size / 2, size, size);

  placePet(position.x, position.y, size);
  settings.x = position.x;
  settings.y = position.y;
}

function resetSettings() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const area = screen.getPrimaryDisplay().workArea;
  const size = BASE_WINDOW_SIZE;
  const position = clampToWorkArea(
    area.x + area.width - size - SCREEN_MARGIN,
    area.y + area.height - size - SCREEN_MARGIN,
    size,
    size,
  );

  settings.scale = 1;
  placePet(position.x, position.y, size);
  settings.x = position.x;
  settings.y = position.y;
}

function startDrag() {
  if (!petWindow || petWindow.isDestroyed()) return;

  const cursor = screen.getCursorScreenPoint();
  const [windowX, windowY] = petWindow.getPosition();
  dragOffset = { x: cursor.x - windowX, y: cursor.y - windowY };
  lastDragPosition = null;

  clearInterval(dragTimer);
  dragTimer = setInterval(() => {
    if (!petWindow || petWindow.isDestroyed()) {
      stopDrag();
      return;
    }
    const cursorPoint = screen.getCursorScreenPoint();
    const size = petSize();
    const position = clampToWorkArea(
      cursorPoint.x - dragOffset.x,
      cursorPoint.y - dragOffset.y,
      size,
      size,
    );
    if (lastDragPosition && position.x === lastDragPosition.x && position.y === lastDragPosition.y) {
      return;
    }
    lastDragPosition = position;
    placePet(position.x, position.y, size);
  }, 16);
}

function stopDrag() {
  if (!dragTimer) return;
  clearInterval(dragTimer);
  dragTimer = null;
  dragOffset = null;
  lastDragPosition = null;
  saveSettings();
  broadcastSettings();
}

function createWindow() {
  const area = screen.getPrimaryDisplay().workArea;
  const size = petSize();
  const defaultX = area.x + area.width - size - SCREEN_MARGIN;
  const defaultY = area.y + area.height - size - SCREEN_MARGIN;
  const startX = Number.isFinite(settings.x) ? settings.x : defaultX;
  const startY = Number.isFinite(settings.y) ? settings.y : defaultY;
  const position = clampToWorkArea(startX, startY, size, size);
  settings.x = position.x;
  settings.y = position.y;

  petWindow = new BrowserWindow({
    width: size,
    height: size,
    x: position.x,
    y: position.y,
    show: false,
    frame: false,
    thickFrame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  petWindow.setAlwaysOnTop(true, 'screen-saver');
  petWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  petWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  petWindow.once('ready-to-show', () => {
    if (!petWindow || petWindow.isDestroyed()) return;
    petWindow.showInactive();
  });
  petWindow.on('closed', () => {
    stopDrag();
    petWindow = null;
  });

  petWindow.loadFile(path.join(__dirname, 'index.html'));
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    broadcastSettings();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 400,
    height: 480,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    title: 'Chỉnh sửa Brian',
    backgroundColor: '#14151f',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'settingsPreload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  settingsWindow.setMenuBarVisibility(false);
  settingsWindow.loadFile(path.join(__dirname, 'settings.html'));
  settingsWindow.once('ready-to-show', () => {
    if (!settingsWindow || settingsWindow.isDestroyed()) return;
    settingsWindow.show();
    settingsWindow.focus();
  });
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

ipcMain.on('pet:menu', () => {
  if (!petWindow || petWindow.isDestroyed()) return;
  Menu.buildFromTemplate([
    { label: 'Chỉnh sửa Brian…', click: openSettingsWindow },
    { type: 'separator' },
    { label: 'Thoát', click: () => app.quit() },
  ]).popup({ window: petWindow });
});

ipcMain.on('pet:drag-start', startDrag);
ipcMain.on('pet:drag-end', stopDrag);

ipcMain.handle('settings:get', () => getSettingsState());

ipcMain.on('settings:update', (_event, patch = {}) => {
  if (!petWindow || petWindow.isDestroyed()) return;

  if (Number.isFinite(patch.scale)) applyScale(patch.scale);
  if (Number.isFinite(patch.x) || Number.isFinite(patch.y)) {
    const bounds = petWindow.getBounds();
    movePet(
      Number.isFinite(patch.x) ? patch.x : bounds.x,
      Number.isFinite(patch.y) ? patch.y : bounds.y,
    );
  }

  scheduleSaveSettings();
  broadcastSettings();
});

ipcMain.on('settings:reset', () => {
  resetSettings();
  saveSettings();
  broadcastSettings();
});

ipcMain.on('settings:close', () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(() => {
    loadSettings();
    createWindow();
    inputTracker.start();
    if (OPEN_SETTINGS_ON_START) openSettingsWindow();
  });

  app.on('second-instance', (_event, argv) => {
    if (petWindow && !petWindow.isDestroyed()) petWindow.showInactive();
    if (argv.includes('--settings')) openSettingsWindow();
  });

  app.on('window-all-closed', () => app.quit());

  app.on('will-quit', () => {
    clearTimeout(saveTimer);
    saveTimer = null;
    stopDrag();
    saveSettings();
    inputTracker.stop();
  });
}
