import { joinUrl } from '@/shared/utils/urls';

export type ShareOutcome = 'shared' | 'copied' | 'failed';

/** Native share sheet where available (phones), clipboard otherwise. */
export async function shareRoom(code: string): Promise<ShareOutcome> {
  const url = joinUrl(location.origin, code);
  const data = { title: 'Secret Hitler', text: `Join my Secret Hitler room: ${code}`, url };
  if (navigator.share && navigator.canShare?.(data) !== false) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
