const PREFIX = '__sms_';
const SUFFIX = '__';

export function makeOpaqueToken(id: string): string {
  return `${PREFIX}${id}${SUFFIX}`;
}

export function isOpaqueToken(value: unknown): value is string {
  return (
    typeof value === 'string' && value.startsWith(PREFIX) && value.endsWith(SUFFIX)
  );
}
