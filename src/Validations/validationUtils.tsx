// Phone number validation
export const validatePhoneNumber = (phone: string) => {
  const cleaned = phone.replace(/\D/g, '');
  
  if (!cleaned) {
    return { isValid: false, message: 'Phone number is required' };
  }
  
  if (cleaned.length !== 10) {
    return { isValid: false, message: 'Phone number must be 10 digits' };
  }
  
  // Check if phone starts with 6-9 (Indian mobile numbers)
  if (!/^[6-9]/.test(cleaned)) {
    return { isValid: false, message: 'Phone number must start with 6-9' };
  }
  
  return { isValid: true, message: '' };
};

// Name validation
export const validateName = (name: string) => {
  if (!name.trim()) {
    return { isValid: false, message: 'Name is required' };
  }
  
  if (name.trim().length < 2) {
    return { isValid: false, message: 'Name must be at least 2 characters' };
  }
  
  if (name.trim().length > 50) {
    return { isValid: false, message: 'Name must be less than 50 characters' };
  }
  
  // Allow letters, spaces, and common name characters
  if (!/^[a-zA-Z\s\-'.]+$/.test(name.trim())) {
    return { isValid: false, message: 'Name can only contain letters and spaces' };
  }
  
  return { isValid: true, message: '' };
};

// OTP validation
export const validateOTP = (otp: string) => {
  if (!otp) {
    return { isValid: false, message: 'OTP is required' };
  }
  
  if (otp.length !== 6) {
    return { isValid: false, message: 'OTP must be 6 digits' };
  }
  
  if (!/^\d+$/.test(otp)) {
    return { isValid: false, message: 'OTP must contain only numbers' };
  }
  
  return { isValid: true, message: '' };
};

// Gender validation
export const validateGender = (gender: string) => {
  if (!gender) {
    return { isValid: false, message: 'Gender is required' };
  }
  
  if (!['1', '2', '3'].includes(gender)) {
    return { isValid: false, message: 'Please select a valid gender' };
  }
  
  return { isValid: true, message: '' };
};

// Email validation
export const validateEmail = (email: string) => {
  if (!email.trim()) {
    return { isValid: false, message: 'Email is required' };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Please enter a valid email address' };
  }
  
  return { isValid: true, message: '' };
};

// Date of Birth validation
export const validateDOB = (dob: string) => {
  if (!dob.trim()) {
    return { isValid: false, message: 'Date of Birth is required' };
  }
  
  const dobRegex = /^(0?[1-9]|[12][0-9]|3[01])\/(0?[1-9]|1[012])\/\d{4}$/;
  if (!dobRegex.test(dob)) {
    return { isValid: false, message: 'Please use DD/MM/YYYY format' };
  }
  
  // Check if date is valid
  const [day, month, year] = dob.split('/').map(Number);
  const date = new Date(year, month - 1, day);
  
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return { isValid: false, message: 'Please enter a valid date' };
  }
  
  // Check if date is not in future
  const today = new Date();
  if (date > today) {
    return { isValid: false, message: 'Date of Birth cannot be in future' };
  }
  
  return { isValid: true, message: '' };
};

// Pincode validation
export const validatePincode = (pincode: string) => {
  if (!pincode.trim()) {
    return { isValid: false, message: 'Pincode is required' };
  }
  
  if (!/^\d{6}$/.test(pincode)) {
    return { isValid: false, message: 'Pincode must be 6 digits' };
  }
  
  return { isValid: true, message: '' };
};

// Address field validation
export const validateAddressField = (field: string, value: string, fieldName: string) => {
  if (!value.trim()) {
    return { isValid: false, message: `${fieldName} is required` };
  }
  
  if (value.trim().length < 2) {
    return { isValid: false, message: `${fieldName} must be at least 2 characters` };
  }
  
  // Allow letters, numbers, spaces, and common address characters
  if (!/^[a-zA-Z0-9\s\-\/.,#]+$/.test(value.trim())) {
    return { isValid: false, message: `${fieldName} can only contain letters, numbers and spaces` };
  }
  
  return { isValid: true, message: '' };
};

// Format phone number for display
export const formatPhoneDisplay = (phone: string) => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+91 ${cleaned}`;
  }
  return phone;
};

// Clean phone number (remove non-digits)
export const cleanPhoneNumber = (phone: string) => {
  return phone.replace(/\D/g, '');
};

// Get relation options based on gender
export const getRelationOptions = (gender: string, translations: any) => {
  const baseRelations = [
    translations.father, translations.mother, translations.brother, translations.sister,
    translations.son, translations.daughter, translations.husband, translations.wife,
    translations.grandfather, translations.grandmother, translations.uncle,
    translations.aunt, translations.cousin, translations.self, translations.otherRelation
  ];

  if (gender === translations.male) {
    return baseRelations.filter(relation => 
      ![translations.wife, translations.daughter, translations.sister, translations.mother, translations.grandmother, translations.aunt].includes(relation)
    );
  } else if (gender === translations.female) {
    return baseRelations.filter(relation => 
      ![translations.husband, translations.son, translations.brother, translations.father, translations.grandfather, translations.uncle].includes(relation)
    );
  }
  
  return baseRelations;
};