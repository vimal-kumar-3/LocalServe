export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function isValidPinCode(pin) {
  return /^\d{6}$/.test(String(pin || '').trim());
}

export function validatePassword(password) {
  if (!password || password.length < 6) {
    return 'Password should be at least 6 characters long.';
  }
  return '';
}

export function validateBookingStep1(data) {
  const errors = {};
  if (!data.categoryId) errors.categoryId = 'Please choose a service category.';
  if (!data.workType || !data.workType.trim()) {
    errors.workType = 'Please select or enter the type of work needed.';
  }
  return errors;
}

export function validateBookingStep2(data) {
  const errors = {};
  if (!data.address || data.address.trim().length < 6) {
    errors.address = 'Please enter your house or apartment address.';
  }
  if (!data.area) errors.area = 'Please choose your local area.';
  if (!isValidPinCode(data.pinCode)) {
    errors.pinCode = 'Enter a valid 6-digit PIN code.';
  }
  if (!isValidPhone(data.phone)) {
    errors.phone = 'Enter a valid 10-digit mobile number.';
  }
  if (!data.date) errors.date = 'Select a preferred service date.';
  if (!data.timeSlot) errors.timeSlot = 'Select a preferred time slot.';
  return errors;
}
