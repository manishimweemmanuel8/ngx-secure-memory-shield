import { FormControl, Validators } from '@angular/forms';
import { XorFragmentStrategy } from './obfuscation/xor-fragment.strategy';
import { SecureFormControl } from './secure-form-control';

function secure(v: unknown, validators?: any) {
  return new SecureFormControl(v, new XorFragmentStrategy(), validators);
}

describe('validator parity vs stock FormControl', () => {
  it.each([
    ['required empty', '', Validators.required],
    ['required filled', 'x', Validators.required],
    ['email good', 'a@b.com', Validators.email],
    ['email bad', 'nope', Validators.email],
    ['minLength too short', 'ab', Validators.minLength(5)],
    ['minLength long enough', 'abcdef', Validators.minLength(5)],
  ])('matches stock for %s', (_label, value, validator) => {
    const stock = new FormControl(value, validator as any);
    const sec = secure(value, validator);
    expect(sec.valid).toBe(stock.valid);
    expect(sec.errors).toEqual(stock.errors);
  });
});
