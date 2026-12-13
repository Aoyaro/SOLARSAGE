import { Capacitor } from '@capacitor/core';

/** True inside the Android app (Capacitor), false in a browser. */
export const isNative = () => Capacitor.isNativePlatform();

const safe = (name: string) => name.replace(/[\\/:*?"<>|]/g, '-');

/**
 * Save a text file. In the browser it downloads; in the Android app (where WebView downloads don't work)
 * it writes the file to the app's cache and opens the Android share sheet (Drive, WhatsApp, email, Files…).
 */
export async function saveText(name: string, text: string, type: string) {
  name = safe(name);
  if (isNative()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: name, files: [uri], dialogTitle: `Save or send ${name}` });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
