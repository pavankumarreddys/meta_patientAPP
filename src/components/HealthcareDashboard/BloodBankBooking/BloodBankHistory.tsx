import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Dimensions, ScrollView, ActivityIndicator, Alert, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import BloodBankFooter from './BloodBankFooter';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { AuthFetch, AuthPost, BASE_URL, apiRequest } from '../../Auth/Auth';
import { Droplet, Calendar, Clock, MapPin, ChevronDown, ChevronUp, CreditCard, RefreshCw, Filter, Search, X } from 'lucide-react-native';

const STATUS_FILTERS = [
  { key: 'REQUESTED', label: 'Requested', color: '#3B82F6', bgColor: '#DBEAFE' },
  { key: 'BLOOD_BANK_ACCEPTED', label: 'Accepted', color: '#10B981', bgColor: '#D1FAE5' },
  { key: 'COMPLETED', label: 'COMPLETED', color: '#6B7280', bgColor: '#F3F4F6' },
  { key: 'BLOOD_BANK_REJECTED', label: 'Rejected', color: '#EF4444', bgColor: '#FEE2E2' },
  { key: 'CANCELLED', label: 'Cancelled', color: '#EF4444', bgColor: '#FEE2E2' },
  { key: 'USER_CANCELLED', label: 'User Cancelled', color: '#EF4444', bgColor: '#FEE2E2' },
  { key: 'MIXED', label: 'Mixed Status', color: '#F97316', bgColor: '#FED7AA' },
];

const THEME = {
  primary: '#DC2626',
  primaryDark: '#B91C1C',
  accent: '#EF4444',
  muted: '#6B7280',
  error: '#ef4444',
  success: '#10B981',
  warning: '#F59E0B',
};

interface BloodBankItem {
  id: number;
  blood_inventory_id: number;
  unit_type: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  status: string;
  bloodType: string;
  componentType: string;
  bloodBankName: string;
  created_at: string;
  rejection_reason?: string;
}

interface PaymentTransaction {
  id: number;
  transaction_code: string;
  payer_id: number;
  reference_type: string;
  reference_id: number;
  amount: string;
  payment_status: string;
  payment_mode: string;
  payment_gateway: string | null;
  gateway_transaction_id: string | null;
  paid_at: string | null;
  failure_reason: string | null;
  created_at: string;
  patient_name: string;
  patient_phone: string;
}

interface PaymentSummary {
  total_payments: number;
  total_paid_amount: number;
  successful_payments: number;
  pending_payments: number;
  failed_payments: number;
  has_payments: boolean;
}

interface PaymentRefund {
  id: number;
  refund_code: string;
  payment_transaction_id: number;
  reference_type: string;
  reference_id: number;
  refund_amount: string;
  refund_reason: string;
  refund_status: string;
  refund_mode: string;
  gateway_refund_id: string | null;
  initiated_at: string;
  processed_at: string;
  failure_reason: string | null;
  created_by: number;
  original_transaction_code: string;
  original_amount: string;
  patient_name: string;
  patient_phone: string;
}

interface RefundSummary {
  total_refunds: number;
  total_refund_amount: number;
  successful_refunds: number;
  pending_refunds: number;
  failed_refunds: number;
  has_refunds: boolean;
}

interface BloodBankBooking {
  id: number;
  booking_code: string;
  patient_id: number;
  provider_type: string;
  provider_id: number;
  booking_type: string;
  booking_address: string | null;
  latitude: string | null;
  longitude: string | null;
  booking_date: string;
  booking_time: string;
  total_amount: string;
  is_deleted: number;
  created_at: string;
  updated_at: string;
  bloodBankName: string;
  bloodBankType: string;
  address: string;
  city: string;
  state: string;
  phoneNo: string | null;
  items: BloodBankItem[];
  payment_transactions: PaymentTransaction[];
  payment_summary: PaymentSummary;
  payment_refunds: PaymentRefund[];
  refund_summary: RefundSummary;
  total_items: number;
  total_units: number;
  calculated_amount: number;
  status?: string; // For backward compatibility
}

