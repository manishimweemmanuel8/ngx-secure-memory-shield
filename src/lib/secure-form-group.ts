import {
  AbstractControl,
  AbstractControlOptions,
  AsyncValidatorFn,
  FormGroup,
  ValidatorFn,
} from '@angular/forms';
import { ObfuscationStrategy } from './obfuscation/obfuscation-strategy';
import { SecureFormControl } from './secure-form-control';
import { SecureFormArray } from './secure-form-array';

export class SecureFormGroup extends FormGroup {
  constructor(
    controls: { [key: string]: AbstractControl },
    validatorOrOpts?:
      | ValidatorFn
      | ValidatorFn[]
      | AbstractControlOptions
      | null,
    asyncValidator?: AsyncValidatorFn | AsyncValidatorFn[] | null,
  ) {
    super(controls, validatorOrOpts, asyncValidator);
  }

  /** Walk children and call `reveal()` on each, returning the plaintext payload. */
  reveal(): Record<string, unknown> {
    return revealControls(this.controls) as Record<string, unknown>;
  }

  /** Wipe all child fragments + keys eagerly. */
  destroy(): void {
    destroyControls(this.controls);
  }
}

/** @internal */
export function revealControls(
  controls: { [k: string]: AbstractControl } | AbstractControl[],
): unknown {
  if (Array.isArray(controls)) {
    return controls.map(revealOne);
  }
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(controls)) {
    out[key] = revealOne(controls[key]);
  }
  return out;
}

function revealOne(c: AbstractControl): unknown {
  if (c instanceof SecureFormControl) return c.reveal();
  if (c instanceof SecureFormGroup) return c.reveal();
  if (c instanceof SecureFormArray) return c.reveal();
  return c.value;
}

/** @internal */
export function destroyControls(
  controls: { [k: string]: AbstractControl } | AbstractControl[],
): void {
  const list = Array.isArray(controls) ? controls : Object.values(controls);
  for (const c of list) {
    if (c instanceof SecureFormControl) c.destroy();
    else if (c instanceof SecureFormGroup) c.destroy();
    else if (c instanceof SecureFormArray) c.destroy();
  }
}

// Strategy parameter is accepted on the builder side; group itself does not
// need it because reveal/destroy is delegated to its child controls.
export type _SecureFormGroupStrategyMarker = ObfuscationStrategy;
