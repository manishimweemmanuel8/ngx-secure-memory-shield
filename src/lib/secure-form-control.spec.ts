import { Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { take, toArray } from 'rxjs/operators';
import { XorFragmentStrategy } from './obfuscation/xor-fragment.strategy';
import { SecureFormControl } from './secure-form-control';

function makeControl(initial: unknown, validators?: any) {
  return new SecureFormControl(initial, new XorFragmentStrategy(), validators);
}

describe('SecureFormControl', () => {
  it('stores opaque token in `value`, real value via reveal()', () => {
    const c = makeControl('SECRET');
    expect(c.value).toMatch(/^__sms_/);
    expect(c.value).not.toContain('SECRET');
    expect(c.reveal()).toBe('SECRET');
  });

  it('setValue swaps the fragment', () => {
    const c = makeControl('one');
    const tokenA = c.value;
    c.setValue('two');
    expect(c.value).toMatch(/^__sms_/);
    expect(c.value).not.toBe(tokenA);
    expect(c.reveal()).toBe('two');
  });

  it('valueChanges emits opaque tokens, never plaintext', async () => {
    const c = makeControl('init');
    const promise = firstValueFrom(c.valueChanges.pipe(take(2), toArray()));
    c.setValue('PLAINTEXT_LEAK_CHECK');
    c.setValue('another');
    const emitted = await promise;
    for (const v of emitted) {
      expect(typeof v).toBe('string');
      expect(v).toMatch(/^__sms_/);
      expect(v).not.toContain('PLAINTEXT_LEAK_CHECK');
    }
  });

  it('sync validators see revealed value', () => {
    const c = makeControl('', Validators.required);
    expect(c.valid).toBe(false);
    c.setValue('something');
    expect(c.valid).toBe(true);
  });

  it('email validator works on revealed plaintext', () => {
    const c = makeControl('not-an-email', Validators.email);
    expect(c.valid).toBe(false);
    c.setValue('foo@bar.com');
    expect(c.valid).toBe(true);
  });

  it('destroy wipes the fragment', () => {
    const c = makeControl('hello');
    c.destroy();
    expect(c.reveal()).toBeNull();
  });

  it('reset replaces fragment with new initial', () => {
    const c = makeControl('x');
    c.reset('y');
    expect(c.reveal()).toBe('y');
    expect(c.value).toMatch(/^__sms_/);
  });
});
