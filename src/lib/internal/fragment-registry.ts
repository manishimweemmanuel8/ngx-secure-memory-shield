import { SecureFragment } from '../obfuscation/secure-fragment';

const REGISTRY = new WeakMap<object, SecureFragment>();

/** Internal: store the fragment owned by a control. Not exported publicly. */
export function setFragment(owner: object, fragment: SecureFragment): void {
  const prev = REGISTRY.get(owner);
  if (prev && prev !== fragment) prev.wipe();
  REGISTRY.set(owner, fragment);
}

export function getFragment(owner: object): SecureFragment | undefined {
  return REGISTRY.get(owner);
}

export function deleteFragment(owner: object): void {
  const prev = REGISTRY.get(owner);
  if (prev) prev.wipe();
  REGISTRY.delete(owner);
}
