import IBAN from 'iban';

// Known BIC/SWIFT codes database (subset for common banks)
const bicDatabase: Record<string, { name: string; branch?: string; city?: string }> = {
  'NWBKGB2L': { name: 'NatWest', city: 'London' },
  'BARCGB22': { name: 'Barclays', city: 'London' },
  'HBUKGB4B': { name: 'HSBC', city: 'London' },
  'LOYDGB2L': { name: 'Lloyds Banking Group', city: 'London' },
  'DEUTDEFF': { name: 'Deutsche Bank', city: 'Frankfurt' },
  'COBADEFF': { name: 'Commerzbank', city: 'Frankfurt' },
  'BNPAFRPP': { name: 'BNP Paribas', city: 'Paris' },
  'SOGEFRPP': { name: 'Societe Generale', city: 'Paris' },
  'CHASUS33': { name: 'JPMorgan Chase', city: 'New York' },
  'CITIUS33': { name: 'Citibank', city: 'New York' },
  'BOFAUS3N': { name: 'Bank of America', city: 'New York' },
  'WFBIUS6S': { name: 'Wells Fargo', city: 'San Francisco' },
  'INGBNL2A': { name: 'ING Bank', city: 'Amsterdam' },
  'ABNANL2A': { name: 'ABN AMRO', city: 'Amsterdam' },
  'RABONL2U': { name: 'Rabobank', city: 'Utrecht' },
  'UBSWCHZH': { name: 'UBS', city: 'Zurich' },
  'CRESCHZZ': { name: 'Credit Suisse', city: 'Zurich' },
  'DAABORIS': { name: 'Danske Bank', city: 'Dublin' },
  'AABOREIS': { name: 'Allied Irish Banks', city: 'Dublin' },
  'BOFIIE2D': { name: 'Bank of Ireland', city: 'Dublin' },
  'SCBLSGSG': { name: 'Standard Chartered', city: 'Singapore' },
  'DBSSSGSG': { name: 'DBS Bank', city: 'Singapore' },
  'OCBCSGSG': { name: 'OCBC Bank', city: 'Singapore' },
};

// SEPA-compliant countries
const sepaCountries = new Set([
  'AT', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR',
  'GB', 'GI', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LI', 'LT', 'LU', 'LV',
  'MC', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'SM', 'VA',
]);

// Country to currency mapping
const countryCurrency: Record<string, string> = {
  'GB': 'GBP', 'US': 'USD', 'DE': 'EUR', 'FR': 'EUR', 'IT': 'EUR',
  'ES': 'EUR', 'NL': 'EUR', 'BE': 'EUR', 'AT': 'EUR', 'PT': 'EUR',
  'IE': 'EUR', 'FI': 'EUR', 'GR': 'EUR', 'LU': 'EUR', 'CY': 'EUR',
  'MT': 'EUR', 'SK': 'EUR', 'SI': 'EUR', 'EE': 'EUR', 'LV': 'EUR',
  'LT': 'EUR', 'HR': 'EUR', 'CH': 'CHF', 'SE': 'SEK', 'DK': 'DKK',
  'NO': 'NOK', 'PL': 'PLN', 'CZ': 'CZK', 'HU': 'HUF', 'RO': 'RON',
  'BG': 'BGN', 'IS': 'ISK', 'JP': 'JPY', 'AU': 'AUD', 'CA': 'CAD',
  'SG': 'SGD', 'AE': 'AED', 'SA': 'SAR', 'BR': 'BRL',
};

