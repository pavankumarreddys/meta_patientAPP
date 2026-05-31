import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CheckCircle, Droplet, Calendar, Clock, MapPin, Home, FileText } from 'lucide-react-native';
import BloodBankFooter from './BloodBankFooter';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { formatDate } from '../../../utils';

const THEME = {
  primary: '#DC2626',
  primaryDark: '#B91C1C',
  accent: '#EF4444',
  success: '#10B981',
  muted: '#6B7280',
  error: '#ef4444',
};

interface BookingDetails {
  success: boolean;
  message: string;
  data: {
    booking: {
      id: number;
      booking_code: string;
      patient_id: number;
      provider_type: string;
      provider_id: number;
      provider_name: string;
      booking_type: string;
      booking_address: string | null;
      latitude: number | null;
      longitude: number | null;
      booking_date: string;
      booking_time: string;
      total_amount: number;
      created_at: string;
    };
    items: Array<{
      id: number;
      blood_bank_booking_id: number;
      blood_inventory_id: number;
      unit_type: string;
      quantity: number;
      unit_price: string;
      total_price: number;
      bloodType: string;
      componentType: string;
      bloodBankName: string;
    }>;
    summary: {
      totalItems: number;
      totalUnits: number;
      totalAmount: number;
    };
  };
}

