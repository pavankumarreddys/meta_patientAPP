import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation, useRoute } from '@react-navigation/native';
import { TestTube, CreditCard, Home, CheckCircle, X, Calendar, Clock } from 'lucide-react-native';
import LabTestsFooter from './LabTestsFooter';
import { AuthPost } from '../../Auth/Auth';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../Store';
import { getDeliveryAddresses } from '../DeliveryAddress';
import { 
  calculateBookingTotal, 
  formatCurrency, 
  type TestItem as GSTTestItem 
} from '../../../utils/gstCalculations';

const THEME = {
  primary: '#9C27B0',
  primaryDark: '#7B1FA2',
  accent: '#673AB7',
  muted: '#6B7280',
  error: '#ef4444',
  success: '#10B981',
  border: '#E5E7EB',
  background: '#F9FAFB',
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function LabTestsCheckout() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch();
  const patientId = useSelector((s: RootState) => s.patientId);
  const [currentUserAddress, setCurrentUserAddress] = useState<any>(null);

  const cartPayload = route.params?.cartData;

  const items = cartPayload?.items || [];
  const cart = cartPayload?.cart || null;

  // computed totals (fall back to calculating from items using GST utility)
  const totals = useMemo(() => {
    if (cart?.totals) return cart.totals;

    // Convert items to GST utility format
    const gstItems: GSTTestItem[] = items.map((item: any) => ({
      id: item.item_id || 0,
      price: item.test_price || 0,
      status: 'active',
      test_name: item.test_details?.test_name || '',
      test_category: item.test_details?.department || '',
      gst_percentage: item.gst_percentage || 0,
      test_pricing_id: item.labTestPricing_id || 0,
      test_completed_at: null,
      sample_collected_at: null,
    }));

    const calculatedTotals = calculateBookingTotal(gstItems);
    
    return { 
      subtotal: calculatedTotals.baseTotal, 
      total_gst: calculatedTotals.gstTotal, 
      total_amount: calculatedTotals.grandTotal, 
      items_count: items.length 
    };
  }, [cart, items]);

  const [bookingType, setBookingType] = useState<'LAB_VISIT' | 'HOME_COLLECTION'>('LAB_VISIT');
  const [paymentMethod, setPaymentMethod] = useState<'PAY_LATER' | 'PAY_NOW'>('PAY_LATER');
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  
  // Date and time state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Generate available time slots for next 7 days
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 8; hour <= 18; hour++) {
      const time12 = hour > 12 ? `${hour - 12}:00 PM` : hour === 12 ? '12:00 PM' : `${hour}:00 AM`;
      const time24 = `${hour.toString().padStart(2, '0')}:00`;
      slots.push({ label: time12, value: time24 });
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  // Generate next 7 days for appointment
  const generateAvailableDates = () => {
    const dates = [];
    for (let i = 1; i <= 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const availableDates = generateAvailableDates();

  const handleCheckout = async () => {
    if (!patientId) {
      Alert.alert('Error', 'Patient ID not available');
      return;
    }

    if (!cart) {
      Alert.alert('Error', 'Cart data is missing');
      return;
    }

    if (!selectedTimeSlot) {
      Alert.alert('Error', 'Please select an appointment time slot');
      return;
    }

    // If payment method is PAY_NOW, show payment modal first
    if (paymentMethod === 'PAY_NOW') {
      setShowPaymentModal(true);
      return;
    }

    // For PAY_LATER, proceed directly with booking
    await processBooking();
  };

  // Handle calendar date selection
  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setSelectedDate(selectedDate);
    }
  };

  const openCalendar = () => {
    setShowDatePicker(true);
  };

  const closeDatePicker = () => {
    setShowDatePicker(false);
  };

  const processBooking = async () => {
    try {
      setLoading(true);

      // Format appointment date to ISO string
      const appointmentDate = new Date(selectedDate);
      appointmentDate.setHours(parseInt(selectedTimeSlot.split(':')[0]), parseInt(selectedTimeSlot.split(':')[1]), 0, 0);

      // Get provider info from cart/items
      const providerType = cart.provider_type;
      const providerId = cart.provider_id;

      // Determine test category from items (defaulting to PATHOLOGY if not specified)
      const testCategory = items.length > 0 && items[0].test_details?.department === 'Radiology' ? 'RADIOLOGY' : 'PATHOLOGY';
// console.log("itemsbok",currentUserAddress)
// console.log("bookingType",bookingType)
      const payload = {
        patient_id: parseInt(patientId || '0'),
        provider_type: providerType,
        provider_id: providerId,
        booking_type: bookingType, // 'LAB_VISIT' | 'HOME_COLLECTION'
        booking_address: bookingType === 'HOME_COLLECTION' ? (currentUserAddress?.address || 'Home Address') : null,
        latitude: bookingType === 'HOME_COLLECTION' ? (parseFloat(currentUserAddress?.latitude) || 0.0) : null,
        longitude: bookingType === 'HOME_COLLECTION' ? (parseFloat(currentUserAddress?.longitude) || 0.0) : null,
        appointment_date: appointmentDate.toISOString(),
        appointment_slot: selectedTimeSlot,
        test_items: items.map((item: any) => ({
          test_pricing_id: item.labTestPricing_id,
          test_name: item.test_details?.test_name ,
          test_category: item.test_details?.department === 'Radiology' ? 'RADIOLOGY' : 'PATHOLOGY',
          price: parseFloat(item.test_price) || 0,
          gst_percentage: parseFloat(item.gst_percentage) || 0,
        })),
        total_amount: parseFloat(totals.total_amount) || 0
      };

      console.log('Lab booking payload:', payload);

      const response = await AuthPost('labtestbooking/createLabTestsBooking', payload);
      console.log('createLabTestsBooking response', response);

      if (response && (response.error === false || response.message)) {
        // Clear the cart count from Redux store after successful booking
        dispatch({ type: 'CLEAR_LAB_TESTS_CART_COUNT' });
        
        // Navigate to confirmed screen with returned booking details
        navigation.navigate('LabTestsBookingConfirmed', { bookingDetails: response } as any);
      } else {
        throw new Error(response?.message || 'Failed to create booking');
      }
    } catch (err: any) {
      console.error('Checkout error', err);
      Alert.alert('Checkout Failed', err?.message || String(err));
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentModalOpen = () => {
    setShowPaymentModal(true);
    setPaymentSuccess(false);

    // Simulate payment processing after 2 seconds
    setTimeout(() => {
      setPaymentSuccess(true);
      
      // After showing success, process the booking
      setTimeout(() => {
        setShowPaymentModal(false);
        processBooking();
      }, 1000);
    }, 2000);
  };

  const renderPaymentModal = () => (
    <Modal
      visible={showPaymentModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowPaymentModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setShowPaymentModal(false)}
          >
            <X size={24} color={THEME.muted} />
          </TouchableOpacity>

          {!paymentSuccess ? (
            <View style={styles.qrContainer}>
              <Text style={styles.modalTitle}>Scan QR Code to Pay</Text>
              <Text style={styles.modalSubtitle}>{formatCurrency(totals.total_amount || 0)}</Text>
              
              {/* Dummy QR Code */}
              <View style={styles.qrCode}>
                <Text style={styles.qrText}>QR</Text>
                <Text style={styles.qrSubText}>Dummy QR Code</Text>
              </View>
              
              <Text style={styles.scanText}>Scan with any UPI app</Text>
              <ActivityIndicator size="large" color={THEME.primary} style={{ marginTop: 20 }} />
              <Text style={styles.processingText}>Processing payment...</Text>
            </View>
          ) : (
            <View style={styles.successContainer}>
              <CheckCircle size={64} color={THEME.success} />
              <Text style={styles.successTitle}>Payment Successful!</Text>
              <Text style={styles.successSubtitle}>Processing your booking...</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );

  const getuserAddress = async () => {
    const response = await getDeliveryAddresses(patientId as string);
    console.log(response, "useraddressresp");
    if (response?.length > 0) {
      setCurrentUserAddress(response[0] as any);
    }
  };
  
  useEffect(() => {
    if (patientId) {
      getuserAddress();
    }
  }, [patientId]);


  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>

        {/* Order Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <TestTube size={18} color={THEME.primary} />
            <Text style={styles.summaryHeaderText}>Order Summary</Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Tests</Text>
            <Text style={styles.summaryValue}>{totals.items_count} tests</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal (without GST)</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totals.subtotal || 0)}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total GST</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totals.total_gst || 0)}</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(totals.total_amount || 0)}</Text>
          </View>
        </View>

        {/* Booking Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Booking Type</Text>
          <View style={styles.optionContainer}>
            <TouchableOpacity
              style={[
                styles.optionButton, 
                bookingType === 'LAB_VISIT' && styles.optionSelected
              ]}
              onPress={() => setBookingType('LAB_VISIT')}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionIcon,
                  bookingType === 'LAB_VISIT' && styles.optionIconSelected
                ]}>
                  <TestTube size={16} color={bookingType === 'LAB_VISIT' ? THEME.primary : THEME.muted} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[
                    styles.optionTitle,
                    bookingType === 'LAB_VISIT' && styles.optionTitleSelected
                  ]}>Lab Visit</Text>
                  <Text style={styles.optionSubtitle}>Visit lab for sample collection</Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton, 
                bookingType === 'HOME_COLLECTION' && styles.optionSelected
              ]}
              onPress={() => setBookingType('HOME_COLLECTION')}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionIcon,
                  bookingType === 'HOME_COLLECTION' && styles.optionIconSelected
                ]}>
                  <Home size={16} color={bookingType === 'HOME_COLLECTION' ? THEME.primary : THEME.muted} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[
                    styles.optionTitle,
                    bookingType === 'HOME_COLLECTION' && styles.optionTitleSelected
                  ]}>Home Collection</Text>
                  <Text style={styles.optionSubtitle}>Sample collection at your home</Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Appointment Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Appointment Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateScrollContainer}>
            {availableDates.map((date, index) => {
              const isSelected = date.toDateString() === selectedDate.toDateString();
              const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
              const dateNum = date.getDate();
              const monthName = date.toLocaleDateString('en-US', { month: 'short' });
              
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.dateButton, isSelected && styles.dateButtonSelected]}
                  onPress={() => setSelectedDate(date)}
                >
                  <View style={[styles.dateContent, isSelected && styles.dateContentSelected]}>
                    <Text style={[styles.dateDay, isSelected && styles.dateDaySelected]}>{dayName}</Text>
                    <Text style={[styles.dateNumber, isSelected && styles.dateNumberSelected]}>{dateNum}</Text>
                    <Text style={[styles.dateMonth, isSelected && styles.dateMonthSelected]}>{monthName}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            
            {/* Calendar Picker Button */}
            <TouchableOpacity
              style={styles.calendarButton}
              onPress={openCalendar}
            >
              <View style={styles.calendarContent}>
                <Calendar size={20} color={THEME.primary} />
                <Text style={styles.calendarText}>Select</Text>
                <Text style={styles.calendarText}>Date</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Time Slot Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Time Slot</Text>
          <View style={styles.timeSlotContainer}>
            {timeSlots.map((slot, index) => {
              const isSelected = selectedTimeSlot === slot.value;
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.timeSlotButton, isSelected && styles.timeSlotSelected]}
                  onPress={() => setSelectedTimeSlot(slot.value)}
                >
                  <Clock size={14} color={isSelected ? THEME.primary : THEME.muted} />
                  <Text style={[styles.timeSlotText, isSelected && styles.timeSlotTextSelected]}>
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Payment Method Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Payment Method</Text>
          <View style={styles.optionContainer}>
            <TouchableOpacity
              style={[
                styles.optionButton, 
                paymentMethod === 'PAY_LATER' && styles.optionSelected
              ]}
              onPress={() => setPaymentMethod('PAY_LATER')}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionIcon,
                  paymentMethod === 'PAY_LATER' && styles.optionIconSelected
                ]}>
                  <CreditCard size={16} color={paymentMethod === 'PAY_LATER' ? THEME.primary : THEME.muted} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[
                    styles.optionTitle,
                    paymentMethod === 'PAY_LATER' && styles.optionTitleSelected
                  ]}>Pay Later</Text>
                  <Text style={styles.optionSubtitle}>Pay after service completion</Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton, 
                paymentMethod === 'PAY_NOW' && styles.optionSelected
              ]}
              onPress={() => setPaymentMethod('PAY_NOW')}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionIcon,
                  paymentMethod === 'PAY_NOW' && styles.optionIconSelected
                ]}>
                  <CreditCard size={16} color={paymentMethod === 'PAY_NOW' ? THEME.primary : THEME.muted} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[
                    styles.optionTitle,
                    paymentMethod === 'PAY_NOW' && styles.optionTitleSelected
                  ]}>Pay Now</Text>
                  <Text style={styles.optionSubtitle}>Pay instantly with UPI/Card</Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Add some bottom padding for the fixed checkout button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed Checkout Button at Bottom */}
      <View style={styles.checkoutFooter}>
        <View style={styles.checkoutSummary}>
          <Text style={styles.checkoutTotal}>{formatCurrency(totals.total_amount || 0)}</Text>
          <Text style={styles.checkoutSubtext}>{totals.items_count} tests • {paymentMethod === 'PAY_NOW' ? 'Pay Now' : 'Pay Later'}</Text>
        </View>
        
        <TouchableOpacity
          style={[styles.checkoutButton, loading && styles.disabled]}
          onPress={paymentMethod === 'PAY_NOW' ? handlePaymentModalOpen : handleCheckout}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.checkoutText}>
              {paymentMethod === 'PAY_NOW' ? 'Pay & Book Now' : 'Book Now'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Payment Modal */}
      {renderPaymentModal()}

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DateTimePicker
          testID="dateTimePicker"
          value={selectedDate}
          mode="date"
          is24Hour={true}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onDateChange}
          minimumDate={new Date()} // Prevent selecting past dates
        />
      )}

      {/* iOS Modal for Date Picker */}
      {Platform.OS === 'ios' && showDatePicker && (
        <Modal
          visible={showDatePicker}
          transparent={true}
          animationType="slide"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={closeDatePicker}>
                  <Text style={styles.datePickerCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.datePickerTitle}>Select Date</Text>
                <TouchableOpacity onPress={closeDatePicker}>
                  <Text style={styles.datePickerDone}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                testID="dateTimePicker"
                value={selectedDate}
                mode="date"
                is24Hour={true}
                display="spinner"
                onChange={onDateChange}
                minimumDate={new Date()}
                style={styles.datePicker}
              />
            </View>
          </View>
        </Modal>
      )}

      <LabTestsFooter activeTab="cart" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: THEME.background 
  },
  scrollView: {
    flex: 1,
  },
  content: { 
    padding: 16,
    paddingBottom: 20,
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#1F2937',
    flex: 1,
  },
  summaryCard: { 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 24,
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
  summaryHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  summaryRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: { 
    color: THEME.muted,
    fontSize: 14,
  },
  summaryValue: { 
    fontSize: 14,
    fontWeight: '600', 
    color: '#1F2937' 
  },
  summaryDivider: {
    height: 1,
    backgroundColor: THEME.border,
    marginVertical: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.primary,
  },
  section: { 
    marginBottom: 24 
  },
  sectionTitle: { 
    fontSize: 16, 
    fontWeight: '600',
    color: '#1F2937', 
    marginBottom: 12 
  },
  optionContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: THEME.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  optionSelected: { 
    backgroundColor: '#F3E5F5', 
    borderColor: THEME.primary,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  optionIconSelected: {
    backgroundColor: '#F3E5F5',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  optionTitleSelected: {
    color: THEME.primary,
  },
  optionSubtitle: {
    fontSize: 13,
    color: THEME.muted,
  },
  checkoutFooter: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  checkoutSummary: {
    flex: 1,
    marginRight: 16,
  },
  checkoutTotal: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.primary,
  },
  checkoutSubtext: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 2,
  },
  checkoutButton: { 
    backgroundColor: THEME.primary, 
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    minWidth: 140,
    alignItems: 'center',
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  checkoutText: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 16 
  },
  disabled: { 
    opacity: 0.6 
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: SCREEN_WIDTH * 0.9,
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 20,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
    zIndex: 1,
  },
  qrContainer: {
    alignItems: 'center',
    paddingTop: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 24,
    fontWeight: '700',
    color: THEME.primary,
    textAlign: 'center',
    marginBottom: 24,
  },
  qrCode: {
    width: 180,
    height: 180,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: THEME.border,
  },
  qrText: {
    fontSize: 32,
    fontWeight: '700',
    color: THEME.muted,
    marginBottom: 4,
  },
  qrSubText: {
    fontSize: 12,
    color: THEME.muted,
    textAlign: 'center',
  },
  scanText: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
    marginBottom: 8,
  },
  processingText: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
    marginTop: 8,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.success,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
  },

  // Date and Time Selection Styles
  dateScrollContainer: {
    paddingHorizontal: 4,
    gap: 12,
  },
  dateButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: THEME.border,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dateButtonSelected: {
    backgroundColor: '#F3E5F5',
    borderColor: THEME.primary,
  },
  dateContent: {
    alignItems: 'center',
    padding: 12,
    minWidth: 60,
  },
  dateContentSelected: {
    backgroundColor: 'transparent',
  },
  dateDay: {
    fontSize: 12,
    color: THEME.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  dateDaySelected: {
    color: THEME.primary,
    fontWeight: '600',
  },
  dateNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  dateNumberSelected: {
    color: THEME.primary,
  },
  dateMonth: {
    fontSize: 10,
    color: THEME.muted,
    textTransform: 'uppercase',
  },
  dateMonthSelected: {
    color: THEME.primary,
  },
  timeSlotContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeSlotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 6,
    minWidth: 80,
    justifyContent: 'center',
  },
  timeSlotSelected: {
    backgroundColor: '#F3E5F5',
    borderColor: THEME.primary,
  },
  timeSlotText: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: '500',
  },
  timeSlotTextSelected: {
    color: THEME.primary,
    fontWeight: '600',
  },
  calendarButton: {
    marginRight: 8,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: '#FFFFFF',
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  calendarText: {
    fontSize: 10,
    color: THEME.primary,
    fontWeight: '500',
    lineHeight: 12,
  },
  datePickerContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: THEME.primary,
  },
  datePickerCancel: {
    fontSize: 16,
    color: THEME.muted,
    fontWeight: '500',
  },
  datePickerDone: {
    fontSize: 16,
    color: THEME.primary,
    fontWeight: '600',
  },
  datePicker: {
    height: 200,
    width: '100%',
  },
});
