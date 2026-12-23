const { app, BrowserWindow, protocol, net } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

protocol.registerSchemesAsPrivileged([{ scheme: 'aether', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true
} }])

function openWindow() {
  const window = new BrowserWindow({ width: 1250, height: 850, minWidth: 360, minHeight: 500,
    title: 'Aether Weather', backgroundColor: '#101b32', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false } })
  window.loadURL('aether://app/?native=windows')
}

app.whenReady().then(() => {
  const root = path.join(__dirname, '..', 'dist')
  protocol.handle('aether', request => {
    const pathname = decodeURIComponent(new URL(request.url).pathname)
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 })
    return net.fetch(pathToFileURL(file).href)
  })
  openWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) openWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
