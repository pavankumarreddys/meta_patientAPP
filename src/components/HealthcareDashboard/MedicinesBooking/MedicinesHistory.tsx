import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Dimensions, ScrollView, ActivityIndicator, Modal, Alert, Share, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import MedicinesFooter from './MedicinesFooter';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { AuthFetch, AuthPut } from '../../Auth/Auth';
import { ShoppingBag, Calendar, MapPin, ChevronDown, ChevronUp } from 'lucide-react-native';
import { formatDate, formatTime, getRelativeTime } from '../../../utils/dateUtils';

interface Item {
  id: number;
  quantity: number;
  unit_price: number;
  medicine_id: number;
  medicine_name: string;
}

interface Booking {
  id: number;
  booking_code: string;
  patient_id: number;
  provider_type: string;
  provider_name: string;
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
  items: Item[];
}

const STATUS_FILTERS = [
  { key: 'REQUESTED', label: 'Requested', color: '#3B82F6', bgColor: '#DBEAFE' },
  { key: 'ACCEPTED', label: 'Accepted', color: '#10B981', bgColor: '#D1FAE5' },
  { key: 'REJECTED', label: 'Rejected', color: '#EF4444', bgColor: '#FEE2E2' },
  { key: 'CANCELLED', label: 'Cancelled', color: '#EF4444', bgColor: '#FEE2E2' },
  { key: 'PREPARING', label: 'Preparing', color: '#F59E0B', bgColor: '#FEF3C7' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', color: '#8B5CF6', bgColor: '#EDE9FE' },
  { key: 'DELIVERED', label: 'Delivered', color: '#059669', bgColor: '#ECFDF5' },
];

const THEME = {
  primary: '#128b76',
  primaryDark: '#0f7a68',
  accent: '#059669',
  muted: '#6B7280',
  error: '#ef4444',
  success: '#10B981',
  warning: '#F59E0B',
};

const PER_PAGE_OPTIONS = [
  { value: 5, label: '5 per page' },
  { value: 10, label: '10 per page' },
  { value: 20, label: '20 per page' },
  { value: 50, label: '50 per page' },
];

export default function MedicinesHistory() {
  const navigation = useNavigation<any>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('REQUESTED');
  const [expandedBookings, setExpandedBookings] = useState<Set<number>>(new Set());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<Booking | null>(null);
  const patientId = useSelector((s: RootState) => s.patientId);

  useEffect(() => {
    if (patientId) {
      fetchBookings();
    }
  }, [patientId, selectedStatus]);

  const fetchBookings = async () => {
    if (!patientId) return;
    
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams({
        status: selectedStatus,
      });
      
      const url = `/medicinesbooking/patient/${patientId}?${params.toString()}`;
      const responseData = await AuthFetch(url);
      
      if (responseData.bookings && Array.isArray(responseData.bookings)) {
        setBookings(responseData.bookings);
      } else {
        setBookings([]);
      }
    } catch (error) {
      console.log(error);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status: string) => {
    return STATUS_FILTERS.find(filter => filter.key === status) || STATUS_FILTERS[0];
  };

  const handleStatusFilter = (status: string) => {
    setSelectedStatus(status);
  };

  const toggleBookingExpansion = (bookingId: number) => {
    const newExpanded = new Set(expandedBookings);
    if (newExpanded.has(bookingId)) {
      newExpanded.delete(bookingId);
    } else {
      newExpanded.add(bookingId);
    }
    setExpandedBookings(newExpanded);
  };

  const showBookingDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const cancelOrder = async (bookingId: number) => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this medicine order?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancellingOrderId(bookingId);
              
              const response = await AuthPut(`medicinesbooking/${bookingId}/cancelbypatient`, {
                status: 'CANCELLED',
                cancelled_by: patientId
              });
              
              if (response.success || response.message === 'Booking cancelled successfully') {
                await fetchBookings();
                Alert.alert('Success', 'Order cancelled successfully');
              } else {
                throw new Error(response?.message || 'Failed to cancel order');
              }
            } catch (error) {
              console.error('Error cancelling order:', error);
              Alert.alert('Error', 'Failed to cancel order');
            } finally {
              setCancellingOrderId(null);
            }
          },
        },
      ]
    );
  };

  const renderStatusFilter = ({ item }: { item: typeof STATUS_FILTERS[0] }) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        { backgroundColor: selectedStatus === item.key ? item.bgColor : '#F3F4F6' },
      ]}
      onPress={() => setSelectedStatus(item.key)}
    >
      <Text
        style={[
          styles.filterChipText,
          { color: selectedStatus === item.key ? item.color : '#6B7280' },
        ]}
      >
        {item.label}
      </Text>
    </TouchableOpacity>
  );

  const renderBookingItem = ({ item }: { item: Booking }) => {
    const statusInfo = getStatusInfo(item.status);
    const isExpanded = expandedBookings.has(item.id);
    const isCancelling = cancellingOrderId === item.id;
    const currentStatus = item.status || 'REQUESTED';

    return (
      <View style={styles.bookingCard}>
        <TouchableOpacity
          style={styles.bookingHeader}
          onPress={() => toggleBookingExpansion(item.id)}
        >
          <View style={styles.bookingMainInfo}>
            <View style={styles.bookingCodeContainer}>
              <ShoppingBag size={16} color={THEME.primary} />
              <Text style={styles.bookingCode}>{item.booking_code}</Text>
            </View>
            
            <View style={styles.statusContainer}>
              <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                  {statusInfo.label}
                </Text>
              </View>
              {item.rejection_reason && (
                <Text style={styles.mainRejectionText} numberOfLines={1}>
                  {item.rejection_reason}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.bookingSecondaryInfo}>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>
                {item.provider_name ?? `Pharmacy #${item.provider_id}`}
              </Text>
            </View>

            <Text style={styles.totalAmount}>
              ₹{item.total_amount}
            </Text>
          </View>

          <View style={styles.bookingMetaInfo}>
            <View style={styles.metaItemsContainer}>
              <View style={styles.metaItem}>
                <Calendar size={12} color={THEME.muted} />
                <Text style={styles.metaText}>{formatDate(item.created_at)}</Text>
              </View>
              <View style={styles.metaItem}>
                <ShoppingBag size={12} color={THEME.muted} />
                <Text style={styles.metaText}>
                  {item.items.length} {item.items.length === 1 ? 'item' : 'items'}
                </Text>
              </View>
            </View>
            
            {isExpanded ? (
              <ChevronUp size={16} color={THEME.muted} />
            ) : (
              <ChevronDown size={16} color={THEME.muted} />
            )}
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.expandedContent}>
            {/* Medicine Items Section */}
            <View style={styles.itemsSection}>
              <Text style={styles.sectionTitle}>Medicine Items ({item.items.length})</Text>
              {item.items.map((medicine: Item, index: number) => (
                <View key={medicine.id} style={styles.medicineItem}>
                  <View style={styles.medicineIcon}>
                    <Text style={styles.iconEmoji}>{index + 1}</Text>
                  </View>
                  <View style={styles.medicineInfo}>
                    <Text style={styles.medicineName}>{medicine.medicine_name}</Text>
                    <Text style={styles.medicineCode}>Qty: {medicine.quantity} • ₹{medicine.unit_price} each</Text>
                  </View>
                  <View style={styles.medicinePricing}>
                    <Text style={styles.medicinePrice}>₹{(medicine.quantity * medicine.unit_price).toFixed(2)}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Address Section */}
            {item.delivery_address && (
              <View style={styles.addressSection}>
                <View style={styles.addressHeader}>
                  <MapPin size={14} color={THEME.muted} />
                  <Text style={styles.sectionTitle}>Delivery Address</Text>
                </View>
                <Text style={styles.addressText}>{item.delivery_address}</Text>
                {item.door_number && (
                  <Text style={styles.addressDetails}>Door: {item.door_number}</Text>
                )}
                {item.landmark && (
                  <Text style={styles.addressDetails}>Landmark: {item.landmark}</Text>
                )}
              </View>
            )}

            {item.rejection_reason && (
              <View style={styles.rejectionSection}>
                <Text style={styles.rejectionTitle}>Rejection Reason</Text>
                <Text style={styles.rejectionReason}>{item.rejection_reason}</Text>
              </View>
            )}

            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.detailsButton}
                onPress={() => showBookingDetails(item)}
              >
                <Text style={styles.detailsButtonText}>View Details</Text>
              </TouchableOpacity>

              {currentStatus === 'REQUESTED' && (
                <TouchableOpacity
                  style={[styles.cancelButton, isCancelling && styles.disabledButton]}
                  onPress={() => cancelOrder(item.id)}
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <ActivityIndicator size="small" color={THEME.error} />
                  ) : (
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <ShoppingBag size={64} color={THEME.muted} />
      <Text style={styles.emptyTitle}>No medicine orders found</Text>
      <Text style={styles.emptySubtitle}>
        {`No orders with ${getStatusInfo(selectedStatus).label.toLowerCase()} status`}
      </Text>
      <TouchableOpacity
        style={styles.emptyAction}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.emptyActionText}>Start Ordering</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading your order history...</Text>
        </View>
        <MedicinesFooter activeTab="history" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.filtersContainer}>
        <FlatList
          data={STATUS_FILTERS}
          renderItem={renderStatusFilter}
          keyExtractor={(item) => item.key}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContent}
        />
      </View>

      {bookings.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={bookings}
          renderItem={renderBookingItem}
          keyExtractor={(item) => item.id.toString()}
          style={styles.bookingsList}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.bookingsContent}
        />
      )}

      {/* Details Modal */}
      <Modal
        visible={showDetailsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDetailsModal(false)}
      >
        {selectedBooking && (
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Details</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowDetailsModal(false)}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Order Information</Text>
                <Text style={styles.modalItem}>Order Code: {selectedBooking.booking_code}</Text>
                <View style={styles.modalStatusRow}>
                  <Text style={styles.modalItem}>Status: </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusInfo(selectedBooking.status).bgColor }]}>
                    <Text style={[styles.statusText, { color: getStatusInfo(selectedBooking.status).color }]}>
                      {getStatusInfo(selectedBooking.status).label}
                    </Text>
                  </View>
                </View>
                <Text style={styles.modalItem}>
                  Provider: {selectedBooking.provider_name || `Pharmacy #${selectedBooking.provider_id}`}
                </Text>
                <Text style={styles.modalItem}>
                  Total Amount: ₹{selectedBooking.total_amount}
                </Text>
                <Text style={styles.modalItem}>
                  Order Date: {formatDate(selectedBooking.created_at)}
                </Text>
              </View>

              {/* Medicine Items */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Medicine Items</Text>
                {selectedBooking.items.map((medicine: Item, index: number) => (
                  <View key={medicine.id} style={styles.modalMedicineItem}>
                    <Text style={styles.modalMedicineName}>
                      💊 {medicine.medicine_name}
                    </Text>
                    <Text style={styles.modalMedicineDetails}>
                      Quantity: {medicine.quantity} • Unit Price: ₹{medicine.unit_price} • Total: ₹{(medicine.quantity * medicine.unit_price).toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Address Section */}
              {selectedBooking.delivery_address && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Delivery Address</Text>
                  <Text style={styles.modalItem}>{selectedBooking.delivery_address}</Text>
                  {selectedBooking.door_number && (
                    <Text style={styles.modalItem}>Door: {selectedBooking.door_number}</Text>
                  )}
                  {selectedBooking.landmark && (
                    <Text style={styles.modalItem}>Landmark: {selectedBooking.landmark}</Text>
                  )}
                </View>
              )}

              {selectedBooking.rejection_reason && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Rejection Reason</Text>
                  <Text style={styles.modalItem}>{selectedBooking.rejection_reason}</Text>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      <MedicinesFooter activeTab="history" />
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
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filtersContent: {
    paddingHorizontal: 16,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  bookingsList: {
    flex: 1,
  },
  bookingsContent: {
    padding: 16,
    paddingBottom: Dimensions.get('window').height * 0.14, // 12% of screen height
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  bookingHeader: {
    padding: 16,
  },
  bookingMainInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bookingCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bookingCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  mainRejectionText: {
    fontSize: 11,
    color: '#DC2626',
    marginTop: 2,
    fontStyle: 'italic',
  },
  bookingSecondaryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 14,
    color: THEME.muted,
    flex: 1,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: THEME.primary,
  },
  bookingMetaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaItemsContainer: {
    flexDirection: 'column',
    gap: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  metaText: {
    fontSize: 12,
    color: THEME.muted,
    marginLeft: 4,
  },
  expandedContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  itemsSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  medicineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  medicineIcon: {
    width: 25,
    height: 25,
    borderRadius: 14,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 10,
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  medicineCode: {
    fontSize: 12,
    color: THEME.muted,
  },
  medicinePricing: {
    alignItems: 'flex-end',
  },
  medicinePrice: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.primary,
  },
  addressSection: {
    marginBottom: 16,
  },
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  addressText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
  },
  addressDetails: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 2,
  },
  rejectionSection: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  rejectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 4,
  },
  rejectionReason: {
    fontSize: 14,
    color: '#7F1D1D',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailsButton: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    marginRight: 8,
  },
  detailsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: THEME.error,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    marginLeft: 8,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyAction: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyActionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalCloseButton: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 18,
    color: THEME.muted,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  modalSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  modalItem: {
    fontSize: 14,
    color: '#1F2937',
    marginBottom: 8,
  },
  modalStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalMedicineItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalMedicineName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalMedicineDetails: {
    fontSize: 12,
    color: THEME.muted,
  },
});