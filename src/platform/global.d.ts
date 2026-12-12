interface BrxBridge {
  platform: 'electron';
  openExternal: (url: string) => Promise<void>;
}

interface Window {
  brx?: BrxBridge;
}