export function validateIban(ibanStr: string) {
  const cleaned = ibanStr.replace(/\s+/g, '').toUpperCase();

  const valid = IBAN.isValid(cleaned);
  if (!valid) {
    const reasons: string[] = [];
    if (cleaned.length < 5) reasons.push('IBAN too short');
    if (!/^[A-Z]{2}/.test(cleaned)) reasons.push('Invalid country code');
    if (!/^[A-Z]{2}\d{2}/.test(cleaned)) reasons.push('Invalid check digits');
    if (!/^[A-Z0-9]+$/.test(cleaned)) reasons.push('Contains invalid characters');

    return {
      iban: cleaned,
      valid: false,
      formatted: null,
      country: null,
      countryCode: null,
      checkDigits: null,
      bban: null,
      bank: null,
      sepaCompliant: false,
      currency: null,
      reason: reasons.length > 0 ? reasons.join('; ') : 'Invalid MOD-97 checksum',
      freshness: new Date().toISOString(),
    };
  }

  const countryCode = cleaned.substring(0, 2);
  const checkDigits = cleaned.substring(2, 4);
  const bban = cleaned.substring(4);

  // Try to extract BIC from IBAN structure (varies by country)
  let bankBic: string | null = null;
  // For GB: positions 4-7 are bank code
  if (countryCode === 'GB' && bban.length >= 4) {
    const bankCode = bban.substring(0, 4);
    // Look up in BIC database by matching partial
    for (const [bic, info] of Object.entries(bicDatabase)) {
      if (bic.startsWith(bankCode.substring(0, 4))) {
        bankBic = bic;
        break;
      }
    }
  }

  const bank = bankBic ? {
    bic: bankBic,
    name: bicDatabase[bankBic]?.name ?? null,
    branch: bicDatabase[bankBic]?.branch ?? null,
    city: bicDatabase[bankBic]?.city ?? null,
  } : null;

  return {
    iban: cleaned,
    valid: true,
    formatted: IBAN.printFormat(cleaned),
    country: getCountryName(countryCode),
    countryCode,
    checkDigits,
    bban,
    bank,
    sepaCompliant: sepaCountries.has(countryCode),
    currency: countryCurrency[countryCode] ?? null,
    reason: null,
    freshness: new Date().toISOString(),
  };
}

export function lookupBic(bicCode: string) {
  const cleaned = bicCode.replace(/\s+/g, '').toUpperCase();

  if (!/^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(cleaned)) {
    return {
      bic: cleaned,
      valid: false,
      bank: null,
      country: null,
      countryCode: null,
      reason: 'Invalid BIC/SWIFT format',
      freshness: new Date().toISOString(),
    };
  }

  const countryCode = cleaned.substring(4, 6);
  const baseBic = cleaned.substring(0, 8);
  const info = bicDatabase[baseBic] ?? bicDatabase[cleaned];

  return {
    bic: cleaned,
    valid: true,
    bank: info ? {
      name: info.name,
      branch: info.branch ?? null,
      city: info.city ?? null,
    } : null,
    country: getCountryName(countryCode),
    countryCode,
    reason: null,
    freshness: new Date().toISOString(),
  };
}

function getCountryName(code: string): string {
  const countries: Record<string, string> = {
    'GB': 'United Kingdom', 'US': 'United States', 'DE': 'Germany',
    'FR': 'France', 'IT': 'Italy', 'ES': 'Spain', 'NL': 'Netherlands',
    'BE': 'Belgium', 'AT': 'Austria', 'PT': 'Portugal', 'IE': 'Ireland',
    'FI': 'Finland', 'GR': 'Greece', 'LU': 'Luxembourg', 'CY': 'Cyprus',
    'MT': 'Malta', 'SK': 'Slovakia', 'SI': 'Slovenia', 'EE': 'Estonia',
    'LV': 'Latvia', 'LT': 'Lithuania', 'HR': 'Croatia', 'CH': 'Switzerland',
    'SE': 'Sweden', 'DK': 'Denmark', 'NO': 'Norway', 'PL': 'Poland',
    'CZ': 'Czech Republic', 'HU': 'Hungary', 'RO': 'Romania', 'BG': 'Bulgaria',
    'IS': 'Iceland', 'JP': 'Japan', 'AU': 'Australia', 'CA': 'Canada',
    'SG': 'Singapore', 'AE': 'UAE', 'SA': 'Saudi Arabia', 'BR': 'Brazil',
  };
  return countries[code] ?? code;
}