interface BloodBankBookingsResponse {
  success: boolean;
  message: string;
  data: BloodBankBooking[];
  count: number;
  totalCount: number;
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  payments_summary: {
    total_bookings_with_payments: number;
    total_payments_across_all_bookings: number;
    total_paid_amount_across_all_bookings: number;
  };
  refunds_summary: {
    total_bookings_with_refunds: number;
    total_refunds_across_all_bookings: number;
    total_refund_amount_across_all_bookings: number;
  };
}

// Legacy interfaces for backward compatibility
interface ProductItem {
  id: number;
  price: number;
  quantity: number;
  status: string;
  product_name: string;
  blood_group: string;
  blood_type: string;
  gst_percentage: number;
  product_pricing_id: number;
  delivered_at: string | null;
  rejection_reason?: string;
}

interface PaymentInfo {
  id: number;
  amount: string;
  payment_method: string;
  payment_status: string;
  transaction_id: string;
  paid_at: string;
}

interface RefundInfo {
  id: number;
  amount: string;
  reason: string;
  status: string;
  processed_at: string;
  refund_code?: string;
  refund_mode?: string;
  initiated_at?: string;
  original_transaction_code?: string;
  failure_reason?: string;
  gateway_refund_id?: string;
}

interface Booking {
  id: number;
  booking_code: string;
  patient_id: number;
  provider_type: string;
  provider_id: number;
  delivery_type: string;
  delivery_address: string | null;
  appointment_date: string;
  appointment_slot: string;
  status: string;
  total_amount: string;
  total_paid: string;
  refund_amount: string;
  payment_status: string;
  created_at: string;
  patient_name: string;
  patient_phone: string;
  provider_name?: string;
  blood_products?: ProductItem[];
  payments?: PaymentInfo[];
  refunds?: RefundInfo[];
}

