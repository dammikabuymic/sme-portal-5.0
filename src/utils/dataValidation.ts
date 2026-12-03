/**
 * Professional Data Validation & Bogus / Garbage Data Detection
 * 
 * Provides strict format validation and heuristics to detect spam, bogus test entries,
 * keyboard smashes, and throwaway values across customer registration and profile editing.
 */

export interface ValidationResult {
  isValid: boolean;
  isBogus?: boolean;
  error?: string;
  warning?: string;
  normalized?: string;
}

// Common bogus test strings and keyboard smashes
const BOGUS_NAME_KEYWORDS = new Set([
  'test', 'testing', 'fake', 'dummy', 'asdf', 'qwerty', 'zxcv', 'jkl', 'user', 'sample',
  'client', 'admin', 'unknown', 'none', 'null', 'undefined', 'anonymous', 'someone',
  'garbage', 'random', 'person', 'temp', 'temporary', 'testuser', 'demo', 'abcd', 'xyz'
]);

// Common disposable / throwaway email domains
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com', 'tempmail.com', '10minutemail.com', 'throwawaymail.com',
  'guerrillamail.com', 'yopmail.com', 'trashmail.com', 'dispostable.com',
  'sharklasers.com', 'getairmail.com', 'maildrop.cc', 'temp-mail.org',
  'burnermail.io', 'fake.com', 'test.com', 'random.com'
]);

/**
 * Validates First Name or Surname
 */
export function validateCustomerName(
  name: string,
  fieldLabel: 'First Name' | 'Surname' = 'First Name'
): ValidationResult {
  const trimmed = (name || '').trim();

  if (!trimmed) {
    return {
      isValid: false,
      error: `${fieldLabel} is required.`
    };
  }

  // Minimum 2 characters, maximum 50 characters
  if (trimmed.length < 2) {
    return {
      isValid: false,
      error: `${fieldLabel} must be at least 2 characters long.`
    };
  }

  if (trimmed.length > 50) {
    return {
      isValid: false,
      error: `${fieldLabel} cannot exceed 50 characters.`
    };
  }

  // Only letters, spaces, hyphens, and apostrophes (support international / Sinhala / Tamil unicode letters)
  const validNameRegex = /^[\p{L}\s'-]+$/u;
  if (!validNameRegex.test(trimmed)) {
    return {
      isValid: false,
      error: `${fieldLabel} can only contain letters, spaces, hyphens, and apostrophes.`
    };
  }

  const lower = trimmed.toLowerCase();

  // Bogus Check 1: Exact matches against test/dummy keywords
  if (BOGUS_NAME_KEYWORDS.has(lower)) {
    return {
      isValid: false,
      isBogus: true,
      error: `"${trimmed}" appears to be a placeholder or test entry. Please enter a genuine ${fieldLabel.toLowerCase()}.`
    };
  }

  // Bogus Check 2: Repetitive identical characters (e.g., "aaaaa", "zzzz", "bbbb")
  if (/(.)\1{2,}/i.test(trimmed)) {
    return {
      isValid: false,
      isBogus: true,
      error: `${fieldLabel} contains repetitive characters. Please enter a genuine name.`
    };
  }

  // Bogus Check 3: Common keyboard smashes (e.g., "asdfgh", "qwert", "zxcvb")
  const keyboardSmashes = ['asdf', 'sdfg', 'dfgh', 'fghj', 'ghjk', 'qwer', 'wert', 'erty', 'rtyu', 'tyui', 'yuio', 'uiop', 'zxcv', 'xcvb', 'cvbn', 'vbnm'];
  for (const smash of keyboardSmashes) {
    if (lower.includes(smash)) {
      return {
        isValid: false,
        isBogus: true,
        error: `"${trimmed}" contains keyboard pattern ("${smash}"). Please enter a genuine ${fieldLabel.toLowerCase()}.`
      };
    }
  }

  // Bogus Check 4: Latin words longer than 4 chars with zero vowels (e.g., "bcdfgh", "wrts")
  if (/^[a-zA-Z]{5,}$/.test(trimmed) && !/[aeiouyAEIOUY]/.test(trimmed)) {
    return {
      isValid: false,
      isBogus: true,
      error: `${fieldLabel} lacks natural phonetic structure. Please enter a genuine name.`
    };
  }

  // Format capitalization nicely (e.g. "anura" -> "Anura", "o'connor" -> "O'Connor")
  const formatted = trimmed
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return {
    isValid: true,
    normalized: formatted
  };
}

/**
 * Validates Email Address and flags bogus / throwaway formats
 */
export function validateCustomerEmail(email: string): ValidationResult {
  const trimmed = (email || '').trim().toLowerCase();

  if (!trimmed) {
    return {
      isValid: false,
      error: 'Email address is required.'
    };
  }

  // Standard RFC 5322 compliant regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(trimmed)) {
    return {
      isValid: false,
      error: 'Please enter a valid email address format (e.g. name@domain.com).'
    };
  }

  const [localPart, domain] = trimmed.split('@');

  if (!domain || !domain.includes('.')) {
    return {
      isValid: false,
      error: 'Email must contain a valid domain extension (e.g. .com, .lk).'
    };
  }

  // Check top-level domain length (must be at least 2 chars like .lk, .com)
  const tld = domain.split('.').pop() || '';
  if (tld.length < 2) {
    return {
      isValid: false,
      error: 'Invalid top-level domain extension.'
    };
  }

  // Bogus Check 1: Disposable / throwaway domains
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      isValid: false,
      isBogus: true,
      error: `Disposable email provider "${domain}" is not permitted for customer accounts.`
    };
  }

  // Bogus Check 2: Obvious bogus local-parts
  const bogusLocalParts = ['test', 'testing', 'fake', 'asdf', 'qwerty', 'nobody', 'admin', 'random', 'trash', 'garbage', 'dummy', 'temp'];
  if (bogusLocalParts.includes(localPart)) {
    return {
      isValid: false,
      isBogus: true,
      error: `"${localPart}@${domain}" appears to be a dummy email address. Please use your genuine email.`
    };
  }

  // Bogus Check 3: Repetitive letters in local part (e.g. "aaaaa@gmail.com")
  if (/^([a-z])\1{3,}$/.test(localPart)) {
    return {
      isValid: false,
      isBogus: true,
      error: 'Email username contains repetitive test characters.'
    };
  }

  // Bogus Check 4: Extremely short single letter email on generic domain (e.g. "a@b.com")
  if (localPart.length < 2) {
    return {
      isValid: false,
      isBogus: true,
      error: 'Email address username is too short.'
    };
  }

  return {
    isValid: true,
    normalized: trimmed
  };
}

