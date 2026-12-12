export type BackHandler = () => boolean;

const handlers: BackHandler[] = [];

/** Registers a handler; the most recently registered one is asked first. */
export function registerBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index >= 0) handlers.splice(index, 1);
  };
}

/** Returns true if some handler consumed the "back" action. */
export function handleBack(): boolean {
  for (let i = handlers.length - 1; i >= 0; i -= 1) {
    if (handlers[i]()) return true;
  }
  return false;
}
