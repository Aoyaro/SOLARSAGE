import { Capacitor, registerPlugin } from '@capacitor/core';

const Printer = registerPlugin<{ print(o: { name: string }): Promise<void> }>('Printer');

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

/**
 * Print a document view (body.printing-doc shows only the document in print CSS). In the browser this
 * is window.print(); in the Android app it opens Android's print dialog, where "Save as PDF" makes the file.
 */
export async function printDoc(name: string, docOnly = true) {
  if (docOnly) document.body.classList.add('printing-doc');
  if (isNative()) {
    // Android lays the page out after the dialog opens, so keep the print class until the user is back.
    const off = () => { document.body.classList.remove('printing-doc'); window.removeEventListener('pointerdown', off); };
    try { await Printer.print({ name: safe(name) }); window.addEventListener('pointerdown', off); }
    catch (e) { off(); throw e; }
    return;
  }
  await new Promise(r => setTimeout(r, 50));
  window.print();
  document.body.classList.remove('printing-doc');
}
