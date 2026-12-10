/**
 * Open while this tab holds its seat. Intents wait here during a reconnect, so a vote cast in a
 * network blip goes out once the seat is back instead of failing with `notInRoom`.
 */
export function createGate() {
  let open = false;
  let waiters: (() => void)[] = [];

  return {
    set(next: boolean) {
      open = next;
      if (next) for (const wake of waiters.splice(0)) wake();
    },
    /** True once open, false if `ms` passes first. */
    wait(ms: number): Promise<boolean> {
      if (open) return Promise.resolve(true);
      return new Promise((resolve) => {
        const wake = () => {
          clearTimeout(timer);
          resolve(true);
        };
        const timer = setTimeout(() => {
          waiters = waiters.filter((w) => w !== wake);
          resolve(false);
        }, ms);
        waiters.push(wake);
      });
    },
  };
}
