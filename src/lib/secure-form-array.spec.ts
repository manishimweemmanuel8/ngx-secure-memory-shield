import { XorFragmentStrategy } from './obfuscation/xor-fragment.strategy';
import { SecureFormBuilder } from './secure-form-builder';

describe('SecureFormArray', () => {
  it('reveals an array of plaintext values', () => {
    const fb = new SecureFormBuilder(new XorFragmentStrategy());
    const arr = fb.array(['a', 'b', 'c']);
    expect(arr.reveal()).toEqual(['a', 'b', 'c']);
    expect((arr.value as string[]).every((v) => v.startsWith('__sms_'))).toBe(true);
  });

  it('supports push / removeAt', () => {
    const fb = new SecureFormBuilder(new XorFragmentStrategy());
    const arr = fb.array(['a']);
    arr.push(fb.control('b'));
    expect(arr.reveal()).toEqual(['a', 'b']);
    arr.removeAt(0);
    expect(arr.reveal()).toEqual(['b']);
  });
});
