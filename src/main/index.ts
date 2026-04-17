import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import { join } from 'path';
import { PianoDatabase } from './database';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
try {
  if (require('electron-squirrel-startup')) {
    app.quit();
  }
} catch (e) {
  // Not on Windows, ignore
}

let mainWindow: BrowserWindow | null = null;
let database: PianoDatabase | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    titleBarStyle: 'default',
    backgroundColor: '#1a1a2e'
  });

  Menu.setApplicationMenu(null);

  // electron-vite sets ELECTRON_RENDERER_URL in dev mode
  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  database = new PianoDatabase();
  await database.initialize();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers for database operations
ipcMain.handle('db:query', async (_, sql: string, params?: any[]) => {
  if (!database) throw new Error('Database not initialized');
  return database.query(sql, params);
});

ipcMain.handle('db:run', async (_, sql: string, params?: any[]) => {
  if (!database) throw new Error('Database not initialized');
  return database.run(sql, params);
});

ipcMain.handle('db:get', async (_, sql: string, params?: any[]) => {
  if (!database) throw new Error('Database not initialized');
  return database.get(sql, params);
});

// Session management
ipcMain.handle('session:start', async (_, data: any) => {
  if (!database) throw new Error('Database not initialized');
  return database.startSession(data);
});

ipcMain.handle('session:end', async (_, sessionId: number, data: any) => {
  if (!database) throw new Error('Database not initialized');
  return database.endSession(sessionId, data);
});

ipcMain.handle('session:addNoteEvent', async (_, sessionId: number, event: any) => {
  if (!database) throw new Error('Database not initialized');
  return database.addNoteEvent(sessionId, event);
});

// Scale operations
ipcMain.handle('scales:getAll', async () => {
  if (!database) throw new Error('Database not initialized');
  return database.getAllScales();
});

ipcMain.handle('scales:getByKey', async (_, keySignature: string) => {
  if (!database) throw new Error('Database not initialized');
  return database.getScalesByKey(keySignature);
});

// Progress tracking
ipcMain.handle('progress:get', async (_, userId: number, scaleId: number) => {
  if (!database) throw new Error('Database not initialized');
  return database.getProgress(userId, scaleId);
});

ipcMain.handle('progress:update', async (_, userId: number, scaleId: number, data: any) => {
  if (!database) throw new Error('Database not initialized');
  return database.updateProgress(userId, scaleId, data);
});

ipcMain.handle('progress:getAll', async (_, userId: number) => {
  if (!database) throw new Error('Database not initialized');
  return database.getAllProgress(userId);
});

// Analytics
ipcMain.handle('analytics:getRecentSessions', async (_, userId: number, limit: number = 10) => {
  if (!database) throw new Error('Database not initialized');
  return database.getRecentSessions(userId, limit);
});

ipcMain.handle('analytics:getTroubleSpots', async (_, userId: number) => {
  if (!database) throw new Error('Database not initialized');
  return database.getTroubleSpots(userId);
});
