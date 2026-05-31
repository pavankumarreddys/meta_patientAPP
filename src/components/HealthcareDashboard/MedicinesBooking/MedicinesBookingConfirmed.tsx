import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, StatusBar, Alert, ActivityIndicator, Modal, Dimensions } from 'react-native';
import { CheckCircle, MapPin, Package, Pill, ShoppingBag } from 'lucide-react-native';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import MedicinesFooter from './MedicinesFooter';
import LinearGradient from 'react-native-linear-gradient';
import { DeliveryAddress, DeliveryAddressManager, checkDeliveryAddressesExist } from '../DeliveryAddress';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { 
  calculateGSTAmounts, 
  formatCurrency,
  type GSTAmounts 
} from '../../../utils/gstCalculations';

type BookingItem = {
  id: number;
  booking_id: number;
  medicine_id: number;
  quantity: number;
  unit_price: string;
  total_price: string;
  created_at: string;
  medicine_name: string;
  gst_percentage?: number; // Add GST percentage if available
};

type BookingDetails = {
  message: string;
  booking: {
    id: number;
    booking_code: string;
    patient_id: number;
    provider_type: string;
    provider_id: number;
    status: string;
    prescription_url: string | null;
    total_amount: string;
    delivery_address: string;
    rejection_reason: string | null;
    status_changed_by: string | null;
    status_changed_at: string | null;
    created_at: string;
    updated_at: string;
    door_number: string;
    landmark: string;
    latitude: string;
    longitude: string;
    patient_name: string;
    items: BookingItem[];
  };
};

type GSTBreakdown = {
  baseTotal: number;
  gstTotal: number;
  grandTotal: number;
};

type Params = {
  pharmacyId?: string;
  pharmacyName?: string;
  medicineQuery?: string;
  totalAmount?: number;
  itemsCount?: number;
  bookingDetails?: BookingDetails;
  bookingType?: string;
  gstBreakdown?: GSTBreakdown;
};

