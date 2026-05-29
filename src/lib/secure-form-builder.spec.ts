import { TestBed } from '@angular/core/testing';
import { Injectable } from '@angular/core';
import { provideSecureForms } from './provide-secure-forms';
import { SecureFormBuilder } from './secure-form-builder';
import { ObfuscationStrategy } from './obfuscation/obfuscation-strategy';
import { SecureFragment, ValueTag } from './obfuscation/secure-fragment';
import { ObfuscationKey } from './obfuscation/obfuscation-key';

describe('SecureFormBuilder + provideSecureForms', () => {
  it('resolves with default XorFragmentStrategy', () => {
    TestBed.configureTestingModule({ providers: [provideSecureForms()] });
    const fb = TestBed.inject(SecureFormBuilder);
    const c = fb.control('hi');
    expect(c.reveal()).toBe('hi');
  });

  it('supports a custom strategy class', () => {
    @Injectable()
    class UpperStrategy implements ObfuscationStrategy {
      obfuscate(v: unknown): SecureFragment {
        const bytes = new TextEncoder().encode(String(v).toUpperCase());
        return new SecureFragment(
          [bytes],
          ObfuscationKey.generate(1),
          ValueTag.String,
          'x',
        );
      }
      reveal(f: SecureFragment) {
        return new TextDecoder().decode(f.chunks[0]);
      }
      rotateKey(f: SecureFragment) {
        return f;
      }
      destroy(f: SecureFragment) {
        f.wipe();
      }
    }
    TestBed.configureTestingModule({
      providers: [provideSecureForms({ strategy: UpperStrategy })],
    });
    const fb = TestBed.inject(SecureFormBuilder);
    const c = fb.control('hello');
    expect(c.reveal()).toBe('HELLO');
  });
});
