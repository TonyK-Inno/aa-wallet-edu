export function formatAddress(address: string, visibleChars = 4): string {
  if (address.length < visibleChars * 2 + 2) {
    return address;
  }

  return `${address.slice(0, visibleChars + 2)}…${address.slice(-visibleChars)}`;
}
