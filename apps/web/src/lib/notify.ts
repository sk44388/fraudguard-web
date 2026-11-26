import { isDesktop } from "./api";

export async function notify(title: string, body: string) {
  try {
    if (isDesktop) {
      const n = await import("@tauri-apps/plugin-notification");
      let ok = await n.isPermissionGranted();
      if (!ok) ok = (await n.requestPermission()) === "granted";
      if (ok) n.sendNotification({ title, body });
      return;
    }
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") new Notification(title, { body, icon: "/icon-192.png" });
  } catch {
    void 0;
  }
}

export async function askNotificationPermission() {
  if (isDesktop) {
    const n = await import("@tauri-apps/plugin-notification");
    return (await n.requestPermission()) === "granted";
  }
  if (!("Notification" in window)) return false;
  return (await Notification.requestPermission()) === "granted";
}
