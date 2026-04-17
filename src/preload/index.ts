import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  db: {
    query: (sql: string, params?: any[]) => ipcRenderer.invoke('db:query', sql, params),
    run: (sql: string, params?: any[]) => ipcRenderer.invoke('db:run', sql, params),
    get: (sql: string, params?: any[]) => ipcRenderer.invoke('db:get', sql, params)
  },

  session: {
    start: (data: any) => ipcRenderer.invoke('session:start', data),
    end: (sessionId: number, data: any) => ipcRenderer.invoke('session:end', sessionId, data),
    addNoteEvent: (sessionId: number, event: any) => ipcRenderer.invoke('session:addNoteEvent', sessionId, event)
  },

  scales: {
    getAll: () => ipcRenderer.invoke('scales:getAll'),
    getByKey: (keySignature: string) => ipcRenderer.invoke('scales:getByKey', keySignature)
  },

  progress: {
    get: (userId: number, scaleId: number) => ipcRenderer.invoke('progress:get', userId, scaleId),
    update: (userId: number, scaleId: number, data: any) => ipcRenderer.invoke('progress:update', userId, scaleId, data),
    getAll: (userId: number) => ipcRenderer.invoke('progress:getAll', userId)
  },

  analytics: {
    getRecentSessions: (userId: number, limit?: number) => ipcRenderer.invoke('analytics:getRecentSessions', userId, limit),
    getTroubleSpots: (userId: number) => ipcRenderer.invoke('analytics:getTroubleSpots', userId)
  }
});
