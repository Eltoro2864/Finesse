export const notificationsSupported = () => typeof window !== "undefined" && "Notification" in window;
export const permissionState = (): NotificationPermission | "unsupported" =>
  notificationsSupported() ? Notification.permission : "unsupported";
/** Only call from a direct user action. */
export async function askPermission() {
  if (!notificationsSupported()) return "unsupported" as const;
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}
export function notify(title: string, body: string) {
  if (permissionState() !== "granted") return;
  try {
    new Notification(title, { body, icon: "/icon-192.png" });
  } catch {
    /* some mobile browsers only allow notifications from an installed app */
  }
}
