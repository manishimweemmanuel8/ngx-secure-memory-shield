import {
  AbstractControl,
  AbstractControlOptions,
  AsyncValidatorFn,
  FormArray,
  ValidatorFn,
} from '@angular/forms';
import { SecureFormControl } from './secure-form-control';

export class SecureFormArray extends FormArray {
  constructor(
    controls: AbstractControl[],
    validatorOrOpts?:
      | ValidatorFn
      | ValidatorFn[]
      | AbstractControlOptions
      | null,
    asyncValidator?: AsyncValidatorFn | AsyncValidatorFn[] | null,
  ) {
    super(controls, validatorOrOpts, asyncValidator);
  }

  reveal(): unknown[] {
    return this.controls.map((c) => revealOne(c));
  }

  destroy(): void {
    for (const c of this.controls) destroyOne(c);
  }
}

function revealOne(c: AbstractControl): unknown {
  if (c instanceof SecureFormControl) return c.reveal();
  const anyC = c as { reveal?: () => unknown };
  if (typeof anyC.reveal === 'function') return anyC.reveal();
  return c.value;
}

function destroyOne(c: AbstractControl): void {
  const anyC = c as { destroy?: () => void };
  if (typeof anyC.destroy === 'function') anyC.destroy();
}