export default function BloodBankHistory() {
  const navigation = useNavigation();
  const patientId = useSelector((s: RootState) => s.patientId);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('REQUESTED');
  const [expandedBookings, setExpandedBookings] = useState<Set<number>>(new Set());
  const [allBookings, setAllBookings] = useState<BloodBankBooking[]>([]); // Store all bookings for statistics
  const [cancellingBooking, setCancellingBooking] = useState<number | null>(null);

  useEffect(() => {
    if (patientId) {
      fetchBookings({ status: selectedStatus });
    }
  }, [patientId, selectedStatus]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings({ status: selectedStatus });
    setRefreshing(false);
  };



  const fetchBookings = async (filters: any = {}) => {
    if (!patientId) return;

    try {
      setLoading(true);
      
      // Build query parameters for enhanced API
      const queryParams = new URLSearchParams();
      
      // Filter parameters
      const statusToUse = filters.status || selectedStatus || 'REQUESTED';
      // Don't send MIXED status to API as it's computed client-side
      if (statusToUse !== 'ALL' && statusToUse !== 'MIXED') {
        queryParams.append('status', statusToUse);
      }
      // For MIXED status, we need to fetch all bookings and filter client-side
      queryParams.append('page', '1');
      queryParams.append('limit', '50');
      
      // Optional filters
      if (filters.provider_type) queryParams.append('provider_type', filters.provider_type);
      if (filters.provider_id) queryParams.append('provider_id', filters.provider_id);
      if (filters.booking_type) queryParams.append('booking_type', filters.booking_type);
      if (filters.from_date) queryParams.append('from_date', filters.from_date);
      if (filters.to_date) queryParams.append('to_date', filters.to_date);

      console.log('Fetching blood bank bookings:', queryParams.toString());

      // Updated API call with path parameter and query parameters
      const response = await AuthFetch(`/bloodbankbooking/getbloodbankbookings/${patientId}?${queryParams.toString()}`);
      console.log('Blood bank bookings response:', response);
      
      if (!response?.error && response?.data && Array.isArray(response.data)) {
        // Transform new API response to match the component's expected format
        const transformedBookings: Booking[] = response.data.map((booking: BloodBankBooking) => ({
          id: booking.id,
          booking_code: booking.booking_code,
          patient_id: booking.patient_id,
          provider_type: booking.provider_type,
          provider_id: booking.provider_id,
          delivery_type: booking.booking_type, // Map booking_type to delivery_type
          delivery_address: booking.booking_address,
          appointment_date: booking.booking_date,
          appointment_slot: booking.booking_time,
          status: getBookingStatus(booking),
          total_amount: booking.total_amount,
          total_paid: booking.payment_summary.total_paid_amount.toString(),
          refund_amount: booking.refund_summary.total_refund_amount.toString(),
          payment_status: getPaymentStatus(booking),
          created_at: booking.created_at,
          patient_name: '', // Not available in new API
          patient_phone: '', // Not available in new API
          provider_name: booking.bloodBankName,
          // Transform items to blood_products
          blood_products: booking.items.map(item => ({
            id: item.id,
            price: item.total_price,
            quantity: item.quantity,
            status: item.status,
            product_name: `${item.componentType} - ${item.unit_type}`,
            blood_group: item.bloodType,
            blood_type: item.componentType,
            gst_percentage: 0, // Not available
            product_pricing_id: item.blood_inventory_id,
            delivered_at: null, // Would need to check if status is delivered
            rejection_reason: item.rejection_reason,
          })),
          // Transform payment_transactions to payments
          payments: booking.payment_transactions.map(payment => ({
            id: payment.id,
            amount: payment.amount,
            payment_method: payment.payment_mode,
            payment_status: payment.payment_status,
            transaction_id: payment.transaction_code,
            paid_at: payment.paid_at || payment.created_at,
          })),
          // Transform payment_refunds to refunds
          refunds: booking.payment_refunds.map(refund => ({
            id: refund.id,
            amount: refund.refund_amount,
            reason: refund.refund_reason,
            status: refund.refund_status,
            processed_at: refund.processed_at,
            refund_code: refund.refund_code,
            refund_mode: refund.refund_mode,
            initiated_at: refund.initiated_at,
            original_transaction_code: refund.original_transaction_code,
            failure_reason: refund.failure_reason,
            gateway_refund_id: refund.gateway_refund_id,
          })),
        }));
        
        // Apply client-side filtering for MIXED status
        let filteredData = transformedBookings;
        if (statusToUse === 'MIXED') {
          filteredData = transformedBookings.filter(booking => booking.status === 'MIXED');
        }
        
        setBookings(transformedBookings);
        setFilteredBookings(filteredData);
        
        // Store raw bookings for statistics
        if (!filters.status || filters.status === 'REQUESTED') {
          setAllBookings(response.data);
        }
      } else {
        setBookings([]);
        setFilteredBookings([]);
      }
    } catch (error) {
      console.error('Error fetching blood bank bookings:', error);
      setBookings([]);
      setFilteredBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const getBookingStatus = (booking: BloodBankBooking): string => {
    // Determine overall booking status based on items
    const itemStatuses = booking.items.map(item => item.status);
    const uniqueStatuses = Array.from(new Set(itemStatuses));
    
    // If there are multiple different statuses, return MIXED
    if (uniqueStatuses.length > 1) return 'MIXED';
    
    // If all items have the same status, return that status
    if (itemStatuses.every(status => status === 'DELIVERED')) return 'DELIVERED';
    if (itemStatuses.every(status => status === 'CANCELLED')) return 'CANCELLED';
    if (itemStatuses.every(status => status === 'BLOOD_BANK_REJECTED')) return 'BLOOD_BANK_REJECTED';
    if (itemStatuses.every(status => status === 'DISPATCHED')) return 'DISPATCHED';
    if (itemStatuses.every(status => status === 'ISSUED')) return 'ISSUED';
    if (itemStatuses.every(status => status === 'BLOOD_BANK_ACCEPTED')) return 'BLOOD_BANK_ACCEPTED';
    if (itemStatuses.every(status => status === 'COMPLETED')) return 'COMPLETED';
    if (itemStatuses.every(status => status === 'USER_CANCELLED')) return 'USER_CANCELLED';

    return 'REQUESTED'; // Default
  };

  const getPaymentStatus = (booking: BloodBankBooking): string => {
    if (booking.payment_summary.successful_payments > 0) return 'PAID';
    if (booking.payment_summary.pending_payments > 0) return 'PENDING';
    if (booking.payment_summary.failed_payments > 0) return 'FAILED';
    return 'PENDING';
  };

  const cancelBooking = async (booking: Booking) => {
    // Show confirmation dialog
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking? This action cannot be undone.',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancellingBooking(booking.id);
              
              // Extract booking item IDs from blood_products
              const bookingItemIds = booking.blood_products?.map(product => product.id) || [];
              
              if (bookingItemIds.length === 0) {
                Alert.alert(
                  'Error',
                  'No items found to cancel in this booking.',
                  [{ text: 'OK' }]
                );
                return;
              }

              const response = await AuthPost('bloodbankbooking/changeBloodBankBookingItemsStatus', {
                blood_bank_booking_item_ids: bookingItemIds,
                status: 'USER_CANCELLED',
                rejection_reason: 'Cancelled by patient'
              });

              console.log('Cancel booking response:', response);

              if (!response?.error) {
                // Refresh the bookings list
                await fetchBookings({ status: selectedStatus });
                
                // Show success alert
                Alert.alert(
                  'Success',
                  'Your booking has been cancelled successfully.',
                  [{ text: 'OK' }]
                );
              } else {
                console.error('Failed to cancel booking:', response?.message || 'Unknown error');
                Alert.alert(
                  'Error',
                  response?.message || 'Failed to cancel booking. Please try again.',
                  [{ text: 'OK' }]
                );
              }
            } catch (error) {
              console.error('Error cancelling booking:', error);
              Alert.alert(
                'Error',
                'An error occurred while cancelling the booking. Please try again.',
                [{ text: 'OK' }]
              );
            } finally {
              setCancellingBooking(null);
            }
          },
        },
      ]
    );
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'PAID':
      case 'COMPLETED':
        return { color: THEME.success, bgColor: '#ECFDF5' };
      case 'PENDING':
      case 'PROCESSING':
        return { color: THEME.warning, bgColor: '#FEF3C7' };
      case 'FAILED':
      case 'CANCELLED':
        return { color: THEME.error, bgColor: '#FEE2E2' };
      default:
        return { color: THEME.muted, bgColor: '#F3F4F6' };
    }
  };

  const getStatusInfo = (status: string | undefined) => {
    return STATUS_FILTERS.find(filter => filter.key === status) || STATUS_FILTERS[0];
  };

  const getProductStatusInfo = (status: string) => {
    // Get status info for individual product items
    return STATUS_FILTERS.find(filter => filter.key === status) || { 
      key: status, 
      label: status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()), 
      color: THEME.muted, 
      bgColor: '#F3F4F6' 
    };
  };

  const formatCurrency = (amount: string | number | undefined | null) => {
    // Handle null, undefined, or empty string cases
    if (amount === undefined || amount === null || amount === '') {
      return '₹0';
    }
    
    // Convert to number
    let numAmount: number;
    if (typeof amount === 'string') {
      numAmount = parseFloat(amount);
    } else {
      numAmount = amount;
    }
    
    // Handle NaN or invalid numbers
    if (isNaN(numAmount) || !isFinite(numAmount)) {
      return '₹0';
    }
    
    return `₹${numAmount.toFixed(0)}`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Unknown date';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const toggleBookingExpansion = (bookingId: number) => {
    setExpandedBookings(prev => {
      const newSet = new Set(prev);
      if (newSet.has(bookingId)) {
        newSet.delete(bookingId);
      } else {
        newSet.add(bookingId);
      }
      return newSet;
    });
  };

  const renderBookingItem = ({ item }: { item: Booking }) => {
    console.log("Rendering booking item:", item);
    const isExpanded = expandedBookings.has(item.id);
    const statusInfo = getStatusInfo(item.status);
    const paymentStatusInfo = getPaymentStatusColor(item.payment_status);

    return (
      <View style={styles.bookingCard}>
        <TouchableOpacity
          style={styles.bookingHeader}
          onPress={() => toggleBookingExpansion(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.bookingHeaderLeft}>
            <View style={styles.bookingIcon}>
              <Droplet size={20} color={THEME.primary} fill={THEME.primary} />
            </View>
            <View style={styles.bookingHeaderInfo}>
              <Text style={styles.bookingCode}>{item.booking_code}</Text>
              <Text style={styles.bookingDate}>
                <Calendar size={12} color={THEME.muted} /> {formatDate(item.created_at)}
              </Text>
              {/* Status Badge below date */}
              <View style={[styles.statusBadge, styles.statusBadgeInHeader, { backgroundColor: statusInfo.bgColor }]}>
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                  {statusInfo.label}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.bookingHeaderRight}>
            <View style={styles.rightSection}>
              <Text style={styles.totalAmount}>{formatCurrency(item.total_amount)}</Text>
            </View>
            <View style={styles.chevronContainer}>
              {isExpanded ? (
                <ChevronUp size={18} color={THEME.muted} />
              ) : (
                <ChevronDown size={18} color={THEME.muted} />
              )}
            </View>
          </View>
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.bookingDetails}>
            {/* Payment Summary */}
            <View style={styles.paymentSummarySection}>
              <Text style={styles.sectionTitle}>Payment Summary</Text>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Total Amount:</Text>
                <Text style={styles.paymentValue}>{formatCurrency(item.total_amount)}</Text>
              </View>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Amount Paid:</Text>
                <Text style={[styles.paymentValue, { color: THEME.success }]}>
                  {formatCurrency(item.total_paid || '0')}
                </Text>
              </View>
              {parseFloat(item.refund_amount || '0') > 0 && (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>Refunded:</Text>
                  <Text style={[styles.paymentValue, { color: THEME.warning }]}>
                    {formatCurrency(item.refund_amount)}
                  </Text>
                </View>
              )}
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>Balance:</Text>
                <Text style={[
                  styles.paymentValue, 
                  { color: (parseFloat(item.total_amount) - parseFloat(item.total_paid || '0')) > 0 ? THEME.error : THEME.success }
                ]}>
                  {formatCurrency(parseFloat(item.total_amount) - parseFloat(item.total_paid || '0'))}
                </Text>
              </View>
            </View>

            {/* Booking Details */}
            <View style={styles.detailsSection}>
              <Text style={styles.sectionTitle}>Booking Details</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Provider:</Text>
                <Text style={styles.detailValue}>{item.provider_name || item.provider_type}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Delivery Type:</Text>
                <Text style={styles.detailValue}>{item.delivery_type}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Appointment:</Text>
                <Text style={styles.detailValue}>
                  {formatDate(item.appointment_date)} at {item.appointment_slot}
                </Text>
              </View>
              {item.delivery_address && (
                <View style={styles.detailRow}>
                  <MapPin size={12} color={THEME.muted} />
                  <Text style={[styles.detailValue, { marginLeft: 4 }]}>{item.delivery_address}</Text>
                </View>
              )}
            </View>

            {/* Blood Products */}
            {item.blood_products && item.blood_products.length > 0 && (
              <View style={styles.productsSection}>
                <Text style={styles.sectionTitle}>Blood Products</Text>
                {item.blood_products.map((product, index) => {
                  const productStatusInfo = getProductStatusInfo(product.status);
                  const isRejected = product.status === 'BLOOD_BANK_REJECTED' || product.status === 'USER_CANCELLED';
                  return (
                    <View key={index} style={styles.productItem}>
                      <Droplet size={14} color={THEME.primary} fill={THEME.primary} />
                      <View style={styles.productInfo}>
                        <View style={styles.productHeaderRow}>
                          <Text style={styles.productName}>{product.product_name}</Text>
                         
                        </View>
                        <Text style={styles.productDetails}>
                          {product.blood_group} • {product.blood_type} • Qty: {product.quantity}
                        </Text>
                         <View style={[styles.productStatusBadge, { backgroundColor: productStatusInfo.bgColor }]}>
                            <Text style={[styles.productStatusText, { color: productStatusInfo.color }]}>
                              Status: {productStatusInfo.label}
                            </Text>
                          </View>

                        {/* Show rejection reason if item is rejected */}
                        {isRejected && product.rejection_reason && (
                          <View style={styles.rejectionReasonContainer}>
                            <Text style={styles.rejectionReasonLabel}>Rejection Reason:</Text>
                            <Text style={styles.rejectionReasonText}>{product.rejection_reason}</Text>
                          </View>
                        )}

                        {product.delivered_at && (
                          <Text style={styles.deliveryDate}>
                            <Clock size={10} color={THEME.success} /> Delivered: {formatDate(product.delivered_at)}
                          </Text>
                        )}
                      </View>
                      <Text style={styles.productPrice}>{formatCurrency(product.price)}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Payment History */}
            {item.payments && item.payments.length > 0 && (
              <View style={styles.paymentsSection}>
                <Text style={styles.sectionTitle}>Payment History</Text>
                {item.payments.map((payment, index) => (
                  <View key={index} style={styles.paymentHistoryItem}>
                    <View style={styles.paymentHistoryHeader}>
                      <View style={styles.paymentHistoryLeft}>
                        <CreditCard size={14} color={THEME.primary} />
                        <Text style={styles.paymentMethod}>{payment.payment_method}</Text>
                      </View>
                      <Text style={styles.paymentAmount}>{formatCurrency(payment.amount)}</Text>
                    </View>
                    <View style={styles.paymentHistoryDetails}>
                      <Text style={styles.transactionId}>ID: {payment.transaction_id}</Text>
                      <Text style={styles.paymentDate}>{formatDate(payment.paid_at)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Refunds */}
            {item.refunds && item.refunds.length > 0 && (
              <View style={styles.refundsSection}>
                <Text style={styles.sectionTitle}>Refunds</Text>
                {item.refunds.map((refund, index) => {
                  const refundStatusColor = refund.status === 'SUCCESS' ? THEME.success : 
                                           refund.status === 'PENDING' ? THEME.warning : THEME.error;
                  return (
                    <View key={index} style={styles.refundItem}>
                      <View style={styles.refundHeader}>
                        <View style={styles.refundHeaderLeft}>
                          <RefreshCw size={16} color={refundStatusColor} />
                          <Text style={[styles.refundAmount, { color: refundStatusColor }]}>
                            {formatCurrency(refund.amount)}
                          </Text>
                        </View>
                        <View style={[styles.refundStatusBadge, { backgroundColor: refundStatusColor + '20' }]}>
                          <Text style={[styles.refundStatusText, { color: refundStatusColor }]}>
                            {refund.status}
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.refundDetails}>
                        <View style={styles.refundDetailRow}>
                          <Text style={styles.refundLabel}>Reason:</Text>
                          <Text style={styles.refundReason}>{refund.reason}</Text>
                        </View>
                        
                        <View style={styles.refundDetailRow}>
                          <Text style={styles.refundLabel}>Refund Mode:</Text>
                          <Text style={styles.refundValue}>{refund.refund_mode || 'N/A'}</Text>
                        </View>
                        
                        <View style={styles.refundDetailRow}>
                          <Text style={styles.refundLabel}>Initiated:</Text>
                          <Text style={styles.refundDate}>{formatDate(refund.initiated_at || '')}</Text>
                        </View>
                        
                        {refund.processed_at && (
                          <View style={styles.refundDetailRow}>
                            <Text style={styles.refundLabel}>Processed:</Text>
                            <Text style={styles.refundDate}>{formatDate(refund.processed_at)}</Text>
                          </View>
                        )}
                        
                        {refund.refund_code && (
                          <View style={styles.refundDetailRow}>
                            <Text style={styles.refundLabel}>Refund Code:</Text>
                            <Text style={styles.refundCode}>{refund.refund_code}</Text>
                          </View>
                        )}
                        
                        {refund.original_transaction_code && (
                          <View style={styles.refundDetailRow}>
                            <Text style={styles.refundLabel}>Original Transaction:</Text>
                            <Text style={styles.refundCode}>{refund.original_transaction_code}</Text>
                          </View>
                        )}
                        
                        {refund.failure_reason && (
                          <View style={[styles.refundDetailRow, styles.failureReasonContainer]}>
                            <Text style={[styles.refundLabel, { color: THEME.error }]}>Failure Reason:</Text>
                            <Text style={[styles.refundReason, { color: THEME.error }]}>
                              {refund.failure_reason}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Cancel Button - Only show for REQUESTED status */}
            {item.status === 'REQUESTED' && (
              <View style={styles.cancelSection}>
                <TouchableOpacity
                  style={[
                    styles.cancelButton,
                    cancellingBooking === item.id && styles.cancelButtonDisabled
                  ]}
                  onPress={() => cancelBooking(item)}
                  disabled={cancellingBooking === item.id}
                  activeOpacity={0.8}
                >
                  {cancellingBooking === item.id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <X size={16} color="#FFFFFF" />
                      <Text style={styles.cancelButtonText}>Cancel Booking</Text>
                    </>
                  )}
                </TouchableOpacity>
                <Text style={styles.cancelNote}>
                  You can cancel this booking as it hasn't been processed yet.
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Droplet size={64} color={THEME.muted} />
      <Text style={styles.emptyTitle}>No bookings found</Text>
      <Text style={styles.emptySubtitle}>
        You don't have any {selectedStatus.toLowerCase()} bookings yet
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Status Filter Tabs */}
      <View style={styles.filterWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}
          contentContainerStyle={styles.filterContent}
        >
          {STATUS_FILTERS.map((filter, index) => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterTab,
                selectedStatus === filter.key && [
                  styles.filterTabActive,
                  { backgroundColor: filter.bgColor, borderColor: filter.color }
                ],
                index === 0 && styles.firstTab,
                index === STATUS_FILTERS.length - 1 && styles.lastTab,
              ]}
              onPress={() => setSelectedStatus(filter.key)}
              activeOpacity={0.8}
            >
              <View style={[
                styles.statusIndicator,
                { backgroundColor: filter.color }
              ]} />
              <Text
                style={[
                  styles.filterTabText,
                  selectedStatus === filter.key && [
                    styles.filterTabTextActive,
                    { color: filter.color }
                  ],
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Bookings List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading bookings...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredBookings}
          renderItem={renderBookingItem}
          keyExtractor={(item) => item.id.toString()}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmptyList}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      )}

      <BloodBankFooter activeTab="history" />
    </SafeAreaView>
  );
}

const { width: screenWidth } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Math.max(24, screenWidth * 0.06),
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: Math.max(14, screenWidth * 0.035),
    color: THEME.muted,
    fontWeight: '500',
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statsSection: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  statsContent: {
    paddingHorizontal: 20,
    gap: 16,
  },
  statCard: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    minWidth: Math.max(100, screenWidth * 0.22),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statValue: {
    fontSize: Math.max(20, screenWidth * 0.05),
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: Math.max(12, screenWidth * 0.03),
    color: THEME.muted,
    fontWeight: '500',
    textAlign: 'center',
  },
  filterWrapper: {
    backgroundColor: '#FFFFFF',
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTitle: {
    fontSize: Math.max(14, screenWidth * 0.04),
    fontWeight: '600',
    color: '#1F2937',
    marginHorizontal: 20,
    marginBottom: 12,
  },
  filterContainer: {
    flexGrow: 0,
  },
  filterContent: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    alignItems: 'center',
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Math.max(12, screenWidth * 0.03),
    paddingVertical: 10,
    marginRight: 12,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    minWidth: Math.max(80, screenWidth * 0.22),
    maxWidth: screenWidth * 0.35,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  firstTab: {
    marginLeft: 4,
  },
  lastTab: {
    marginRight: 20,
  },
  filterTabActive: {
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    transform: [{ scale: 1.02 }],
  },
  statusIndicator: {
    width: Math.max(6, screenWidth * 0.02),
    height: Math.max(6, screenWidth * 0.02),
    borderRadius: Math.max(3, screenWidth * 0.01),
    marginRight: 8,
  },
  filterTabText: {
    fontSize: Math.max(11, screenWidth * 0.030),
    fontWeight: '500',
    color: THEME.muted,
    textAlign: 'center',
    flexShrink: 1,
  },
  filterTabTextActive: {
    fontSize: Math.max(12, screenWidth * 0.031),
    fontWeight: '700',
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
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
  },
  bookingHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  bookingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  bookingHeaderInfo: {
    flex: 1,
    paddingRight: 8,
  },
  bookingCode: {
    fontSize: Math.max(16, screenWidth * 0.040),
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 3,
  },
  bookingDate: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: THEME.muted,
    marginBottom: 4,
  },
  paymentStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  paymentStatusText: {
    fontSize: Math.max(10, screenWidth * 0.026),
    fontWeight: '600',
    marginLeft: 4,
  },
  bookingHeaderRight: {
    alignItems: 'flex-end',
    gap: 8,
    minWidth: 80,
  },
  rightSection: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: Math.max(10, screenWidth * 0.028),
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: Math.max(16, screenWidth * 0.042),
    fontWeight: '800',
    color: THEME.primary,
    textAlign: 'right',
  },
  bookingDetails: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  paymentSummarySection: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: Math.max(16, screenWidth * 0.04),
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  paymentLabel: {
    fontSize: Math.max(14, screenWidth * 0.036),
    color: THEME.muted,
    fontWeight: '500',
  },
  paymentValue: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '600',
    color: '#1F2937',
  },
  detailsSection: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: Math.max(14, screenWidth * 0.036),
    color: THEME.muted,
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'right',
    flex: 1.5,
    marginLeft: 16,
  },
  amountText: {
    fontSize: Math.max(16, screenWidth * 0.04),
    fontWeight: '700',
    color: THEME.primary,
  },
  productsSection: {
    backgroundColor: '#FEF7F7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  productsSectionTitle: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: THEME.primary,
  },
  productInfo: {
    flex: 1,
    marginLeft: 12,
  },
  productName: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  productDetails: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: THEME.muted,
    marginBottom: 4,
  },
  deliveryDate: {
    fontSize: Math.max(11, screenWidth * 0.03),
    color: THEME.success,
    fontWeight: '500',
  },
  productPrice: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '700',
    color: THEME.primary,
    textAlign: 'right',
  },
  paymentsSection: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  paymentHistoryItem: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: THEME.success,
  },
  paymentHistoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  paymentHistoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentMethod: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  paymentAmount: {
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '700',
    color: THEME.success,
  },
  paymentHistoryDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionId: {
    fontSize: Math.max(11, screenWidth * 0.03),
    color: THEME.muted,
    flex: 1,
  },
  paymentDate: {
    fontSize: Math.max(11, screenWidth * 0.03),
    color: THEME.muted,
  },
  refundsSection: {
    backgroundColor: '#FFFBEB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  refundItem: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: THEME.warning,
  },
  refundHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  refundHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  refundAmount: {
    fontSize: Math.max(16, screenWidth * 0.040),
    fontWeight: '700',
    marginLeft: 4,
  },
  refundStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  refundStatusText: {
    fontSize: Math.max(11, screenWidth * 0.029),
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  refundDetails: {
    gap: 10,
  },
  refundDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  refundLabel: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: THEME.muted,
    fontWeight: '500',
    minWidth: 90,
  },
  refundValue: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: '#1F2937',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  refundReason: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: '#1F2937',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  refundDate: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: THEME.muted,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  refundCode: {
    fontSize: Math.max(11, screenWidth * 0.030),
    color: THEME.primary,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    flex: 1,
    textAlign: 'right',
  },
  failureReasonContainer: {
    backgroundColor: '#FEE2E2',
    padding: 8,
    borderRadius: 6,
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: Math.max(22, screenWidth * 0.055),
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: Math.max(16, screenWidth * 0.04),
    color: THEME.muted,
    textAlign: 'center',
    lineHeight: 24,
  },
  cancelSection: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cancelButton: {
    backgroundColor: THEME.error,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cancelButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: Math.max(14, screenWidth * 0.036),
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelNote: {
    fontSize: Math.max(12, screenWidth * 0.032),
    color: THEME.muted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  productHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  productStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  productStatusText: {
    fontSize: Math.max(10, screenWidth * 0.026),
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  statusBadgeInHeader: {
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  chevronContainer: {
    paddingTop: 2,
    paddingLeft: 8,
  },
  rejectionReasonContainer: {
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: THEME.error,
  },
  rejectionReasonLabel: {
    fontSize: Math.max(12, screenWidth * 0.032),
    fontWeight: '600',
    color: THEME.error,
    marginBottom: 4,
  },
  rejectionReasonText: {
    fontSize: Math.max(13, screenWidth * 0.034),
    color: '#7F1D1D',
    fontWeight: '500',
    lineHeight: 18,
  },
});
