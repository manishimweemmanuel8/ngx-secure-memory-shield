import {
  EnvironmentProviders,
  Provider,
  Type,
  makeEnvironmentProviders,
} from '@angular/core';
import {
  OBFUSCATION_STRATEGY,
  ObfuscationStrategy,
} from './obfuscation/obfuscation-strategy';
import { XorFragmentStrategy } from './obfuscation/xor-fragment.strategy';

export interface SecureFormsConfig {
  /**
   * Custom obfuscation strategy. Either a class (resolved via DI) or an
   * already-instantiated implementation. Defaults to `XorFragmentStrategy`.
   */
  strategy?: Type<ObfuscationStrategy> | ObfuscationStrategy;
}

export function provideSecureForms(
  config: SecureFormsConfig = {},
): EnvironmentProviders {
  const providers: Provider[] = [];
  const s = config.strategy;
  if (!s) {
    providers.push({
      provide: OBFUSCATION_STRATEGY,
      useExisting: XorFragmentStrategy,
    });
  } else if (typeof s === 'function') {
    providers.push(s as Type<ObfuscationStrategy>);
    providers.push({ provide: OBFUSCATION_STRATEGY, useExisting: s });
  } else {
    providers.push({ provide: OBFUSCATION_STRATEGY, useValue: s });
  }
  return makeEnvironmentProviders(providers);
}
