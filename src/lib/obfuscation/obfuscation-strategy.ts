import { InjectionToken } from '@angular/core';
import { SecureFragment } from './secure-fragment';

/**
 * Pluggable contract for obfuscating values in memory. Implementations must
 * never retain plaintext outside the synchronous scope of a method call.
 */
export interface ObfuscationStrategy {
  obfuscate(value: unknown): SecureFragment;
  reveal(fragment: SecureFragment): unknown;
  rotateKey(fragment: SecureFragment): SecureFragment;
  destroy(fragment: SecureFragment): void;
}

export const OBFUSCATION_STRATEGY = new InjectionToken<ObfuscationStrategy>(
  'ngx-secure-memory-shield.OBFUSCATION_STRATEGY',
);
