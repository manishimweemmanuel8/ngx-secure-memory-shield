const PREFIX = '__sms_';
const SUFFIX = '__';

export function makeOpaqueToken(id: string): string {
  return `${PREFIX}${id}${SUFFIX}`;
}

