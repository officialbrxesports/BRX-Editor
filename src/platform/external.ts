/** Opens a web link or mailto: link outside the app. */
export function openExternal(url: string): void {
  if (window.brx) {
    void window.brx.openExternal(url);
    return;
  }
  if (url.startsWith('mailto:')) {
    window.location.href = url;
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
