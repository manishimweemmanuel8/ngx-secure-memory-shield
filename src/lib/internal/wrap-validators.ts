import {
  AbstractControl,
  AsyncValidatorFn,
  ValidatorFn,
} from '@angular/forms';
import { Observable } from 'rxjs';
import { ObfuscationStrategy } from '../obfuscation/obfuscation-strategy';
import { getFragment } from './fragment-registry';

/**
 * Wrap a sync validator so it receives a transient view of the control whose
 * `value` is the revealed plaintext. The revealed value lives only for the
 * synchronous duration of the call — no closure capture beyond the proxy.
 */
export function wrapValidator(
  v: ValidatorFn,
  strategy: ObfuscationStrategy,
): ValidatorFn {
  return (control: AbstractControl) => {
    const proxy = revealedProxy(control, strategy);
    return v(proxy);
  };
}

export function wrapAsyncValidator(
  v: AsyncValidatorFn,
  strategy: ObfuscationStrategy,
): AsyncValidatorFn {
  return (control: AbstractControl) => {
    const proxy = revealedProxy(control, strategy);
    return v(proxy) as Observable<unknown> as ReturnType<AsyncValidatorFn>;
  };
}

export function wrapValidators(
  v: ValidatorFn | ValidatorFn[] | null | undefined,
  strategy: ObfuscationStrategy,
): ValidatorFn[] | null {
  if (!v) return null;
  return (Array.isArray(v) ? v : [v]).map((fn) => wrapValidator(fn, strategy));
}

export function wrapAsyncValidators(
  v: AsyncValidatorFn | AsyncValidatorFn[] | null | undefined,
  strategy: ObfuscationStrategy,
): AsyncValidatorFn[] | null {
  if (!v) return null;
  return (Array.isArray(v) ? v : [v]).map((fn) =>
    wrapAsyncValidator(fn, strategy),
  );
}

function revealedProxy(
  control: AbstractControl,
  strategy: ObfuscationStrategy,
): AbstractControl {
  const fragment = getFragment(control);
  const revealed = fragment ? strategy.reveal(fragment) : control.value;
  return new Proxy(control, {
    get(target, prop, receiver) {
      if (prop === 'value') return revealed;
      const v = Reflect.get(target, prop, receiver);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
}
