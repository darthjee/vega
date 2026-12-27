import { browserHost } from '../../src/core/browser-host.js';

describe('browserHost', () => {
  it('prefers X-Forwarded-Host over Host', () => {
    expect(browserHost({ 'x-forwarded-host': 'app.example.com', host: 'backend:8080' })).toBe('app.example.com');
  });

  it('falls back to Host when X-Forwarded-Host is absent', () => {
    expect(browserHost({ host: 'backend:8080' })).toBe('backend:8080');
  });

  it('keeps an empty X-Forwarded-Host instead of falling back', () => {
    expect(browserHost({ 'x-forwarded-host': '', host: 'backend:8080' })).toBe('');
  });

  it('returns undefined when neither header is present', () => {
    expect(browserHost({})).toBeUndefined();
  });
});
