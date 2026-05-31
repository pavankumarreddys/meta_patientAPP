# GST Calculation Utilities

This utility module provides common functions for calculating GST (Goods and Services Tax) amounts across the Meta Health Patient App.

## Features

- **Exclusive GST Calculation**: Calculate GST amounts from base price (price without GST)
- **Inclusive GST Calculation**: Calculate base amounts from total price (price including GST)
- **Booking Total Calculation**: Aggregate totals across multiple test items
- **Currency Formatting**: Consistent currency display formatting
- **GST Breakdown Display**: Pre-formatted strings for UI display
- **GST Validation**: Validate GST percentages against common rates
- **GST Slab Information**: Get information about different GST rates

## Usage

### Basic GST Calculation

```typescript
import { calculateGSTAmounts } from '../utils';

const basePrice = 100;
const gstPercentage = 18;

const amounts = calculateGSTAmounts(basePrice, gstPercentage);
// Result: { baseAmount: 100, gstAmount: 18, totalAmount: 118 }
```

### Booking Total Calculation

```typescript
import { calculateBookingTotal } from '../utils';

const testItems = [
  { price: 100, gst_percentage: 18, ...otherProps },
  { price: 200, gst_percentage: 5, ...otherProps }
];

const bookingTotal = calculateBookingTotal(testItems);
// Result: { baseTotal: 300, gstTotal: 28, grandTotal: 328 }
```

### Currency Formatting

```typescript
import { formatCurrency } from '../utils';

const amount = 123.456;
console.log(formatCurrency(amount)); // "₹123.46"
console.log(formatCurrency(amount, 0)); // "₹123"
```

### GST Breakdown for Display

```typescript
import { getGSTBreakdown } from '../utils';

const breakdown = getGSTBreakdown(100, 18);
// Result: {
//   baseText: "Base: ₹100.00",
//   gstText: "GST (18%): ₹18.00", 
//   totalText: "Total: ₹118.00",
//   amounts: { baseAmount: 100, gstAmount: 18, totalAmount: 118 }
// }
```

### GST Validation

```typescript
import { isValidGSTPercentage, getGSTSlabInfo } from '../utils';

console.log(isValidGSTPercentage(18)); // true
console.log(isValidGSTPercentage(50)); // false (not a standard rate)

const slabInfo = getGSTSlabInfo(18);
// Result: { name: "Standard Rate", description: "Most goods and services" }
```

## Types

### GSTAmounts
```typescript
interface GSTAmounts {
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
}
```

### BookingTotal
```typescript
interface BookingTotal {
  baseTotal: number;
  gstTotal: number;
  grandTotal: number;
}
```

### TestItem
```typescript
interface TestItem {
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
```

## Common GST Rates in India

- **0%**: Nil Rate - Essential items like medicines, educational services
- **5%**: Low Rate - Essential goods like food items, textiles
- **12%**: Standard Rate - Common goods and services
- **18%**: Standard Rate - Most goods and services (default rate)
- **28%**: Luxury Rate - Luxury items, automobiles, sin goods

## Implementation Notes

1. **Exclusive GST**: The main `calculateGSTAmounts` function assumes the input price is the base amount without GST
2. **Inclusive GST**: Use `calculateGSTFromInclusive` when the input price already includes GST
3. **Precision**: All calculations are rounded to 2 decimal places for currency accuracy
4. **Validation**: Always validate GST percentages before calculations for data integrity

## Examples in Components

### LabTestsHistory Component
```typescript
// Import utilities
import { calculateGSTAmounts, calculateBookingTotal } from '../../../utils';

// Calculate individual test GST
const gstAmounts = calculateGSTAmounts(test.price, test.gst_percentage);

// Calculate booking total
const bookingTotal = calculateBookingTotal(item.test_items);

// Display in UI
<Text>Base: ₹{gstAmounts.baseAmount.toFixed(2)}</Text>
<Text>GST ({test.gst_percentage}%): ₹{gstAmounts.gstAmount.toFixed(2)}</Text>
<Text>Total: ₹{gstAmounts.totalAmount.toFixed(2)}</Text>
```
