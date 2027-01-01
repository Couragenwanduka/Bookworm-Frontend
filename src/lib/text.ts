/**
 * Printed books set the first word of a chapter in capitals ("IT is a truth").
 * Under a drop cap that reads as "I T is", so the rest of that word is lowered.
 */
export function softenOpening(text: string): string {
  return text.replace(/^([“"‘']?[A-Z])([A-Z’']+)(?=[\s.,;:!?]|$)/, (_, first: string, rest: string) => first + rest.toLowerCase());
}
