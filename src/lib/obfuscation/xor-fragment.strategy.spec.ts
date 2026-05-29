import { XorFragmentStrategy } from './xor-fragment.strategy';

describe('XorFragmentStrategy', () => {
  let strategy: XorFragmentStrategy;
  beforeEach(() => (strategy = new XorFragmentStrategy()));

  it.each([
    ['string', 'hello world'],
    ['empty string', ''],
    ['unicode', '日本語🔐emoji'],
    ['number', 42],
    ['boolean true', true],
    ['boolean false', false],
    ['null', null],
    ['object', { a: 1, b: ['x', 'y'], c: { d: true } }],
    ['array', [1, 'two', null, { z: 9 }]],
    ['large string', 'A'.repeat(10_000)],
  ])('round-trips %s', (_label, value) => {
    const frag = strategy.obfuscate(value);
    expect(strategy.reveal(frag)).toEqual(value);
  });

  it('splits payloads into at least 2 chunks when length >= 2', () => {
    const frag = strategy.obfuscate('abcdef');
    expect(frag.chunks.length).toBeGreaterThanOrEqual(2);
  });

  it('produces non-plaintext bytes (XOR actually applied)', () => {
    const value = 'SECRET_MARKER_12345';
    const frag = strategy.obfuscate(value);
    const joined = Buffer.concat(frag.chunks.map((c) => Buffer.from(c)));
    expect(joined.toString('utf-8')).not.toContain('SECRET_MARKER');
  });

  it('rotateKey changes the key but preserves the value', () => {
    const frag1 = strategy.obfuscate('hello');
    const keyId1 = frag1.key.id;
    const frag2 = strategy.rotateKey(frag1);
    expect(frag2.key.id).not.toBe(keyId1);
    expect(strategy.reveal(frag2)).toBe('hello');
  });

  it('destroy wipes key material', () => {
    const frag = strategy.obfuscate('hello');
    strategy.destroy(frag);
    expect(frag.key.destroyedAt).not.toBeNull();
    expect(frag.chunks.length).toBe(0);
  });

  it('reveal after destroy throws', () => {
    const frag = strategy.obfuscate('hello');
    strategy.destroy(frag);
    expect(() => strategy.reveal(frag)).toThrow();
  });
});
