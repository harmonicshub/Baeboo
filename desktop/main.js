const { app, BrowserWindow, Menu, dialog, shell } = require("electron");

const SITE = "https://baeboo.vercel.app";

function createWindow() {
  const win = new BrowserWindow({
    width: 1100, height: 750, minWidth: 360, minHeight: 500, backgroundColor: "#160A20",
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true },
  });

  // Google does not allow its sign-in inside embedded app windows
  const guard = (event, url) => {
    const u = new URL(url);
    if (u.pathname.endsWith("/auth/v1/authorize") && u.searchParams.get("provider") === "google") {
      event.preventDefault();
      dialog.showMessageBox(win, {
        message: "Google sign-in isn't available in the Windows app yet.",
        detail: "Log in with email and password. If you signed up with Google, use \"Forgot password?\" to create one.",
      });
    } else if (u.origin !== SITE) {
      event.preventDefault();
      if (u.protocol === "https:") shell.openExternal(url);
    }
  };
  win.webContents.on("will-navigate", guard);
  win.webContents.on("will-redirect", (event) => { if (event.isMainFrame) guard(event, event.url); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("did-fail-load", (_e, code, _desc, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return; // -3 is a cancelled load
    dialog.showMessageBox(win, { message: "Baeboo couldn't connect. Check your internet.", buttons: ["Try again", "Close"], cancelId: 1 })
      .then(({ response }) => (response === 0 ? win.loadURL(`${SITE}/chat`) : win.close()));
  });

  win.loadURL(`${SITE}/chat`);
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: "editMenu" }, { role: "viewMenu" }]));
  createWindow();
});
app.on("window-all-closed", () => app.quit());
