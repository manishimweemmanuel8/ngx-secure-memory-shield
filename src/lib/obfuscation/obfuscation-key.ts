/**
 * Ephemeral per-fragment key. Material is filled from `crypto.getRandomValues`
 * and zeroed on `wipe()`. Keys are never persisted and never logged.
 */
export class ObfuscationKey {
  readonly id: string;
  readonly createdAt: number;
  destroyedAt: number | null = null;
  material: Uint8Array;

  private constructor(material: Uint8Array, id: string) {
    this.material = material;
    this.id = id;
    this.createdAt = Date.now();
  }

  static generate(length: number): ObfuscationKey {
    const buf = new Uint8Array(length);
    getCryptoSource().getRandomValues(buf);
    return new ObfuscationKey(buf, randomId());
  }

  wipe(): void {
    if (this.destroyedAt !== null) return;
    this.material.fill(0);
    this.destroyedAt = Date.now();
  }
}

function getCryptoSource(): Crypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error(
      'ngx-secure-memory-shield: Web Crypto API (crypto.getRandomValues) is required.',
    );
  }
  return c;
}

function randomId(): string {
  const c = getCryptoSource() as Crypto & { randomUUID?: () => string };
  if (typeof c.randomUUID === 'function') return c.randomUUID();
  const bytes = new Uint8Array(16);
  c.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
