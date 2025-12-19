import { app, BrowserWindow } from 'electron';
import path from 'path';
import { spawn } from 'child_process';
import chokidar from 'chokidar';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
// if (require('electron-squirrel-startup')) {
//   app.quit();
// }

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        autoHideMenuBar: true, // Hide the default menu bar
    });

    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

    if (!app.isPackaged) {
        mainWindow.loadURL(devUrl);
        // mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
}

let pythonProcess: any = null;

function startBackend() {
    const backendPath = path.join(__dirname, '../backend/server.py');
    // Using simple python command, assuming it is in PATH
    pythonProcess = spawn('python', [backendPath]);

    pythonProcess.stdout.on('data', (data: Buffer) => {
        console.log(`Backend stdout: ${data}`);
    });

    pythonProcess.stderr.on('data', (data: Buffer) => {
        console.error(`Backend stderr: ${data}`);
    });

    pythonProcess.on('close', (code: number) => {
        console.log(`Backend process exited with code ${code}`);
    });
}

function startPluginWatcher() {
    const pluginDir = path.join(__dirname, '../plugins');
    const watcher = chokidar.watch(pluginDir, {
        ignored: /(^|[\/\\])\../, // ignore dotfiles
        persistent: true
    });

    watcher
        .on('addDir', path => console.log(`Plugin detected: ${path}`))
        .on('change', path => console.log(`Plugin file changed: ${path}`))
        .on('unlinkDir', path => console.log(`Plugin removed: ${path}`));
}

app.whenReady().then(() => {
    startBackend();
    startPluginWatcher();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (pythonProcess) {
        pythonProcess.kill();
    }
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
