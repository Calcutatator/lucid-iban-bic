import { describe, it, expect } from 'bun:test';
import { validateIban, lookupBic } from '../src/validate';

describe('IBAN Validation', () => {
  // Valid IBANs
  it('should validate GB IBAN (NatWest)', () => {
    const result = validateIban('GB29NWBK60161331926819');
    expect(result.valid).toBe(true);
    expect(result.countryCode).toBe('GB');
    expect(result.country).toBe('United Kingdom');
  });

  it('should validate DE IBAN', () => {
    const result = validateIban('DE89370400440532013000');
    expect(result.valid).toBe(true);
    expect(result.countryCode).toBe('DE');
    expect(result.country).toBe('Germany');
  });

  it('should validate FR IBAN', () => {
    const result = validateIban('FR7630006000011234567890189');
    expect(result.valid).toBe(true);
    expect(result.countryCode).toBe('FR');
  });

  it('should validate NL IBAN', () => {
    const result = validateIban('NL91ABNA0417164300');
    expect(result.valid).toBe(true);
    expect(result.countryCode).toBe('NL');
  });

  it('should validate ES IBAN', () => {
    const result = validateIban('ES9121000418450200051332');
    expect(result.valid).toBe(true);
    expect(result.countryCode).toBe('ES');
  });

  // Formatting
  it('should format IBAN with spaces', () => {
    const result = validateIban('GB29NWBK60161331926819');
    expect(result.formatted).not.toBeNull();
    expect(result.formatted!).toContain(' ');
  });

  it('should handle IBAN with spaces in input', () => {
    const result = validateIban('GB29 NWBK 6016 1331 9268 19');
    expect(result.valid).toBe(true);
  });

  it('should handle lowercase input', () => {
    const result = validateIban('gb29nwbk60161331926819');
    expect(result.valid).toBe(true);
  });

  // MOD-97 checksum
  it('should reject invalid MOD-97 checksum', () => {
    const result = validateIban('GB00NWBK60161331926819');
    expect(result.valid).toBe(false);
    expect(result.reason).toBeDefined();
  });

  // SEPA compliance
  it('should detect SEPA-compliant countries', () => {
    const result = validateIban('DE89370400440532013000');
    expect(result.sepaCompliant).toBe(true);
  });

  // Currency
  it('should return correct currency for GB', () => {
    const result = validateIban('GB29NWBK60161331926819');
    expect(result.currency).toBe('GBP');
  });

  it('should return EUR for eurozone countries', () => {
    const result = validateIban('DE89370400440532013000');
    expect(result.currency).toBe('EUR');
  });

  // Country extraction
  it('should extract country code correctly', () => {
    const result = validateIban('FR7630006000011234567890189');
    expect(result.countryCode).toBe('FR');
    expect(result.country).toBe('France');
  });

  // Check digits extraction
  it('should extract check digits', () => {
    const result = validateIban('GB29NWBK60161331926819');
    expect(result.checkDigits).toBe('29');
  });

  // BBAN extraction
  it('should extract BBAN', () => {
    const result = validateIban('GB29NWBK60161331926819');
    expect(result.bban).toBe('NWBK60161331926819');
  });

  // Invalid IBANs
  it('should reject empty string', () => {
    const result = validateIban('');
    expect(result.valid).toBe(false);
  });

  it('should reject too-short IBAN', () => {
    const result = validateIban('GB2');
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('too short');
  });

  it('should reject IBAN with invalid characters', () => {
    const result = validateIban('GB29NWBK6016!331926819');
    expect(result.valid).toBe(false);
  });

  // Freshness
  it('should include freshness timestamp', () => {
    const result = validateIban('GB29NWBK60161331926819');
    expect(result.freshness).toBeDefined();
    expect(new Date(result.freshness).getTime()).toBeGreaterThan(0);
  });
});

describe('BIC Lookup', () => {
  it('should validate correct BIC format (8 chars)', () => {
    const result = lookupBic('NWBKGB2L');
    expect(result.valid).toBe(true);
    expect(result.countryCode).toBe('GB');
  });

  it('should validate correct BIC format (11 chars)', () => {
    const result = lookupBic('DEUTDEFFXXX');
    expect(result.valid).toBe(true);
  });

  it('should return bank info for known BIC', () => {
    const result = lookupBic('NWBKGB2L');
    expect(result.bank).not.toBeNull();
    expect(result.bank!.name).toBe('NatWest');
  });

  it('should reject invalid BIC format', () => {
    const result = lookupBic('INVALID');
    expect(result.valid).toBe(false);
    expect(result.reason).toBeDefined();
  });

  it('should handle lowercase BIC', () => {
    const result = lookupBic('nwbkgb2l');
    expect(result.valid).toBe(true);
  });

  it('should extract country from BIC', () => {
    const result = lookupBic('DEUTDEFF');
    expect(result.countryCode).toBe('DE');
    expect(result.country).toBe('Germany');
  });

  it('should include freshness timestamp', () => {
    const result = lookupBic('CHASUS33');
    expect(result.freshness).toBeDefined();
  });
});
