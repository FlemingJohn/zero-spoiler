export function hashText(text: string): string {
  let hashValue = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hashValue = hashValue ^ text.charCodeAt(index);
    hashValue = Math.imul(hashValue, 16777619);
  }
  return (hashValue >>> 0).toString(36);
}

export function createId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const timePart = Date.now().toString(36).slice(-4);
  return prefix + '_' + randomPart + timePart;
}
