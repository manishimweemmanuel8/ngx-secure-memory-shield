import { XorFragmentStrategy } from './obfuscation/xor-fragment.strategy';
import { SecureFormBuilder } from './secure-form-builder';
import { SecureFormGroup } from './secure-form-group';

function makeBuilder() {
  return new SecureFormBuilder(new XorFragmentStrategy());
}

describe('SecureFormGroup', () => {
  it('value yields opaque tokens, reveal() yields plaintext', () => {
    const fb = makeBuilder();
    const g = fb.group({ name: 'Alice', age: 30 });
    for (const v of Object.values(g.value)) {
      expect(typeof v === 'string' && v.startsWith('__sms_')).toBe(true);
    }
    expect(g.reveal()).toEqual({ name: 'Alice', age: 30 });
  });

  it('supports nested groups', () => {
    const fb = makeBuilder();
    const g = fb.group({
      outer: 'top',
      inner: fb.group({ a: 'aa', b: 'bb' }),
    });
    expect((g as SecureFormGroup).reveal()).toEqual({
      outer: 'top',
      inner: { a: 'aa', b: 'bb' },
    });
  });

  it('patchValue updates only the specified field', () => {
    const fb = makeBuilder();
    const g = fb.group({ a: '1', b: '2' });
    g.patchValue({ a: '99' });
    expect(g.reveal()).toEqual({ a: '99', b: '2' });
  });

  it('destroy wipes all child fragments', () => {
    const fb = makeBuilder();
    const g = fb.group({ a: 'x', b: 'y' });
    g.destroy();
    expect(g.reveal()).toEqual({ a: null, b: null });
  });
});
