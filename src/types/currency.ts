/**
 * Supported currency types
 */
export enum Currency {
  USD = 'USD',
  EUR = 'EUR',
  GBP = 'GBP',
  RUB = 'RUB',
}

/**
 * Type guard to check if a string is a valid currency
 */
export function isValidCurrency(currency: string): currency is Currency {
  return Object.values(Currency).includes(currency as Currency);
}