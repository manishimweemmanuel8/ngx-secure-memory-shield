import { ObfuscationKey } from './obfuscation-key';

/** Type tag byte prepended to encoded payload so reveal knows how to decode. */
export const enum ValueTag {
  String = 1,
  Json = 2,
  Null = 3,
  Undefined = 4,
}

/**
 * Obfuscated byte container split across multiple chunks. No plaintext getter.
 * Chunks are intentionally non-contiguous so a memory scan cannot recover a
 * plaintext-shaped buffer in one read.
 */
export class SecureFragment {
  readonly id: string;
  readonly createdAt: number;
  readonly tag: ValueTag;
  readonly key: ObfuscationKey;
  readonly chunks: Uint8Array[];
  readonly totalLength: number;

  constructor(
    chunks: Uint8Array[],
    key: ObfuscationKey,
    tag: ValueTag,
    id: string,
  ) {
    this.chunks = chunks;
    this.key = key;
    this.tag = tag;
    this.id = id;
    this.createdAt = Date.now();
    this.totalLength = chunks.reduce((n, c) => n + c.length, 0);
  }

  /** Zero-fill every chunk and the key. */
  wipe(): void {
    for (const c of this.chunks) c.fill(0);
    this.chunks.length = 0;
    this.key.wipe();
  }
}
