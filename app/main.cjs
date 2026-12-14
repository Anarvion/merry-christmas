const { app, BrowserWindow, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');

function checkUpdates(win) {
  if (!app.isPackaged) return; // only the installed app updates itself
  autoUpdater.on('update-downloaded', async ({ version }) => {
    const { response } = await dialog.showMessageBox(win, {
      type: 'info',
      message: `Version ${version} is ready`,
      detail: 'Restart now to update?',
      buttons: ['Restart', 'Later'],
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  autoUpdater.on('error', (err) => console.error('Update failed:', err));
  autoUpdater.checkForUpdates().catch(() => {});
}

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1180, height: 760, minWidth: 720, minHeight: 520,
    backgroundColor: '#0b1030', autoHideMenuBar: true, title: 'Merry Christmas',
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'index.html'));
  checkUpdates(win);
});
app.on('window-all-closed', () => app.quit());
