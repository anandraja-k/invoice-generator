import {
  gstinStateCode,
  gstinStateName,
  isValidEmail,
  isValidGstin,
  isValidIfsc,
  isValidPan,
  isValidPhone,
  isValidPincode,
  normaliseGstin,
  sanitiseFilename,
} from '@/utils/validators';

describe('isValidGstin', () => {
  it('accepts the two GSTINs from the sample invoice', () => {
    expect(isValidGstin('33CWLPG9836K1ZZ')).toBe(true);
    expect(isValidGstin('33AHYPT2162M1ZL')).toBe(true);
  });

  it('accepts a GSTIN written with spaces, as it appears on paper', () => {
    expect(isValidGstin('33AHY PT2162M1ZL')).toBe(true);
  });

  it('rejects a wrong check digit', () => {
    expect(isValidGstin('33CWLPG9836K1ZA')).toBe(false);
  });

  it('rejects a malformed or unknown-state GSTIN', () => {
    expect(isValidGstin('33CWLPG9836K1Z')).toBe(false);
    expect(isValidGstin('99CWLPG9836K1ZZ')).toBe(false);
    expect(isValidGstin('')).toBe(false);
    expect(isValidGstin(undefined)).toBe(false);
  });
});

describe('gstin state helpers', () => {
  it('extracts the state code and name', () => {
    expect(gstinStateCode('33CWLPG9836K1ZZ')).toBe('33');
    expect(gstinStateName('33CWLPG9836K1ZZ')).toBe('Tamil Nadu');
  });

  it('returns null for an unknown state code', () => {
    expect(gstinStateCode('99CWLPG9836K1ZZ')).toBeNull();
  });
});

describe('normaliseGstin', () => {
  it('strips spaces and upper-cases', () => {
    expect(normaliseGstin(' 33ahy pt2162m1zl ')).toBe('33AHYPT2162M1ZL');
  });
});

describe('isValidPan', () => {
  it('accepts a well-formed PAN', () => {
    expect(isValidPan('CWLPG9836K')).toBe(true);
  });

  it('rejects malformed input', () => {
    expect(isValidPan('CWLPG9836')).toBe(false);
    expect(isValidPan('')).toBe(false);
  });
});

describe('isValidIfsc', () => {
  it('accepts the sample bank IFSC', () => {
    expect(isValidIfsc('CIUB0000538')).toBe(true);
  });

  it('rejects codes without the mandatory zero in position five', () => {
    expect(isValidIfsc('CIUB1000476')).toBe(false);
    expect(isValidIfsc('CIUB000047')).toBe(false);
  });
});

describe('isValidPhone', () => {
  it('accepts the sample numbers in several written forms', () => {
    expect(isValidPhone('7094371454')).toBe(true);
    expect(isValidPhone('+91 70943 71454')).toBe(true);
    expect(isValidPhone('+91-7094371454')).toBe(true);
  });

  it('rejects wrong lengths and invalid leading digits', () => {
    expect(isValidPhone('123456789')).toBe(false);
    expect(isValidPhone('5944113226')).toBe(false);
    expect(isValidPhone('')).toBe(false);
  });
});

describe('isValidEmail / isValidPincode', () => {
  it('validates email shape', () => {
    expect(isValidEmail('sales@landmark.co.in')).toBe(true);
    expect(isValidEmail('nope@')).toBe(false);
  });

  it('validates a six-digit pincode that does not start with zero', () => {
    expect(isValidPincode('613402')).toBe(true);
    expect(isValidPincode('020001')).toBe(false);
    expect(isValidPincode('62000')).toBe(false);
  });
});

describe('sanitiseFilename', () => {
  it('replaces characters that are unsafe in a filename', () => {
    expect(sanitiseFilename('TAMILARASAN CONTRACTOR')).toBe('TAMILARASAN_CONTRACTOR');
    expect(sanitiseFilename("3'x2' Sheets")).toBe('3_x2_Sheets');
  });

  it('falls back when nothing usable is left', () => {
    expect(sanitiseFilename('///', 'invoice')).toBe('invoice');
  });
});