export default function MedicinesBookingConfirmed() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<Record<string, Params>, string>>();
  console.log(route.params,"routreparams")
  const { pharmacyId, pharmacyName, medicineQuery, totalAmount, itemsCount, bookingDetails, bookingType, gstBreakdown } = (route.params || {}) as Params;
  const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser);
  
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress | null>(null);
  const [showAddressManager, setShowAddressManager] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addressCheckComplete, setAddressCheckComplete] = useState(false);
  const patientId = useSelector((s: RootState) => s.patientId);

  // Get screen dimensions for responsive design
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
  const isSmallScreen = screenWidth < 375;
  const isLargeScreen = screenWidth > 414;

  useEffect(() => {
    checkAndSetupDeliveryAddress();
  }, []);

  const checkAndSetupDeliveryAddress = async () => {
    try {
      setLoading(true);
      
      if (!patientId) {
        console.error('Patient ID not found');
        setLoading(false);
        return;
      }

      // Check if delivery addresses exist
      const hasAddresses = await checkDeliveryAddressesExist(patientId);
      console.log("hasAddresses",hasAddresses)
      if (!hasAddresses) {
        // No addresses found, show address manager
        setShowAddressManager(true);
        setAddressCheckComplete(false);
      } else {
        // Addresses exist, we can proceed
        setAddressCheckComplete(true);
      }
    } catch (error) {
      // console.error('Error checking delivery addresses:', error);
      // If API fails, show address manager to be safe
      setShowAddressManager(true);
      setAddressCheckComplete(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAddressSelect = (address: DeliveryAddress) => {
    setDeliveryAddress(address);
    setShowAddressManager(false);
    setAddressCheckComplete(true);
  };

  const handleAddressManagerClose = () => {
    if (!deliveryAddress) {
      Alert.alert(
        'Address Required',
        'Please add a delivery address to complete your order.',
        [
          { text: 'Add Address', onPress: () => setShowAddressManager(true) },
          { 
            text: 'Cancel Order', 
            style: 'destructive',
            onPress: () => navigation.goBack()
          }
        ]
      );
      return;
    }
    setShowAddressManager(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#19b699" />
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#19b699" />
          <Text style={styles.loadingText}>Setting up your order...</Text>
        </View>
      ) : (
        <>
          <ScrollView 
            style={styles.content} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent, 
              { paddingBottom: isSmallScreen ? 120 : 110 }
            ]}
          >
            <LinearGradient
              colors={['#19b699', '#128b76', '#0d6e5a']}
              style={[styles.successHeader, { paddingVertical: isSmallScreen ? 24 : 32 }]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.successContent}>
                <CheckCircle size={isSmallScreen ? 64 : 80} color="#fff" />
                <Text style={[styles.successTitle, { fontSize: isSmallScreen ? 18 : 22 }]}>
                  {addressCheckComplete ? 'Order Requested' : 'Almost Ready!'}
                </Text>
                <Text style={[styles.successSubtitle, { fontSize: isSmallScreen ? 14 : 16 }]}>
                  {addressCheckComplete 
                    ? 'Your medicine order request has been submitted and is awaiting confirmation'
                    : 'Please add a delivery address to complete your order'
                  }
                </Text>
              </View>
            </LinearGradient>

            {addressCheckComplete && (
              <View style={[styles.detailsCard, { margin: isSmallScreen ? 12 : 16 }]}>
                <View style={styles.orderHeader}>
                  <ShoppingBag size={20} color="#19b699" />
                  <Text style={[styles.detailsTitle, { fontSize: isSmallScreen ? 16 : 18 }]}>Order Summary</Text>
                </View>

                {bookingDetails?.booking.booking_code && (
                  <View style={styles.bookingCodeSection}>
                    <Text style={styles.bookingCodeLabel}>Order ID</Text>
                    <Text style={styles.bookingCodeValue}>{bookingDetails.booking.booking_code}</Text>
                  </View>
                )}

                {/* Enhanced Medicines Display */}
                {bookingDetails?.booking.items && bookingDetails.booking.items.length > 0 ? (
                  <View style={styles.medicinesSection}>
                    <View style={styles.medicinesSectionHeader}>
                      <Pill size={16} color="#19b699" />
                      <Text style={styles.medicinesSectionTitle}>
                        Medicines Ordered ({bookingDetails.booking.items.length})
                      </Text>
                    </View>
                    
                    <View style={styles.medicinesList}>
                      {bookingDetails.booking.items.map((item, index) => {
                        return (
                          <View key={item.id} style={[
                            styles.medicineCard,
                            index === bookingDetails.booking.items.length - 1 && styles.lastMedicineCard
                          ]}>
                            <View style={styles.medicineHeader}>
                              <View style={styles.medicineIconContainer}>
                                <Pill size={14} color="#19b699" />
                              </View>
                              <View style={styles.medicineMainInfo}>
                                <Text style={[styles.medicineName, { fontSize: isSmallScreen ? 14 : 15 }]} numberOfLines={2}>
                                  {item.medicine_name}
                                </Text>
                                <View style={styles.medicineMetaInfo}>
                                  <Text style={styles.medicineQuantityText}>Qty: {item.quantity}</Text>
                                </View>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>

                    {/* Order Total with GST Breakdown */}
                    <View style={styles.orderTotalSection}>
                      {gstBreakdown ? (
                        <>
                          <View style={styles.orderTotalRow}>
                            <Text style={styles.orderSubtotalLabel}>Subtotal (without GST)</Text>
                            <Text style={styles.orderSubtotalValue}>
                              {formatCurrency(gstBreakdown.baseTotal)}
                            </Text>
                          </View>
                          <View style={styles.orderTotalRow}>
                            <Text style={styles.orderGstLabel}>Total GST</Text>
                            <Text style={styles.orderGstValue}>
                              {formatCurrency(gstBreakdown.gstTotal)}
                            </Text>
                          </View>
                          <View style={[styles.orderTotalRow, styles.grandTotalRow]}>
                            <Text style={styles.orderTotalLabel}>Grand Total</Text>
                            <Text style={[styles.orderTotalValue, { fontSize: isSmallScreen ? 18 : 20 }]}>
                              {formatCurrency(gstBreakdown.grandTotal)}
                            </Text>
                          </View>
                        </>
                      ) : (
                        <View style={styles.orderTotalRow}>
                          <Text style={styles.orderTotalLabel}>Total Amount</Text>
                          <Text style={[styles.orderTotalValue, { fontSize: isSmallScreen ? 18 : 20 }]}>
                            ₹{parseFloat(bookingDetails.booking.total_amount).toFixed(2)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ) : (
                  // Fallback for single medicine query
                  <View style={styles.medicinesSection}>
                    <View style={styles.medicinesSectionHeader}>
                      <Pill size={16} color="#19b699" />
                      <Text style={styles.medicinesSectionTitle}>Medicine Requested</Text>
                    </View>
                    <View style={styles.medicineCard}>
                      <View style={styles.medicineHeader}>
                        <View style={styles.medicineIconContainer}>
                          <Pill size={14} color="#19b699" />
                        </View>
                        <View style={styles.medicineMainInfo}>
                          <Text style={styles.medicineName}>{medicineQuery || 'Medicine details not available'}</Text>
                          {itemsCount && (
                            <Text style={styles.medicineQuantityText}>{itemsCount} item(s)</Text>
                          )}
                        </View>
                      </View>
                    </View>

                    {/* GST Breakdown for fallback section */}
                    {gstBreakdown && (
                      <View style={styles.orderTotalSection}>
                        <View style={styles.orderTotalRow}>
                          <Text style={styles.orderSubtotalLabel}>Subtotal (without GST)</Text>
                          <Text style={styles.orderSubtotalValue}>
                            {formatCurrency(gstBreakdown.baseTotal)}
                          </Text>
                        </View>
                        <View style={styles.orderTotalRow}>
                          <Text style={styles.orderGstLabel}>Total GST</Text>
                          <Text style={styles.orderGstValue}>
                            {formatCurrency(gstBreakdown.gstTotal)}
                          </Text>
                        </View>
                        <View style={[styles.orderTotalRow, styles.grandTotalRow]}>
                          <Text style={styles.orderTotalLabel}>Grand Total</Text>
                          <Text style={[styles.orderTotalValue, { fontSize: isSmallScreen ? 18 : 20 }]}>
                            {formatCurrency(gstBreakdown.grandTotal)}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {/* Delivery Address Section */}
                {bookingDetails?.booking.delivery_address ? (
                  <>
                    <View style={styles.sectionDivider} />
                    <View style={styles.addressSection}>
                      <View style={styles.addressHeader}>
                        <MapPin size={18} color="#19b699" />
                        <Text style={styles.addressTitle}>Delivery Address</Text>
                      </View>
                      <View style={styles.addressContent}>
                        <Text style={[styles.addressText, { fontSize: isSmallScreen ? 13 : 14 }]}>
                          {bookingDetails.booking.delivery_address}
                        </Text>
                        {bookingDetails.booking.door_number && (
                          <Text style={styles.addressDetailText}>Door No: {bookingDetails.booking.door_number}</Text>
                        )}
                        {bookingDetails.booking.landmark && (
                          <Text style={styles.addressDetailText}>Landmark: {bookingDetails.booking.landmark}</Text>
                        )}
                      </View>
                    </View>
                  </>
                ) : deliveryAddress && (
                  <>
                    <View style={styles.sectionDivider} />
                    <View style={styles.addressSection}>
                      <View style={styles.addressHeader}>
                        <MapPin size={18} color="#19b699" />
                        <Text style={styles.addressTitle}>Delivery Address</Text>
                      </View>
                      <View style={styles.addressContent}>
                        <Text style={styles.addressType}>{deliveryAddress.address_type}</Text>
                        <Text style={styles.addressText}>{deliveryAddress.address}</Text>
                      </View>
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Action Buttons */}
            {addressCheckComplete && (
              <View style={[styles.actionsContainer, { 
                marginHorizontal: isSmallScreen ? 12 : 16,
                marginTop: 20,
                marginBottom: isSmallScreen ? 40 : 35,
                paddingBottom: 10,
              }]}>
                <View style={styles.buttonsRow}>
                  <TouchableOpacity 
                    style={[styles.secondaryButton, { 
                      paddingVertical: isSmallScreen ? 10 : 12,
                      flex: 1,
                      marginRight: 8,
                    }]} 
                    onPress={() => navigation.navigate('Dashboard' as never)}
                  >
                    <Text style={[styles.secondaryButtonText, { fontSize: isSmallScreen ? 14 : 16 }]}>
                      Back to Dashboard
                    </Text>
                  </TouchableOpacity>

                  <LinearGradient
                    colors={['#19b699', '#128b76', '#0d6e5a']}
                    style={[styles.primaryButton, { flex: 1, marginLeft: 8 }]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <TouchableOpacity 
                      style={[styles.primaryButtonTouchable, { paddingVertical: isSmallScreen ? 10 : 12 }]}
                      onPress={() => navigation.navigate('MedicinesHistory' as never)}
                    >
                      <Text style={[styles.primaryButtonText, { fontSize: isSmallScreen ? 14 : 16 }]}>
                        View Orders
                      </Text>
                    </TouchableOpacity>
                  </LinearGradient>
                </View>
              </View>
            )}

            {!addressCheckComplete && (
              <View style={[styles.addressRequiredCard, { margin: isSmallScreen ? 12 : 16 }]}>
                <MapPin size={isSmallScreen ? 40 : 48} color="#19b699" />
                <Text style={[styles.addressRequiredTitle, { fontSize: isSmallScreen ? 16 : 18 }]}>
                  Delivery Address Needed
                </Text>
                <Text style={[styles.addressRequiredText, { fontSize: isSmallScreen ? 13 : 14 }]}>
                  To complete your order, please add a delivery address where we can deliver your medicines.
                </Text>
                <TouchableOpacity 
                  style={[styles.addAddressButton, { 
                    paddingVertical: isSmallScreen ? 12 : 14,
                    paddingHorizontal: isSmallScreen ? 20 : 24
                  }]}
                  onPress={() => setShowAddressManager(true)}
                >
                  <Text style={[styles.addAddressButtonText, { fontSize: isSmallScreen ? 14 : 16 }]}>
                    Add Delivery Address
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Action Buttons for address not complete state */}
            {!addressCheckComplete && (
              <View style={[styles.actionsContainer, { 
                marginHorizontal: isSmallScreen ? 12 : 16,
                marginTop: 20,
                marginBottom: isSmallScreen ? 40 : 35,
                paddingBottom: 10,
              }]}>
                <TouchableOpacity 
                  style={[styles.secondaryButton, { 
                    paddingVertical: isSmallScreen ? 10 : 12,
                    width: '100%',
                  }]} 
                  onPress={() => navigation.navigate('Dashboard' as never)}
                >
                  <Text style={[styles.secondaryButtonText, { fontSize: isSmallScreen ? 14 : 16 }]}>
                    Back to Dashboard
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          <Modal
            visible={showAddressManager}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={handleAddressManagerClose}
          >
            <DeliveryAddressManager
              onAddressSelect={handleAddressSelect}
              onClose={handleAddressManagerClose}
              selectedAddressId={deliveryAddress?.id}
              showAddNewButton={false}
            />
          </Modal>
        </>
      )}
      
      <View style={styles.footerContainer}>
        <MedicinesFooter />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff' 
  },
  content: { 
    flex: 1 
  },
  scrollContent: {
    flexGrow: 1,
  },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    paddingVertical: 50 
  },
  loadingText: { 
    marginTop: 16, 
    fontSize: 16, 
    color: '#19b699', 
    fontWeight: '500' 
  },
  successHeader: { 
    paddingVertical: 32, 
    borderBottomLeftRadius: 16, 
    borderBottomRightRadius: 16 
  },
  successContent: { 
    alignItems: 'center', 
    paddingHorizontal: 16 
  },
  successTitle: { 
    color: '#fff', 
    fontSize: 22, 
    fontWeight: '700', 
    marginTop: 12,
    textAlign: 'center'
  },
  successSubtitle: { 
    color: 'rgba(255,255,255,0.9)', 
    fontSize: 16,
    marginTop: 8, 
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20
  },
  detailsCard: { 
    margin: 16, 
    padding: 20, 
    borderRadius: 16, 
    backgroundColor: '#fff', 
    borderWidth: 1, 
    borderColor: '#EEF2F7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailsTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#111827', 
    marginLeft: 8 
  },
  bookingCodeSection: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#19b699',
  },
  bookingCodeLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  bookingCodeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 0.5,
  },
  medicinesSection: { 
    marginBottom: 16,
  },
  medicinesSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  medicinesSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  medicinesList: {
    marginBottom: 16,
  },
  medicineCard: {
    backgroundColor: '#FAFBFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  lastMedicineCard: {
    marginBottom: 0,
  },
  medicineHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  medicineIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E6F7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  medicineMainInfo: {
    flex: 1,
    marginRight: 12,
  },
  medicineName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 20,
  },
  medicineMetaInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  medicineQuantityText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  orderTotalSection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: '#19b699',
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 16,
  },
  orderTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  orderTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#19b699',
  },
  sectionDivider: { 
    height: 1, 
    backgroundColor: '#E5E7EB', 
    marginVertical: 20 
  },
  addressSection: { 
    marginTop: 8 
  },
  addressHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 12 
  },
  addressTitle: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#19b699', 
    marginLeft: 8 
  },
  addressContent: { 
    paddingLeft: 26,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#19b699',
  },
  addressType: { 
    fontSize: 12, 
    color: '#19b699', 
    fontWeight: '600', 
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  addressText: { 
    fontSize: 14, 
    color: '#374151', 
    lineHeight: 20,
    marginBottom: 2,
  },
  addressDetailText: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 2,
  },
  addressRequiredCard: { 
    margin: 16, 
    padding: 24, 
    borderRadius: 16, 
    backgroundColor: '#F0F9FF', 
    borderWidth: 2, 
    borderColor: '#19b699',
    alignItems: 'center',
    borderStyle: 'dashed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  addressRequiredTitle: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#19b699', 
    marginTop: 12, 
    marginBottom: 8,
    textAlign: 'center'
  },
  addressRequiredText: { 
    fontSize: 14, 
    color: '#6B7280', 
    textAlign: 'center', 
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  addAddressButton: {
    backgroundColor: '#19b699',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
    shadowColor: '#19b699',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  addAddressButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  actionsContainer: { 
    // Just basic container styling, no positioning
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  secondaryButton: { 
    backgroundColor: '#F3F4F6', 
    paddingVertical: 12, 
    borderRadius: 12, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryButtonText: { 
    color: '#111827', 
    fontWeight: '600',
    fontSize: 16,
  },
  primaryButton: { 
    borderRadius: 12, 
    overflow: 'hidden',
    shadowColor: '#19b699',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButtonTouchable: { 
    paddingVertical: 12, 
    alignItems: 'center' 
  },
  primaryButtonText: { 
    color: '#fff', 
    fontWeight: '700',
    fontSize: 16,
  },
  footerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 5, // Lower z-index than buttons but above content
  },
  orderSubtotalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  orderSubtotalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  orderGstLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  orderGstValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  grandTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#19b699',
    paddingTop: 8,
    marginTop: 8,
    backgroundColor: '#F0F9FF',
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
});
