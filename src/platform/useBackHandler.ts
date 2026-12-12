import { useEffect, useRef } from 'react';
import { registerBackHandler } from './backStack';

/** While the component is mounted, `handler` runs on Back/Esc; return true if it handled it. */
export function useBackHandler(handler: () => boolean): void {
  const ref = useRef(handler);

  useEffect(() => {
    ref.current = handler;
  });

  useEffect(() => registerBackHandler(() => ref.current()), []);
}
