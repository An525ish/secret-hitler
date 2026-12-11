import { logger } from './logger.ts';

/** Timer callbacks run outside any intent's try/catch: one bad room must not crash every game. */
export function safely(label: string, fn: () => void): () => void {
  return () => {
    try {
      fn();
    } catch (error) {
      logger.error(`${label} failed`, error);
    }
  };
}
