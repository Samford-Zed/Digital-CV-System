export function isAllowedFrontendOrigin(origin: string | undefined, configuredOrigin: string, nodeEnv: string): boolean {
  if (!origin) return false;
  if (origin === new URL(configuredOrigin).origin) return true;
  if (nodeEnv !== 'development') return false;
  try {
    const candidate = new URL(origin);
    return origin === candidate.origin && candidate.protocol === 'http:' &&
      (candidate.hostname === 'localhost' || candidate.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}
