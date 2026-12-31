import { describe, expect, it } from 'vitest';
import { escapeHtml, isSafeHttpUrl } from '../html';

describe('html utilities', () => {
  it('escapes HTML meta-characters to neutralize XSS payloads', () => {
    const payload = `<img src=x onerror="alert('xss')">&`;
    expect(escapeHtml(payload)).toBe(
      '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;',
    );
  });

  it('allows https, http, and single-slash relative asset URLs', () => {
    expect(isSafeHttpUrl('https://abc.supabase.co/storage/v1/img.webp')).toBe(
      true,
    );
    expect(isSafeHttpUrl('http://localhost:54321/storage/img.png')).toBe(true);
    expect(isSafeHttpUrl('/assets/palam.webp')).toBe(true);
  });

  it('rejects javascript:, data:, and protocol-relative URLs', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(
      false,
    );
    expect(isSafeHttpUrl('//evil.example/image.jpg')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
  });
});
