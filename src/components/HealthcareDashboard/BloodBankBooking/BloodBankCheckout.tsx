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
import { Droplet, CreditCard, Home, CheckCircle, X, Calendar, Clock } from 'lucide-react-native';
import BloodBankFooter from './BloodBankFooter';
import { AuthPost } from '../../Auth/Auth';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../Store';
import { getDeliveryAddresses } from '../DeliveryAddress';

const THEME = {
  primary: '#DC2626',
  primaryDark: '#B91C1C',
  accent: '#EF4444',
  muted: '#6B7280',
  error: '#ef4444',
  success: '#10B981',
  border: '#E5E7EB',
  background: '#F9FAFB',
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function BloodBankCheckout() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch();
  const patientId = useSelector((s: RootState) => s.patientId);
  const [currentUserAddress, setCurrentUserAddress] = useState<any>(null);

  const cartPayload = route.params?.cartData;

  const items = cartPayload?.items || [];
  const cart = cartPayload?.cart || null;

  // computed totals
  const totals = useMemo(() => {
    // Always calculate total_units from items
    const total_units = items.reduce((s: number, it: any) => s + (it.quantity || 0), 0);
    
    if (cart?.totals) {
      return { ...cart.totals, total_units };
    }

    const subtotal = items.reduce((s: number, it: any) => s + (it.product_price || 0) * (it.quantity || 1), 0);
    const total_gst = items.reduce((s: number, it: any) => s + (it.gst_amount || 0), 0);
    const total_amount = subtotal + total_gst;
    return { subtotal, total_gst, total_amount, items_count: items.length, total_units };
  }, [cart, items]);

  const [deliveryType, setDeliveryType] = useState<'PICK_UP' | 'HOME_DELIVERY'>('PICK_UP');
  const [paymentMethod, setPaymentMethod] = useState<'PAY_LATER' | 'PAY_NOW'>('PAY_LATER');
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  
  // Date and time state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Generate available time slots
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

      // Format booking date (YYYY-MM-DD format)
      const bookingDate = selectedDate.toISOString().split('T')[0];
      
      // Format booking time (HH:MM format)
      const bookingTime = selectedTimeSlot;

      console.log("itemsbok", currentUserAddress);
      console.log("deliveryType", deliveryType);

      const payload = {
        patient_id: parseInt(patientId || '0'),
        booking_type: deliveryType, // 'PICK_UP' | 'HOME_DELIVERY'
        booking_address: deliveryType === 'HOME_DELIVERY' ? (currentUserAddress?.address || 'Home Address') : null,
        latitude: deliveryType === 'HOME_DELIVERY' ? (parseFloat(currentUserAddress?.latitude) || 0.0) : null,
        longitude: deliveryType === 'HOME_DELIVERY' ? (parseFloat(currentUserAddress?.longitude) || 0.0) : null,
        booking_date: bookingDate,
        booking_time: bookingTime,
        payment_mode: paymentMethod === 'PAY_NOW' ? 'ONLINE' : 'CASH'
      };

      console.log('Blood bank booking payload:', payload);

      const response = await AuthPost('bloodbankbooking/createbloodbankbookings', payload);
      console.log('createBloodBankBooking response', response);

      if (response && (response.error === false || response.message)) {
        // Clear the cart count from Redux store after successful booking
        dispatch({ type: 'CLEAR_BLOOD_BANK_CART_COUNT' });
        
        // Navigate to confirmed screen with returned booking details
        navigation.navigate('BloodBankBookingConfirmed', { bookingDetails: response } as any);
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
              <Text style={styles.modalSubtitle}>₹{totals.total_amount?.toFixed?.(0) ?? 0}</Text>
              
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
            <Droplet size={18} color={THEME.primary} />
            <Text style={styles.summaryHeaderText}>Order Summary</Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Products</Text>
            <Text style={styles.summaryValue}>{totals.items_count} items</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Units</Text>
            <Text style={styles.summaryValue}>{totals.total_units || 0} units</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal (without GST)</Text>
            <Text style={styles.summaryValue}>₹{totals.subtotal?.toFixed?.(0) ?? 0}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total GST</Text>
            <Text style={styles.summaryValue}>₹{totals.total_gst?.toFixed?.(0) ?? 0}</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalValue}>₹{totals.total_amount?.toFixed?.(0) ?? 0}</Text>
          </View>
        </View>

        {/* Delivery Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Delivery Type</Text>
          <View style={styles.optionContainer}>
            <TouchableOpacity
              style={[
                styles.optionButton, 
                deliveryType === 'PICK_UP' && styles.optionSelected
              ]}
              onPress={() => setDeliveryType('PICK_UP')}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionIcon,
                  deliveryType === 'PICK_UP' && styles.optionIconSelected
                ]}>
                  <Droplet size={16} color={deliveryType === 'PICK_UP' ? THEME.primary : THEME.muted} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[
                    styles.optionTitle,
                    deliveryType === 'PICK_UP' && styles.optionTitleSelected
                  ]}>Pickup</Text>
                  <Text style={styles.optionSubtitle}>Collect from blood bank</Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton, 
                deliveryType === 'HOME_DELIVERY' && styles.optionSelected
              ]}
              onPress={() => setDeliveryType('HOME_DELIVERY')}
            >
              <View style={styles.optionContent}>
                <View style={[
                  styles.optionIcon,
                  deliveryType === 'HOME_DELIVERY' && styles.optionIconSelected
                ]}>
                  <Home size={16} color={deliveryType === 'HOME_DELIVERY' ? THEME.primary : THEME.muted} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[
                    styles.optionTitle,
                    deliveryType === 'HOME_DELIVERY' && styles.optionTitleSelected
                  ]}>Home Delivery</Text>
                  <Text style={styles.optionSubtitle}>Delivery to your address</Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Appointment Date Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select  Date</Text>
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
          <Text style={styles.sectionTitle}>Select Time</Text>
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
          <Text style={styles.checkoutTotal}>₹{totals.total_amount?.toFixed?.(0) ?? 0}</Text>
          <Text style={styles.checkoutSubtext}>{totals.items_count} items • {paymentMethod === 'PAY_NOW' ? 'Pay Now' : 'Pay Later'}</Text>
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
          minimumDate={new Date()}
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

      <BloodBankFooter activeTab="cart" />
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
    backgroundColor: '#FEE2E2', 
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
    backgroundColor: '#FEE2E2',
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
    backgroundColor: '#FEE2E2',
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
    backgroundColor: '#FEE2E2',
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
