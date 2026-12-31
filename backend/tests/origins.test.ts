import { describe, expect, it } from 'vitest';
import { isAllowedFrontendOrigin } from '../src/config/origins.js';

describe('frontend origin policy', () => {
  it('allows the configured frontend origin in every environment', () => {
    expect(isAllowedFrontendOrigin('http://localhost:5173', 'http://localhost:5173', 'production')).toBe(true);
  });
  it('allows Vite localhost fallback ports in development', () => {
    expect(isAllowedFrontendOrigin('http://localhost:5175', 'http://localhost:5173', 'development')).toBe(true);
    expect(isAllowedFrontendOrigin('http://127.0.0.1:5175', 'http://localhost:5173', 'development')).toBe(true);
  });
  it('does not allow alternate origins outside development', () => {
    expect(isAllowedFrontendOrigin('http://localhost:5175', 'http://localhost:5173', 'production')).toBe(false);
    expect(isAllowedFrontendOrigin('https://attacker.example', 'http://localhost:5173', 'development')).toBe(false);
    expect(isAllowedFrontendOrigin(undefined, 'http://localhost:5173', 'development')).toBe(false);
  });
});
