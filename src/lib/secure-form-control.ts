import {
  AbstractControlOptions,
  AsyncValidatorFn,
  FormControl,
  ValidatorFn,
} from '@angular/forms';
import { ObfuscationStrategy } from './obfuscation/obfuscation-strategy';
import {
  deleteFragment,
  getFragment,
  setFragment,
} from './internal/fragment-registry';
import { makeOpaqueToken } from './internal/opaque-token';
import {
  wrapAsyncValidators,
  wrapValidators,
} from './internal/wrap-validators';

export type SecureFormControlOptions =
  | (AbstractControlOptions & { nonNullable?: boolean })
  | ValidatorFn
  | ValidatorFn[]
  | null;

/**
 * A `FormControl` whose value is stored as an obfuscated fragment in an
 * isolated `WeakMap` registry. The visible `value` is always an opaque token —
 * the real plaintext is only produced by `reveal()` and lives no longer than
 * the synchronous scope of that call.
 */
export class SecureFormControl extends FormControl<any> {
  /** @internal */
  readonly _strategy: ObfuscationStrategy;

  constructor(
    initial: unknown,
    strategy: ObfuscationStrategy,
    validatorOrOpts?: SecureFormControlOptions,
    asyncValidator?: AsyncValidatorFn | AsyncValidatorFn[] | null,
  ) {
    const { sync, async } = splitOpts(validatorOrOpts, asyncValidator);
    super(makeOpaqueToken('init'), {
      validators: wrapValidators(sync, strategy) ?? undefined,
      asyncValidators: wrapAsyncValidators(async, strategy) ?? undefined,
      updateOn: extractUpdateOn(validatorOrOpts),
    });
    this._strategy = strategy;
    // store the real initial value as a fragment (no event emission)
    this.setValue(unwrapState(initial), { emitEvent: false, onlySelf: true });
  }

  override setValue(
    value: unknown,
    options?: { onlySelf?: boolean; emitEvent?: boolean; emitModelToViewChange?: boolean; emitViewToModelChange?: boolean },
  ): void {
    const fragment = this._strategy.obfuscate(value);
    setFragment(this, fragment);
    super.setValue(makeOpaqueToken(fragment.id), options);
  }

  override patchValue(
    value: unknown,
    options?: { onlySelf?: boolean; emitEvent?: boolean },
  ): void {
    this.setValue(value, options);
  }

  override reset(
    value: unknown = null,
    options?: { onlySelf?: boolean; emitEvent?: boolean },
  ): void {
    this.setValue(unwrapState(value), options);
    this.markAsPristine(options);
    this.markAsUntouched(options);
  }

  /** Return the plaintext value. Caller is responsible for not retaining it. */
  reveal(): unknown {
    const fragment = getFragment(this);
    if (!fragment) return null;
    return this._strategy.reveal(fragment);
  }

  /** Wipe the fragment + key for this control. */
  destroy(): void {
    deleteFragment(this);
  }
}

function unwrapState(value: unknown): unknown {
  if (
    value &&
    typeof value === 'object' &&
    'value' in (value as Record<string, unknown>) &&
    'disabled' in (value as Record<string, unknown>)
  ) {
    return (value as { value: unknown }).value;
  }
  return value;
}

function splitOpts(
  validatorOrOpts: SecureFormControlOptions | undefined,
  asyncValidator: AsyncValidatorFn | AsyncValidatorFn[] | null | undefined,
): {
  sync: ValidatorFn | ValidatorFn[] | null;
  async: AsyncValidatorFn | AsyncValidatorFn[] | null;
} {
  if (!validatorOrOpts) return { sync: null, async: asyncValidator ?? null };
  if (typeof validatorOrOpts === 'function' || Array.isArray(validatorOrOpts)) {
    return { sync: validatorOrOpts, async: asyncValidator ?? null };
  }
  return {
    sync: validatorOrOpts.validators ?? null,
    async: validatorOrOpts.asyncValidators ?? asyncValidator ?? null,
  };
}

function extractUpdateOn(
  validatorOrOpts: SecureFormControlOptions | undefined,
): 'change' | 'blur' | 'submit' | undefined {
  if (
    validatorOrOpts &&
    typeof validatorOrOpts === 'object' &&
    !Array.isArray(validatorOrOpts) &&
    'updateOn' in validatorOrOpts
  ) {
    return validatorOrOpts.updateOn;
  }
  return undefined;
}