export default function BloodBankBookingConfirmed() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [loading, setLoading] = useState(false);
  const [bookingDetails, setBookingDetails] = useState<BookingDetails | null>(null);
  const patientId = useSelector((s: RootState) => s.patientId);

  useEffect(() => {
    if (route.params?.bookingDetails) {
      setBookingDetails(route.params.bookingDetails);
    }
  }, [route.params]);



  const formatTime = (timeString: string) => {
    // timeString is in format "HH:MM" (24-hour)
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const handleGoHome = () => {
    navigation.navigate('Dashboard');
  };

  const handleViewHistory = () => {
    navigation.navigate('BloodBankHistory');
  };

  const handleContinueBooking = () => {
    navigation.navigate('BloodBooking');
  };

  if (!bookingDetails) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading booking details...</Text>
        </View>
        <BloodBankFooter />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Success Header */}
        <View style={styles.successHeader}>
          <View style={styles.successIconContainer}>
            <CheckCircle size={64} color={THEME.success} />
          </View>
          <Text style={styles.successTitle}>Booking Requested!</Text>
          <Text style={styles.successSubtitle}>
            Your blood bank booking has been requested
          </Text>
          <View style={styles.bookingCodeContainer}>
            <Text style={styles.bookingCodeLabel}>Booking Code</Text>
            <Text style={styles.bookingCode}>{bookingDetails.data.booking.booking_code}</Text>
          </View>
        </View>

        {/* Booking Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Droplet size={20} color={THEME.primary} fill={THEME.primary} />
            <Text style={styles.summaryTitle}>Booking Summary</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Provider</Text>
            <Text style={styles.summaryValue}>
              {bookingDetails.data.booking.provider_name} ({bookingDetails.data.booking.provider_type})
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Products</Text>
            <Text style={styles.summaryValue}>{bookingDetails.data.summary.totalItems} items</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Units</Text>
            <Text style={styles.summaryValue}>{bookingDetails.data.summary.totalUnits} units</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Amount</Text>
            <Text style={[styles.summaryValue, styles.totalAmount]}>
              ₹{bookingDetails.data.booking.total_amount.toFixed(0)}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery Type</Text>
            <Text style={styles.summaryValue}>{bookingDetails.data.booking.booking_type}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}> Date</Text>
            <Text style={styles.summaryValue}>
              {formatDate(bookingDetails.data.booking.booking_date)} at {formatTime(bookingDetails.data.booking.booking_time)}
            </Text>
          </View>
        </View>

        {/* Blood Products List */}
        <View style={styles.productsCard}>
          <Text style={styles.productsTitle}>Booked Products</Text>
          {bookingDetails.data.items.map((product, index) => (
            <View key={index} style={styles.productItem}>
              <View style={styles.productIcon}>
                <Droplet size={16} color={THEME.primary} fill={THEME.primary} />
              </View>
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{product.unit_type}</Text>
                <Text style={styles.bloodGroup}>Blood Type: {product.bloodType}</Text>
                <Text style={styles.bloodType}>Component: {product.componentType}</Text>
                <Text style={styles.bloodType}>Blood Bank: {product.bloodBankName}</Text>
              </View>
              <View style={styles.productPricing}>
                <Text style={styles.productQuantity}>Qty: {product.quantity}</Text>
                <Text style={styles.productPrice}>₹{parseFloat(product.unit_price).toFixed(0)}</Text>
                <Text style={styles.productCode}>Total: ₹{product.total_price}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Delivery Address or Pickup */}
        <View style={styles.addressCard}>
          <View style={styles.addressHeader}>
            <MapPin size={20} color={THEME.primary} />
            <Text style={styles.addressTitle}>
              {bookingDetails.data.booking.booking_type === 'PICK_UP' 
                ? 'Delivery Type' 
                : 'Delivery Address'}
            </Text>
          </View>
          <Text style={styles.addressText}>
            {bookingDetails.data.booking.booking_type === 'PICK_UP'
              ? 'Pickup - You will need to collect from the blood bank'
              : bookingDetails.data.booking.booking_address || 'Address not specified'}
          </Text>
        </View>

        {/* Next Steps */}
        <View style={styles.nextStepsCard}>
          <Text style={styles.nextStepsTitle}>What's Next?</Text>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>
              {bookingDetails.data.booking.booking_type === 'PICK_UP' 
                ? 'Visit the blood bank at your scheduled appointment time'
                : 'The blood bank will contact you to confirm delivery details'}
            </Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>
              {bookingDetails.data.booking.booking_type === 'PICK_UP'
                ? 'Bring a valid ID and your booking code for verification'
                : 'Blood products will be delivered to your specified address'}
            </Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>
              Blood products will be prepared and quality checked before handover
            </Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>4</Text>
            </View>
            <Text style={styles.stepText}>
              You will receive updates about your booking status via SMS and notifications
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleContinueBooking}
          >
            <Droplet size={16} color={THEME.primary} />
            <Text style={styles.secondaryButtonText}>Book More</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleViewHistory}
          >
            <FileText size={16} color={THEME.primary} />
            <Text style={styles.secondaryButtonText}>View History</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <BloodBankFooter />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: THEME.muted,
  },
  content: {
    padding: 20,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: 32,
    paddingVertical: 20,
  },
  successIconContainer: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: THEME.muted,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  bookingCodeContainer: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  bookingCodeLabel: {
    fontSize: 14,
    color: THEME.muted,
    marginBottom: 4,
  },
  bookingCode: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.primary,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  summaryLabel: {
    fontSize: 14,
    color: THEME.muted,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.primary,
  },
  productsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  productsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  productIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  bloodGroup: {
    fontSize: 12,
    fontWeight: '500',
    color: THEME.primary,
    marginBottom: 2,
  },
  bloodType: {
    fontSize: 12,
    color: THEME.muted,
  },
  productCode: {
    fontSize: 12,
    color: THEME.muted,
  },
  productPricing: {
    alignItems: 'flex-end',
  },
  productQuantity: {
    fontSize: 12,
    color: THEME.muted,
    marginBottom: 2,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.primary,
    marginBottom: 2,
  },
  productStatus: {
    fontSize: 11,
    color: THEME.success,
    marginTop: 2,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  addressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  addressText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
  },
  nextStepsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  nextStepsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  stepNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  secondaryButton: {
    flex: 0.48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.primary,
    paddingVertical: 12,
    borderRadius: 8,
  },
  secondaryButtonText: {
    color: THEME.primary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.primary,
    paddingVertical: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
