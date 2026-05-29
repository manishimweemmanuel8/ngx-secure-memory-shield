import { Inject, Injectable } from '@angular/core';
import {
  AbstractControl,
  AbstractControlOptions,
  AsyncValidatorFn,
  ValidatorFn,
} from '@angular/forms';
import {
  OBFUSCATION_STRATEGY,
  ObfuscationStrategy,
} from './obfuscation/obfuscation-strategy';
import {
  SecureFormControl,
  SecureFormControlOptions,
} from './secure-form-control';
import { SecureFormGroup } from './secure-form-group';
import { SecureFormArray } from './secure-form-array';

export type ControlConfig =
  | unknown
  | [unknown]
  | [unknown, ValidatorFn | ValidatorFn[] | AbstractControlOptions | null]
  | [
      unknown,
      ValidatorFn | ValidatorFn[] | AbstractControlOptions | null,
      AsyncValidatorFn | AsyncValidatorFn[] | null,
    ];

/** Drop-in replacement for Angular's `FormBuilder`. */
@Injectable({ providedIn: 'root' })
export class SecureFormBuilder {
  constructor(
    @Inject(OBFUSCATION_STRATEGY) private readonly strategy: ObfuscationStrategy,
  ) {}

  control(
    initial: unknown,
    validatorOrOpts?: SecureFormControlOptions,
    asyncValidator?: AsyncValidatorFn | AsyncValidatorFn[] | null,
  ): SecureFormControl {
    return new SecureFormControl(
      initial,
      this.strategy,
      validatorOrOpts,
      asyncValidator,
    );
  }

  group(
    controls: { [key: string]: ControlConfig | AbstractControl },
    options?: AbstractControlOptions | null,
  ): SecureFormGroup {
    const resolved: { [k: string]: AbstractControl } = {};
    for (const key of Object.keys(controls)) {
      resolved[key] = this.resolve(controls[key]);
    }
    return new SecureFormGroup(resolved, options ?? null);
  }

  array(
    controls: Array<ControlConfig | AbstractControl>,
    options?: AbstractControlOptions | null,
  ): SecureFormArray {
    return new SecureFormArray(
      controls.map((c) => this.resolve(c)),
      options ?? null,
    );
  }

  private resolve(config: ControlConfig | AbstractControl): AbstractControl {
    if (config instanceof AbstractControl) return config;
    if (Array.isArray(config)) {
      const [value, validators, asyncValidators] = config as [
        unknown,
        SecureFormControlOptions?,
        (AsyncValidatorFn | AsyncValidatorFn[] | null)?,
      ];
      return this.control(value, validators, asyncValidators);
    }
    return this.control(config);
  }
}
