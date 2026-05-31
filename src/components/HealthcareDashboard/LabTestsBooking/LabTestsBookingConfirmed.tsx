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
import { CheckCircle, TestTube, Calendar, Clock, MapPin, Home, FileText } from 'lucide-react-native';
import LabTestsFooter from './LabTestsFooter';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { formatCurrency } from '../../../utils/gstCalculations';
import { formatDate, formatTime, formatDateTime, formatAppointmentSlot } from '../../../utils/dateUtils';

const THEME = {
  primary: '#9C27B0',
  primaryDark: '#7B1FA2',
  accent: '#673AB7',
  success: '#10B981',
  muted: '#6B7280',
  error: '#ef4444',
};

interface BookingDetails {
  data: {
    booking: {
      id: number;
      booking_code: string;
      patient_id: number;
      provider_type: string;
      provider_id: number;
      test_category: string;
      booking_type: string;
      booking_address: string | null;
      latitude: string | null;
      longitude: string | null;
      appointment_date: string;
      appointment_slot: string;
      status: string;
      total_amount: string;
      rejection_reason: string | null;
      is_deleted: number;
      status_changed_by: string | null;
      status_changed_at: string | null;
      created_at: string;
      updated_at: string;
      patient_name: string;
      patient_phone: string;
      patient_email: string;
    };
    items: Array<{
      id: number;
      lab_test_booking_id: number;
      test_pricing_id: number;
      test_name: string;
      test_category: string;
      price: string;
      status: string;
      sample_collected_at: string | null;
      test_completed_at: string | null;
      created_at: string;
      LOINC_Name: string;
      LOINC_Code: string;
      Department: string;
      pricing_test_price: number;
      pricing_gst: number;
      status_display: string;
    }>;
    payment: {
      success: boolean;
      transaction_id: number;
      transaction_code: string;
      message: string;
    };
  };
}

export default function LabTestsBookingConfirmed() {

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

  const handleGoHome = () => {
    navigation.navigate('Dashboard');
  };

  const handleViewHistory = () => {
    navigation.navigate('LabTestsHistory');
  };

  const handleContinueBooking = () => {
    navigation.navigate('LabTestsBooking');
  };

  if (!bookingDetails) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading booking details...</Text>
        </View>
        <LabTestsFooter />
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
            Your lab tests booking has been successfully placed
          </Text>
          <View style={styles.bookingCodeContainer}>
            <Text style={styles.bookingCodeLabel}>Booking Code</Text>
            <Text style={styles.bookingCode}>{bookingDetails.data.booking.booking_code}</Text>
          </View>
        </View>

        {/* Booking Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <TestTube size={20} color={THEME.primary} />
            <Text style={styles.summaryTitle}>Booking Summary</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Provider</Text>
            <Text style={styles.summaryValue}>
              {bookingDetails.data.booking.provider_type} (ID: {bookingDetails.data.booking.provider_id})
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Tests</Text>
            <Text style={styles.summaryValue}>{bookingDetails.data.items.length} tests</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Amount</Text>
            <Text style={[styles.summaryValue, styles.totalAmount]}>
              {formatCurrency(parseFloat(bookingDetails.data.booking.total_amount))}
            </Text>
          </View>



          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Patient Name</Text>
            <Text style={styles.summaryValue}>{bookingDetails.data.booking.patient_name}</Text>
          </View>


          {bookingDetails.data.booking.appointment_date && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Appointment Date</Text>
              <Text style={styles.summaryValue}>
                {formatDate(bookingDetails.data.booking.appointment_date)} at {formatAppointmentSlot(bookingDetails.data.booking.appointment_slot)}
              </Text>
            </View>
          )}
        </View>

        {/* Lab Tests List */}
        <View style={styles.testsCard}>
          <Text style={styles.testsTitle}>Booked Tests</Text>
          {bookingDetails.data.items.map((test, index) => (
            <View key={index} style={styles.testItem}>
              <View style={styles.testIcon}>
                <TestTube size={16} color={THEME.primary} />
              </View>
              <View style={styles.testInfo}>
                <Text style={styles.testName}>{test.test_name}</Text>
                <Text style={styles.testQuantity}>Status: {test.status_display}</Text>
                <Text style={styles.testCode}>Code: {test.LOINC_Code}</Text>
                <Text style={styles.testCode}>Department: {test.Department}</Text>
              </View>
              <View style={styles.testPricing}>
                <Text style={styles.testPrice}>{formatCurrency(parseFloat(test.price))}</Text>
                <Text style={styles.testCode}>GST: {test.pricing_gst}%</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Payment Information */}
        {bookingDetails.data.payment && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <CheckCircle size={20} color={THEME.success} />
              <Text style={styles.summaryTitle}>Payment Information</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Transaction ID</Text>
              <Text style={styles.summaryValue}>{bookingDetails.data.payment.transaction_id}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Transaction Code</Text>
              <Text style={styles.summaryValue}>{bookingDetails.data.payment.transaction_code}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Payment Status</Text>
              <Text style={[styles.summaryValue, { color: bookingDetails.data.payment.success ? THEME.success : THEME.error }]}>
                {bookingDetails.data.payment.success ? 'SUCCESS' : 'FAILED'}
              </Text>
            </View>
          </View>
        )}

        {/* Collection Address or Lab Visit */}
        <View style={styles.addressCard}>
          <View style={styles.addressHeader}>
            <MapPin size={20} color={THEME.primary} />
            <Text style={styles.addressTitle}>
              {bookingDetails.data.booking.booking_type === 'LAB_VISIT' 
                ? 'Visit Type' 
                : 'Collection Address'}
            </Text>
          </View>
          <Text style={styles.addressText}>
            {bookingDetails.data.booking.booking_type === 'LAB_VISIT'
              ? 'Lab Visit - You will need to visit the lab for sample collection'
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
              {bookingDetails.data.booking.booking_type === 'LAB_VISIT' 
                ? 'Visit the lab at your scheduled appointment time'
                : 'The lab will contact you to confirm collection details'}
            </Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>
              {bookingDetails.data.booking.booking_type === 'LAB_VISIT'
                ? 'Bring a valid ID and your booking code for verification'
                : 'Sample collection will be done at your specified address'}
            </Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>
              Your samples will be processed and analyzed by our lab technicians
            </Text>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>4</Text>
            </View>
            <Text style={styles.stepText}>
              Test reports will be available once all tests are completed and verified
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleContinueBooking}
          >
            <TestTube size={16} color={THEME.primary} />
            <Text style={styles.secondaryButtonText}>Book More Tests</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleViewHistory}
          >
            <FileText size={16} color={THEME.primary} />
            <Text style={styles.secondaryButtonText}>View History</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleGoHome}
        >
          <Home size={16} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Go to Dashboard</Text>
        </TouchableOpacity>

      </ScrollView>

      <LabTestsFooter />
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
    backgroundColor: '#F3E5F5',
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
  testsCard: {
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
  testsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  testItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  testIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  testCode: {
    fontSize: 12,
    color: THEME.muted,
  },
  testPricing: {
    alignItems: 'flex-end',
  },
  testQuantity: {
    fontSize: 12,
    color: THEME.muted,
    marginBottom: 2,
  },
  testPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.primary,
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
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  contactText: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  contactNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: THEME.primary,
  },
});
