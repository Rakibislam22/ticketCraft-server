import crypto from 'node:crypto';

export function generateTicketCodes(quantity: number): string[] {
  const codes: string[] = [];
  for (let i = 0; i < quantity; i += 1) {
    const token = crypto.randomBytes(4).toString('hex').toUpperCase();
    codes.push(`TC-${token}`);
  }
  return codes;
}
