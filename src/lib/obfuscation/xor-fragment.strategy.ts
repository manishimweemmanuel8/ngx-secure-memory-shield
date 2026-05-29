import { Injectable } from '@angular/core';
import { ObfuscationStrategy } from './obfuscation-strategy';
import { ObfuscationKey } from './obfuscation-key';
import { SecureFragment, ValueTag } from './secure-fragment';

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

/** Minimum number of chunks a fragment is split into. */
const MIN_CHUNKS = 2;

/**
 * Default obfuscation strategy: XOR the encoded value against an ephemeral
 * per-fragment random key, then split the resulting bytes into >=2
 * random-sized chunks so the obfuscated payload is non-contiguous in memory.
 */
@Injectable({ providedIn: 'root' })
export class XorFragmentStrategy implements ObfuscationStrategy {
  obfuscate(value: unknown): SecureFragment {
    const { bytes, tag } = encode(value);
    const key = ObfuscationKey.generate(Math.max(bytes.length, 1));
    xorInto(bytes, key.material);
    const chunks = splitRandom(bytes);
    bytes.fill(0);
    return new SecureFragment(chunks, key, tag, randomId());
  }

  reveal(fragment: SecureFragment): unknown {
    if (fragment.key.destroyedAt !== null) {
      throw new Error(
        'ngx-secure-memory-shield: cannot reveal a destroyed fragment.',
      );
    }
    const joined = joinChunks(fragment.chunks, fragment.totalLength);
    xorInto(joined, fragment.key.material);
    try {
      return decode(joined, fragment.tag);
    } finally {
      joined.fill(0);
    }
  }

  rotateKey(fragment: SecureFragment): SecureFragment {
    const plain = this.reveal(fragment);
    this.destroy(fragment);
    return this.obfuscate(plain);
  }

  destroy(fragment: SecureFragment): void {
    fragment.wipe();
  }
}

function encode(value: unknown): { bytes: Uint8Array; tag: ValueTag } {
  if (value === null) return { bytes: new Uint8Array(0), tag: ValueTag.Null };
  if (value === undefined)
    return { bytes: new Uint8Array(0), tag: ValueTag.Undefined };
  if (typeof value === 'string') {
    return { bytes: TEXT_ENCODER.encode(value), tag: ValueTag.String };
  }
  return { bytes: TEXT_ENCODER.encode(JSON.stringify(value)), tag: ValueTag.Json };
}

function decode(bytes: Uint8Array, tag: ValueTag): unknown {
  switch (tag) {
    case ValueTag.Null:
      return null;
    case ValueTag.Undefined:
      return undefined;
    case ValueTag.String:
      return TEXT_DECODER.decode(bytes);
    case ValueTag.Json:
      return JSON.parse(TEXT_DECODER.decode(bytes));
  }
}

function xorInto(target: Uint8Array, key: Uint8Array): void {
  for (let i = 0; i < target.length; i++) target[i] ^= key[i];
}

function splitRandom(buf: Uint8Array): Uint8Array[] {
  if (buf.length === 0) return [new Uint8Array(0)];
  if (buf.length < MIN_CHUNKS) {
    return [Uint8Array.from(buf)];
  }
  const split = 1 + Math.floor(Math.random() * (buf.length - 1));
  return [Uint8Array.from(buf.subarray(0, split)), Uint8Array.from(buf.subarray(split))];
}

function joinChunks(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function randomId(): string {
  const c = (globalThis as { crypto?: Crypto & { randomUUID?: () => string } })
    .crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `frag_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}
