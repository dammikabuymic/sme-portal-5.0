export interface FormattedPhone {
  mobile: string;
  whatsapp?: string;
  landline?: string;
  displayMain: string;
  displaySub?: string;
  isJson: boolean;
  rawObj?: Record<string, any>;
}

export interface FormattedAddress {
  homeNo?: string;
  street?: string;
  addr1?: string;
  addr2?: string;
  city?: string;
  district?: string;
  postalCode?: string;
  fullAddress: string;
  formattedLines: string[];
  isJson: boolean;
  rawObj?: Record<string, any>;
}

function tryParseJsonObject(input?: any): Record<string, any> | null {
  if (!input) return null;
  if (typeof input === 'object' && !Array.isArray(input)) {
    return input as Record<string, any>;
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Safely parses and formats any customer phone string or object.
 * Handles JSON strings like {"mobile":"0771234567","whatsapp":"0721234567"} cleanly without showing raw braces.
 */
export function parseAndFormatPhone(phoneInput?: string | any): FormattedPhone {
  if (!phoneInput) {
    return { mobile: '', displayMain: 'Not provided', isJson: false };
  }

  const obj = tryParseJsonObject(phoneInput);

  if (obj) {
    const mobile = String(obj.mobile || obj.phone || obj.number || obj.primary || obj.mobileNumber || '').trim();
    const whatsapp = String(obj.whatsapp || obj.wa || obj.whatsappNumber || '').trim();
    const landline = String(obj.landline || obj.office || obj.secondary || '').trim();

    const primaryPhone =
      mobile ||
      whatsapp ||
      landline ||
      Object.values(obj)
        .filter((v) => typeof v === 'string' && v.trim())
        .map((v) => String(v).trim())
        .join(' / ');
    const waPhone = whatsapp || mobile || undefined;

    let displayMain = primaryPhone || 'Not provided';
    if (mobile && whatsapp && mobile !== whatsapp) {
      displayMain = `${mobile} (WhatsApp: ${whatsapp})`;
    } else if (mobile) {
      displayMain = mobile;
    }

    return {
      mobile: mobile || primaryPhone,
      whatsapp: waPhone,
      landline: landline || undefined,
      displayMain,
      displaySub: whatsapp && whatsapp !== mobile ? `WhatsApp: ${whatsapp}` : undefined,
      isJson: true,
      rawObj: obj
    };
  }

  const str = String(phoneInput).trim();
  return {
    mobile: str,
    whatsapp: str,
    displayMain: str || 'Not provided',
    isJson: false
  };
}

/**
 * Safely parses and formats any customer address string or object.
 * Handles JSON strings like {"homeNo":"128","street":"Kandy Road","addr1":"Kiribathgoda","addr2":"","city":"Kiribathgoda","postalCode":"11600"} cleanly.
 */
export function parseAndFormatAddress(addressInput?: string | any): FormattedAddress {
  if (!addressInput) {
    return { fullAddress: 'Not provided', formattedLines: [], isJson: false };
  }

  const obj = tryParseJsonObject(addressInput);

  if (obj) {
    const homeNo = String(obj.homeNo || obj.houseNo || obj.buildingNo || obj.no || '').trim();
    const street = String(obj.street || obj.xxx || obj.road || obj.streetName || obj.lane || '').trim();
    const addr1 = String(obj.addr1 || obj.line1 || obj.address1 || obj.area || obj.suburb || '').trim();
    const addr2 = String(obj.addr2 || obj.line2 || obj.address2 || '').trim();
    const city = String(obj.city || obj.town || '').trim();
    const district = String(obj.district || obj.state || obj.province || '').trim();
    const postalCode = String(obj.postalCode || obj.zip || obj.postcode || '').trim();

    // Avoid duplicating identical town/area strings like addr1="Kiribathgoda" and city="Kiribathgoda"
    const seenLower = new Set<string>();
    const addUnique = (parts: string[], val: string) => {
      const clean = val.trim();
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (seenLower.has(lower)) return;
      seenLower.add(lower);
      parts.push(clean);
    };

    const line1Arr: string[] = [];
    addUnique(line1Arr, homeNo);
    addUnique(line1Arr, street);

    const line2Arr: string[] = [];
    addUnique(line2Arr, addr1);
    addUnique(line2Arr, addr2);

    const line3Arr: string[] = [];
    addUnique(line3Arr, city);
    addUnique(line3Arr, district);
    if (postalCode) line3Arr.push(postalCode);

    const formattedLines = [
      line1Arr.join(', '),
      line2Arr.join(', '),
      line3Arr.join(', ')
    ].filter((line) => line.trim().length > 0);

    const fullAddress =
      formattedLines.length > 0
        ? formattedLines.join(', ')
        : Object.values(obj)
            .filter((v) => typeof v === 'string' && v.trim().length > 0)
            .map((v) => String(v).trim())
            .join(', ');

    return {
      homeNo: homeNo || undefined,
      street: street || undefined,
      addr1: addr1 || undefined,
      addr2: addr2 || undefined,
      city: city || undefined,
      district: district || undefined,
      postalCode: postalCode || undefined,
      fullAddress: fullAddress || 'Not provided',
      formattedLines: formattedLines.length > 0 ? formattedLines : [fullAddress || 'Not provided'],
      isJson: true,
      rawObj: obj
    };
  }

  const str = String(addressInput).trim();
  return {
    fullAddress: str || 'Not provided',
    formattedLines: str ? [str] : [],
    isJson: false
  };
}

/**
 * Extracts normalized primary mobile number (useful for input hydration and locked-phone equality checks).
 */
export function extractNormalizedPhone(phoneInput?: string | any): string {
  const parsed = parseAndFormatPhone(phoneInput);
  return (parsed.mobile || '').trim();
}

/**
 * Extracts clean granular address fields from a customer record even when DB stored JSON in `address`.
 */
export function extractCustomerStructuredAddress(customer?: {
  address?: any;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  postalCode?: string;
}) {
  const parsed = parseAndFormatAddress(customer?.address);
  const homeNo = (customer?.addrHomeNo || parsed.homeNo || '').trim();
  const street = (customer?.addrStreet || parsed.street || '').trim();
  const line1 = (customer?.addrLine1 || parsed.addr1 || parsed.city || '').trim();
  const line2 = (customer?.addrLine2 || parsed.addr2 || parsed.district || '').trim();
  const postalCode = (customer?.postalCode || parsed.postalCode || '').trim();

  const composed = [
    homeNo,
    street,
    line1,
    line2,
    postalCode ? `Postal Code: ${postalCode}` : ''
  ]
    .filter(Boolean)
    .join(', ');

  return {
    homeNo,
    street,
    line1,
    line2,
    postalCode,
    displayAddress:
      parsed.isJson
        ? parsed.fullAddress
        : composed || (parsed.fullAddress !== 'Not provided' ? parsed.fullAddress : '')
  };
}
