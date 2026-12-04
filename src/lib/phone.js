

export function normalizeWhatsAppPhone(rawPhone = '') {
  const trimmed = String(rawPhone || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('00')) {
    return '+' + trimmed.slice(2).replace(/[^\d\s]/g, '');
  }
  return trimmed;
}

export function validateWhatsAppPhone(rawPhone = '') {
  const normalized = normalizeWhatsAppPhone(rawPhone);
  if (!normalized) {
    return {
      valid: false,
      error: 'Bitte WhatsApp-Telefonnummer mit Ländervorwahl eingeben (z. B. +41 79 123 45 67).',
    };
  }
  if (normalized.startsWith('0') && !normalized.startsWith('00')) {
    return {
      valid: false,
      error: 'Bitte statt der führenden «0» die Ländervorwahl eingeben (z. B. +41 79... oder +49 170...).',
    };
  }
  if (!normalized.startsWith('+')) {
    return {
      valid: false,
      error: 'Bitte die Nummer mit «+» und Ländervorwahl beginnen (z. B. +41..., +49..., +33...).',
    };
  }
  if (/^\+\d{1,3}\s*0/.test(normalized)) {
    return {
      valid: false,
      error: 'Bitte die erste «0» nach der Ländervorwahl weglassen (z. B. +41 79... statt +41 079...).',
    };
  }
  const digitsOnly = normalized.replace(/\D/g, '');
  if (digitsOnly.length < 8 || digitsOnly.length > 15) {
    return {
      valid: false,
      error: 'Die Telefonnummer scheint unvollständig oder zu lang zu sein (8–15 Ziffern inkl. Ländervorwahl).',
    };
  }
  return { valid: true, normalized, digitsOnly };
}

export function getWhatsAppPhoneHint(rawPhone = '') {
  const trimmed = String(rawPhone || '').trim();
  if (!trimmed) {
    return {
      status: 'neutral',
      text: 'Mit Ländervorwahl eingeben, z. B. +41 79 123 45 67 oder +49 170 1234567',
    };
  }
  if (trimmed.startsWith('00')) {
    return {
      status: 'info',
      text: '«00...» wird automatisch in «+...» umgewandelt (ohne erste Null der Ortsvorwahl).',
    };
  }
  const check = validateWhatsAppPhone(trimmed);
  if (!check.valid) {
    return {
      status: 'warning',
      text: check.error,
    };
  }
  return {
    status: 'valid',
    text: `Gültige internationale Nummer (wa.me/${check.digitsOnly}) ✓`,
  };
}
