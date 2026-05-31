/**
 * GST Calculation Utilities
 * Common functions for calculating GST amounts across the application
 */

export interface GSTAmounts {
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
}

export interface TestItem {
  id: number;
  price: number;
  status: string;
  test_name: string;
  test_category: string;
  gst_percentage: number;
  test_pricing_id: number;
  test_completed_at: string | null;
  sample_collected_at: string | null;
}

export interface BookingTotal {
  baseTotal: number;
  gstTotal: number;
  grandTotal: number;
}

/**
 * Calculate GST amounts from base price (exclusive GST)
 * @param price - Base price without GST
 * @param gstPercentage - GST percentage (e.g., 18 for 18%)
 * @returns Object containing base amount, GST amount, and total amount
 */
export const calculateGSTAmounts = (price: number, gstPercentage: number): GSTAmounts => {
  // Price is the base amount (excluding GST)
  const baseAmount = price;
  const gstAmount = (baseAmount * gstPercentage) / 100;
  const totalAmount = baseAmount + gstAmount;
  
  return {
    baseAmount: Math.round(baseAmount * 100) / 100,
    gstAmount: Math.round(gstAmount * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100
  };
};

/**
 * Calculate GST amounts from total price (inclusive GST)
 * Use this when the price already includes GST
 * @param totalPrice - Total price including GST
 * @param gstPercentage - GST percentage (e.g., 18 for 18%)
 * @returns Object containing base amount, GST amount, and total amount
 */
export const calculateGSTFromInclusive = (totalPrice: number, gstPercentage: number): GSTAmounts => {
  // Total price includes GST
  const totalAmount = totalPrice;
  const baseAmount = totalAmount / (1 + gstPercentage / 100);
  const gstAmount = totalAmount - baseAmount;
  
  return {
    baseAmount: Math.round(baseAmount * 100) / 100,
    gstAmount: Math.round(gstAmount * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100
  };
};

/**
 * Calculate total amounts for multiple test items
 * @param testItems - Array of test items with price and gst_percentage
 * @returns Object containing aggregated base total, GST total, and grand total
 */
export const calculateBookingTotal = (testItems: TestItem[]): BookingTotal => {
  return testItems.reduce((total, item) => {
    const amounts = calculateGSTAmounts(item.price, item.gst_percentage);
    return {
      baseTotal: total.baseTotal + amounts.baseAmount,
      gstTotal: total.gstTotal + amounts.gstAmount,
      grandTotal: total.grandTotal + amounts.totalAmount
    };
  }, { baseTotal: 0, gstTotal: 0, grandTotal: 0 });
};

/**
 * Format currency amount with proper decimal places
 * @param amount - Amount to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted currency string
 */
export const formatCurrency = (amount: number, decimals: number = 2): string => {
  return `₹${amount.toFixed(decimals)}`;
};

/**
 * Calculate GST breakdown for display purposes
 * @param price - Base price
 * @param gstPercentage - GST percentage
 * @returns Object with formatted GST breakdown strings
 */
export const getGSTBreakdown = (price: number, gstPercentage: number) => {
  const amounts = calculateGSTAmounts(price, gstPercentage);
  
  return {
    baseText: `Base: ${formatCurrency(amounts.baseAmount)}`,
    gstText: `GST (${gstPercentage}%): ${formatCurrency(amounts.gstAmount)}`,
    totalText: `Total: ${formatCurrency(amounts.totalAmount)}`,
    amounts
  };
};

/**
 * Calculate effective GST rate from base and total amounts
 * @param baseAmount - Base amount without GST
 * @param totalAmount - Total amount including GST
 * @returns GST percentage
 */
export const calculateEffectiveGSTRate = (baseAmount: number, totalAmount: number): number => {
  if (baseAmount === 0) return 0;
  const gstAmount = totalAmount - baseAmount;
  return Math.round((gstAmount / baseAmount) * 100 * 100) / 100; // Round to 2 decimal places
};

/**
 * Validate GST percentage
 * @param gstPercentage - GST percentage to validate
 * @returns boolean indicating if GST percentage is valid
 */
export const isValidGSTPercentage = (gstPercentage: number): boolean => {
  // Common GST rates in India: 0%, 5%, 12%, 18%, 28%
  const validRates = [0, 5, 12, 18, 28];
  return validRates.includes(gstPercentage) || (gstPercentage >= 0 && gstPercentage <= 100);
};

/**
 * Get GST slab information
 * @param gstPercentage - GST percentage
 * @returns Object with GST slab information
 */
export const getGSTSlabInfo = (gstPercentage: number) => {
  const slabs = {
    0: { name: 'Nil Rate', description: 'No GST applicable' },
    5: { name: 'Low Rate', description: 'Essential goods and services' },
    12: { name: 'Standard Rate', description: 'Common goods and services' },
    18: { name: 'Standard Rate', description: 'Most goods and services' },
    28: { name: 'Luxury Rate', description: 'Luxury and sin goods' }
  };
  
  return slabs[gstPercentage as keyof typeof slabs] || { 
    name: 'Custom Rate', 
    description: `${gstPercentage}% GST rate` 
  };
};