/**
 * Validates Sri Lankan and International Mobile / WhatsApp Phone numbers
 */
export function validateCustomerPhone(phone: string, fieldLabel: 'Mobile' | 'WhatsApp' = 'Mobile'): ValidationResult {
  const trimmed = (phone || '').trim();

  if (!trimmed) {
    return {
      isValid: false,
      error: `${fieldLabel} number is required.`
    };
  }

  // Strip spaces, dashes, parentheses
  const digitsOnly = trimmed.replace(/\D/g, '');

  if (digitsOnly.length < 9) {
    return {
      isValid: false,
      error: `${fieldLabel} number must contain at least 9 to 10 digits.`
    };
  }

  // Check 1: All identical repeating digits (e.g. 0777777777, 0000000000, 1111111111)
  if (/^(\d)\1+$/.test(digitsOnly)) {
    return {
      isValid: false,
      isBogus: true,
      error: `${fieldLabel} number cannot consist of identical repeating digits.`
    };
  }

  // Check 2: Sequential ascending or descending digits
  const sequentialPatterns = ['0123456789', '1234567890', '9876543210', '0987654321'];
  for (const seq of sequentialPatterns) {
    if (digitsOnly.includes(seq)) {
      return {
        isValid: false,
        isBogus: true,
        error: `${fieldLabel} number cannot be a sequential test number.`
      };
    }
  }

  // Check 3: Sri Lankan standard format
  // Local: 07XXXXXXXX (10 digits starting with 07: 070, 071, 072, 074, 075, 076, 077, 078)
  // International: +947XXXXXXXX or 947XXXXXXXX (11-12 digits)
  let normalized = trimmed;
  const isSriLankanPrefix = trimmed.startsWith('+94') || trimmed.startsWith('94') || trimmed.startsWith('07');

  if (isSriLankanPrefix) {
    let localDigits = digitsOnly;
    if (digitsOnly.startsWith('94')) {
      localDigits = '0' + digitsOnly.slice(2);
    }

    if (localDigits.length !== 10) {
      return {
        isValid: false,
        error: `Sri Lankan ${fieldLabel.toLowerCase()} numbers must be 10 digits (e.g. 0771234567).`
      };
    }

    // Valid Sri Lankan mobile operator codes: 070, 071, 072, 074, 075, 076, 077, 078
    const validPrefixes = ['070', '071', '072', '074', '075', '076', '077', '078'];
    const prefix = localDigits.substring(0, 3);
    if (!validPrefixes.includes(prefix)) {
      return {
        isValid: false,
        isBogus: true,
        error: `"${prefix}" is not a valid Sri Lankan mobile network prefix (supported: 070, 071, 072, 074, 075, 076, 077, 078).`
      };
    }

    // Format into standard display format: 077 123 4567
    normalized = `${localDigits.slice(0, 3)} ${localDigits.slice(3, 6)} ${localDigits.slice(6)}`;
  } else {
    // International numbers: must be between 9 and 15 digits
    if (digitsOnly.length > 15) {
      return {
        isValid: false,
        error: `${fieldLabel} number cannot exceed 15 digits.`
      };
    }
  }

  return {
    isValid: true,
    normalized
  };
}

/**
 * Validates Postal Code
 */
export function validatePostalCode(postalCode?: string): ValidationResult {
  const trimmed = (postalCode || '').trim();
  if (!trimmed) return { isValid: true, normalized: '' };

  // Sri Lanka 5-digit postal code format or international alphanumeric (3 to 10 chars)
  const isNumeric = /^\d{5}$/.test(trimmed);
  if (isNumeric) {
    if (trimmed === '00000' || trimmed === '12345' || trimmed === '99999') {
      return {
        isValid: false,
        isBogus: true,
        error: 'Postal code cannot be a dummy sequence.'
      };
    }
    return { isValid: true, normalized: trimmed };
  }

  if (trimmed.length < 3 || trimmed.length > 10) {
    return {
      isValid: false,
      error: 'Postal code must be between 3 and 10 characters.'
    };
  }

  return { isValid: true, normalized: trimmed.toUpperCase() };
}

/**
 * Validates Address Line
 */
export function validateAddressLine(address?: string): ValidationResult {
  const trimmed = (address || '').trim();
  if (!trimmed) return { isValid: true, normalized: '' };

  if (trimmed.length < 3) {
    return {
      isValid: false,
      error: 'Address line must be at least 3 characters.'
    };
  }

  // Bogus check: repetitive chars or keyboard smash
  if (/(.)\1{4,}/i.test(trimmed) || ['asdf', 'qwerty', 'zxcv'].some(s => trimmed.toLowerCase().includes(s))) {
    return {
      isValid: false,
      isBogus: true,
      error: 'Address appears to contain test or keyboard smash characters.'
    };
  }

  return { isValid: true, normalized: trimmed };
}
