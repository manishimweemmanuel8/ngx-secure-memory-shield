import { inspect } from 'util';
import { XorFragmentStrategy } from './obfuscation/xor-fragment.strategy';
import { SecureFormBuilder } from './secure-form-builder';

const MARKER = 'SECRET_123_MARKER_PLAINTEXT';

describe('memory snapshot', () => {
  it('plaintext marker is not present in JSON.stringify(form)', () => {
    const fb = new SecureFormBuilder(new XorFragmentStrategy());
    const g = fb.group({ a: MARKER, b: 'other' });
    const dumped = JSON.stringify(g.value);
    expect(dumped).not.toContain(MARKER);
  });

  it('plaintext marker is not present in deep util.inspect of form value', () => {
    const fb = new SecureFormBuilder(new XorFragmentStrategy());
    const g = fb.group({ a: MARKER });
    const dumped = inspect(g.value, { depth: Infinity });
    expect(dumped).not.toContain(MARKER);
  });
});
