import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, Dimensions, ScrollView, ActivityIndicator, Modal, Alert, Linking, Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import LabTestsFooter from './LabTestsFooter';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { AuthFetch, AuthPatch, AuthPut, BASE_URL } from '../../Auth/Auth';
import { TestTube, Calendar, Clock, MapPin, ChevronDown, ChevronUp, Download, FileText, Image, Play, Music, Eye, RefreshCw, CheckCircle, XCircle, AlertCircle } from 'lucide-react-native';
import { 
  calculateGSTAmounts, 
  calculateBookingTotal, 
  formatCurrency,
  getGSTBreakdown,
  type TestItem as GSTTestItem,
  type GSTAmounts,
  type BookingTotal
} from '../../../utils/gstCalculations';
import { formatDate, formatTime, getRelativeTime, formatAppointmentSlot } from '../../../utils/dateUtils';

interface UploadedReport {
  attachment_id: number;
  s3_key: string;
  original_filename: string;
  db_filename: string;
  s3_url: string;
  mime_type: string;
  category: string;
  uploaded_at: string;
}

interface TestItem {
  id: number;
  price: number;
  status: string;
  test_name: string;
  test_category: string;
  gst_percentage: number;
  test_pricing_id: number;
  rejection_reason?: string | null;
  test_completed_at: string | null;
  sample_collected_at: string | null;
  uploaded_reports?: UploadedReport[];
  reports_count?: number;
  has_reports?: boolean;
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

interface Booking {
  id: number;
  booking_code: string;
  patient_id: number;
  provider_type: string;
  provider_id: number;
  booking_type: string;
  booking_address: string | null;
  latitude: string | null;
  longitude: string | null;
  appointment_date: string;
  appointment_slot: string;
  status?: string; // Make optional since it might not be in the response
  total_amount: string;
  rejection_reason?: string | null;
  is_deleted: number;
  status_changed_by?: string | null;
  status_changed_at?: string | null;
  created_at: string;
  updated_at: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  status_changed_by_name?: string | null;
  // Optional fields that might come from other endpoints
  provider_name?: string;
  test_items?: TestItem[];
  delivery_address?: string;
  door_number?: string;
  landmark?: string;
  prescription_url?: string | null;
  total_reports_count?: number;
  // Refund related fields
  payment_refunds?: PaymentRefund[];
  refund_summary?: RefundSummary;
}

interface BookingFilters {
  patient_id?: number;
  provider_type?: string;
  provider_id?: number;
  status?: string;
  booking_type?: string;
  from_date?: string;
  to_date?: string;
  limit?: number;
  offset?: number;
}

interface BookingsApiResponse {
  error: boolean;
  message: string;
  data: Booking[];
  count: number;
  totalCount: number;
}

const STATUS_FILTERS = [
  { key: 'REQUESTED', label: 'Requested', color: '#3B82F6', bgColor: '#DBEAFE' },
  { key: 'LAB_ACCEPTED', label: 'Lab Accepted', color: '#10B981', bgColor: '#D1FAE5' },
  { key: 'LAB_REJECTED', label: 'Lab Rejected', color: '#EF4444', bgColor: '#FEE2E2' },
  { key: 'SAMPLE_COLLECTED', label: 'Sample Collected', color: '#F59E0B', bgColor: '#FEF3C7' },
  { key: 'TEST_COMPLETED', label: 'Test Completed', color: '#8B5CF6', bgColor: '#EDE9FE' },
  { key: 'REPORT_UPLOADED', label: 'Report Uploaded', color: '#059669', bgColor: '#ECFDF5' },
  { key: 'CANCELLED', label: 'Cancelled', color: '#EF4444', bgColor: '#FEE2E2' },
];

const THEME = {
  primary: '#9C27B0',
  primaryDark: '#7B1FA2',
  accent: '#673AB7',
  muted: '#6B7280',
  error: '#ef4444',
  success: '#10B981',
  warning: '#F59E0B',
};

export default function LabTestsHistory() {
  const navigation = useNavigation();
  const patientId = useSelector((s: RootState) => s.patientId);

  
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('REQUESTED');
  const [expandedBookings, setExpandedBookings] = useState<Set<number>>(new Set());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [cancellingBooking, setCancellingBooking] = useState<number | null>(null);
  
  // Additional filter states
  const [dateRange, setDateRange] = useState<{ from_date?: string; to_date?: string }>({});
  const [providerFilter, setProviderFilter] = useState<{ provider_type?: string; provider_id?: number }>({});
  const [pagination, setPagination] = useState({ limit: 20, offset: 0 });

  useEffect(() => {
    if (patientId) {
      fetchBookings({ status: selectedStatus });
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      const filters = {
        ...dateRange,
        ...providerFilter,
        status: selectedStatus, // Always include status since 'all' is removed
        ...pagination
      };
      fetchBookings(filters);
    }
  }, [selectedStatus, dateRange, providerFilter, pagination]);

  // Remove the old filterBookings function and useEffect since we're filtering on the server now

  const fetchBookings = async (filters: Partial<BookingFilters> = {}) => {
    if (!patientId) return;

    try {
      setLoading(true);
      
      // Build query parameters
      const queryParams = new URLSearchParams();
      queryParams.append('patient_id', patientId.toString());
      
      // Always include status - use the filter status or default to selectedStatus or 'REQUESTED'
      const statusToUse = filters.status || selectedStatus || 'REQUESTED';
      queryParams.append('status', statusToUse);
      
      // Add optional filters
      if (filters.provider_type) queryParams.append('provider_type', filters.provider_type);
      if (filters.provider_id) queryParams.append('provider_id', filters.provider_id.toString());
      if (filters.booking_type) queryParams.append('booking_type', filters.booking_type);
      if (filters.from_date) queryParams.append('from_date', filters.from_date);
      if (filters.to_date) queryParams.append('to_date', filters.to_date);
      if (filters.limit) queryParams.append('limit', filters.limit.toString());
      if (filters.offset) queryParams.append('offset', filters.offset.toString());
      console.log(queryParams.toString(),"bookingrespk");
      console.log('Full URL:', `${BASE_URL}/labtestbooking/getbookings?${queryParams.toString()}`);

      // Try the most likely endpoint pattern based on your backend function
      const response: BookingsApiResponse = await AuthFetch(`/labtestbooking/getbookings?${queryParams.toString()}`);
      console.log('API Response:', response, "bookingrespk")
      
      if (!response?.error && response?.data && Array.isArray(response.data)) {
        // Process the bookings to add default status if missing
        const processedBookings = response.data.map(booking => ({
          ...booking,
          status: booking.status || 'REQUESTED', // Default status if not provided
          // Derive status from test_items if status is missing
          ...((!booking.status && booking.test_items) && {
            status: booking.test_items.length > 0 ? booking.test_items[0].status : 'REQUESTED'
          })
        }));
        
        setBookings(processedBookings);
        setFilteredBookings(processedBookings);
      } else {
        setBookings([]);
        setFilteredBookings([]);
      }
    } catch (error) {
      console.error('Error fetching lab tests bookings:', error);
      setBookings([]);
      setFilteredBookings([]);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for filtering
  const applyDateFilter = (fromDate?: string, toDate?: string) => {
    setDateRange({ from_date: fromDate, to_date: toDate });
    setPagination({ ...pagination, offset: 0 }); // Reset pagination
  };

  const applyProviderFilter = (providerType?: string, providerId?: number) => {
    setProviderFilter({ provider_type: providerType, provider_id: providerId });
    setPagination({ ...pagination, offset: 0 }); // Reset pagination
  };

  const loadMore = () => {
    setPagination(prev => ({
      ...prev,
      offset: prev.offset + prev.limit
    }));
  };

  const refreshBookings = () => {
    setPagination({ limit: 20, offset: 0 });
    setDateRange({});
    setProviderFilter({});
    setSelectedStatus('REQUESTED');
  };

  // Utility functions for common API calls
  const fetchBookingsByStatus = (status: string) => {
    fetchBookings({ status, ...pagination });
  };

  const fetchBookingsByProvider = (providerType: string, providerId?: number) => {
    fetchBookings({ provider_type: providerType, provider_id: providerId, ...pagination });
  };

  const fetchBookingsByDateRange = (fromDate: string, toDate?: string) => {
    fetchBookings({ from_date: fromDate, to_date: toDate, ...pagination });
  };

  const fetchBookingsWithPagination = (limit: number = 20, offset: number = 0) => {
    fetchBookings({ limit, offset });
  };

  // Combined filter function
  const fetchBookingsWithFilters = (customFilters: Partial<BookingFilters>) => {
    fetchBookings(customFilters);
  };

  const getStatusInfo = (status: string | undefined) => {
    return STATUS_FILTERS.find(filter => filter.key === status) || STATUS_FILTERS.find(filter => filter.key === 'REQUESTED') || STATUS_FILTERS[0];
  };

  const getIconForCategory = (category: string) => {
    const lowerCategory = category.toLowerCase();
    if (lowerCategory.includes('pathology')) {
      return '🧬';
    } else if (lowerCategory.includes('radiology')) {
      return '🩻';
    } else {
      return '🔬';
    }
  };

  const getFileTypeIcon = (mimeType: string) => {
    if (!mimeType || typeof mimeType !== 'string') {
      return <FileText size={16} color={THEME.muted} />;
    }
    if (mimeType.startsWith('image/')) {
      return <Image size={16} color={THEME.primary} />;
    } else if (mimeType.startsWith('video/')) {
      return <Play size={16} color={THEME.primary} />;
    } else if (mimeType.startsWith('audio/')) {
      return <Music size={16} color={THEME.primary} />;
    } else if (mimeType === 'application/pdf') {
      return <FileText size={16} color={THEME.primary} />;
    } else {
      return <FileText size={16} color={THEME.muted} />;
    }
  };

  const getFileTypeLabel = (mimeType: string) => {
    if (!mimeType || typeof mimeType !== 'string') {
      return 'File';
    }
    if (mimeType.startsWith('image/')) {
      return 'Image';
    } else if (mimeType.startsWith('video/')) {
      return 'Video';
    } else if (mimeType.startsWith('audio/')) {
      return 'Audio';
    } else if (mimeType === 'application/pdf') {
      return 'PDF';
    } else {
      return 'File';
    }
  };

  const getRefundStatusInfo = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return { color: THEME.success, bgColor: '#ECFDF5', icon: CheckCircle };
      case 'PENDING':
        return { color: THEME.warning, bgColor: '#FEF3C7', icon: AlertCircle };
      case 'FAILED':
        return { color: THEME.error, bgColor: '#FEE2E2', icon: XCircle };
      default:
        return { color: THEME.muted, bgColor: '#F3F4F6', icon: RefreshCw };
    }
  };

  const renderRefundSummary = (refundSummary: RefundSummary, paymentRefunds?: PaymentRefund[]) => {
    if (!refundSummary.has_refunds) {
      return null;
    }

    return (
      <View style={styles.refundSection}>
        <Text style={styles.sectionTitle}>💰 Refund Information</Text>
        
        <View style={styles.refundSummaryCard}>
          <View style={styles.refundSummaryHeader}>
            <Text style={styles.refundSummaryTitle}>
              Refund Summary ({refundSummary.total_refunds} refund{refundSummary.total_refunds > 1 ? 's' : ''})
            </Text>
            <Text style={styles.refundTotalAmount}>
              {formatCurrency(refundSummary.total_refund_amount)}
            </Text>
          </View>
          
          <View style={styles.refundStats}>
            {refundSummary.successful_refunds > 0 && (
              <View style={styles.refundStat}>
                <CheckCircle size={12} color={THEME.success} />
                <Text style={[styles.refundStatText, { color: THEME.success }]}>
                  {refundSummary.successful_refunds} Successful
                </Text>
              </View>
            )}
            {refundSummary.pending_refunds > 0 && (
              <View style={styles.refundStat}>
                <AlertCircle size={12} color={THEME.warning} />
                <Text style={[styles.refundStatText, { color: THEME.warning }]}>
                  {refundSummary.pending_refunds} Pending
                </Text>
              </View>
            )}
            {refundSummary.failed_refunds > 0 && (
              <View style={styles.refundStat}>
                <XCircle size={12} color={THEME.error} />
                <Text style={[styles.refundStatText, { color: THEME.error }]}>
                  {refundSummary.failed_refunds} Failed
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Detailed Refund Items */}
        {paymentRefunds && paymentRefunds.length > 0 && (
          <View style={styles.refundDetailsList}>
            <Text style={styles.refundDetailsTitle}>Refund Details</Text>
            {paymentRefunds.map((refund, index) => {
              const statusInfo = getRefundStatusInfo(refund.refund_status);
              const StatusIcon = statusInfo.icon;
              
              return (
                <View key={refund.id} style={styles.refundItem}>
                  <View style={styles.refundItemHeader}>
                    <View style={styles.refundCodeContainer}>
                      <Text style={styles.refundCode}>{refund.refund_code}</Text>
                    </View>
                    <View style={[styles.refundStatusBadge, { backgroundColor: statusInfo.bgColor }]}>
                      <StatusIcon size={10} color={statusInfo.color} />
                      <Text style={[styles.refundStatusText, { color: statusInfo.color }]}>
                        {refund.refund_status}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.refundItemDetails}>
                    <Text style={styles.refundAmount}>{formatCurrency(parseFloat(refund.refund_amount))}</Text>
                    <Text style={styles.refundReason}>{refund.refund_reason.replace('_', ' ')}</Text>
                    <Text style={styles.refundDate}>
                      Processed: {formatDate(refund.processed_at)}
                    </Text>
                    {refund.refund_mode && (
                      <Text style={styles.refundMode}>Mode: {refund.refund_mode}</Text>
                    )}
                    {refund.failure_reason && (
                      <Text style={styles.refundFailureReason}>
                        Reason: {refund.failure_reason}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  const downloadReport = async (report: UploadedReport) => {
    try {
      Alert.alert(
        'Download Report',
        `Download ${report.original_filename}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Download',
            onPress: async () => {
              try {
                await Linking.openURL(report.s3_url);
              } catch (error) {
                console.error('Error downloading file:', error);
                Alert.alert('Error', 'Failed to download file');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error in downloadReport:', error);
      Alert.alert('Error', 'Failed to download file');
    }
  };

  const shareReport = async (report: UploadedReport) => {
    try {
      const shareOptions = {
        title: 'Lab Test Report',
        message: `Lab Test Report: ${report.original_filename}`,
        url: report.s3_url,
      };
      
      await Share.share(shareOptions);
    } catch (error) {
      console.error('Error sharing report:', error);
      Alert.alert('Error', 'Failed to share report');
    }
  };

  const viewReport = async (report: UploadedReport) => {
    try {
      await Linking.openURL(report.s3_url);
    } catch (error) {
      console.error('Error viewing report:', error);
      Alert.alert('Error', 'Failed to view report');
    }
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

  const cancelBooking = async (bookingId: number) => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this lab tests booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancellingBooking(bookingId);
              
              // Find the booking to get test item IDs
              const booking = bookings.find(b => b.id === bookingId);
              if (!booking || !booking.test_items || booking.test_items.length === 0) {
                throw new Error('No test items found for this booking');
              }
              
              // Extract test item IDs
              const labTestBookingItemIds = booking.test_items.map(item => item.id);
              
              const payload = {
                lab_test_booking_item_ids: labTestBookingItemIds,
                status: "CANCELLED"
              };
              console.log("Cancel Booking Payload:", payload);
              
              const response = await AuthPatch(`labtestbooking/cancel/LabTestBookingItems`, payload);
              console.log("Cancel Booking Response:", response);
              if (!response.error) {
                await fetchBookings();
                Alert.alert('Success', 'Booking cancelled successfully');
              } else {
                throw new Error(response?.message || 'Failed to cancel booking');
              }
            } catch (error) {
              console.error('Error cancelling booking:', error);
              Alert.alert('Error', 'Failed to cancel booking');
            } finally {
              setCancellingBooking(null);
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
    console.log('Rendering booking item:', item);
    const statusInfo = getStatusInfo(item.status);
    const isExpanded = expandedBookings.has(item.id);
    const isCancelling = cancellingBooking === item.id;
    const currentStatus = item.status || 'REQUESTED';

    // Check if all test items have the same status
    const hasMultipleStatuses = item.test_items && item.test_items.length > 0 && 
      new Set(item.test_items.map(test => test.status)).size > 1;
    
    // Show main status badge if: no test items, only one test item, or all test items have same status
    const shouldShowMainStatus = !item.test_items || item.test_items.length === 0 || !hasMultipleStatuses;

    return (
      <View style={styles.bookingCard}>
        <TouchableOpacity
          style={styles.bookingHeader}
          onPress={() => toggleBookingExpansion(item.id)}
        >
          <View style={styles.bookingMainInfo}>
            <View style={styles.bookingCodeContainer}>
              <TestTube size={16} color={THEME.primary} />
              <Text style={styles.bookingCode}>{item.booking_code}</Text>
            </View>
            
            {shouldShowMainStatus ? (
              <View style={styles.statusContainer}>
                <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                  <Text style={[styles.statusText, { color: statusInfo.color }]}>
                    {statusInfo.label}
                  </Text>
                </View>
                {(() => {
                  // Find the first rejected test item with a rejection reason
                  const rejectedTest = item.test_items?.find(test => 
                    test.status === 'LAB_REJECTED' && test.rejection_reason && test.rejection_reason.trim() !== ''
                  );
                  if (rejectedTest) {
                    return (
                      <Text style={styles.mainRejectionText} numberOfLines={1}>
                        {rejectedTest.rejection_reason}
                      </Text>
                    );
                  }
                  return null;
                })()}
              </View>
            ) : hasMultipleStatuses && (
              <View style={styles.statusContainer}>
                <View style={[styles.statusBadge, { backgroundColor: '#F3F4F6' }]}>
                  <Text style={[styles.statusText, { color: '#6B7280' }]}>
                    Mixed Status
                  </Text>
                </View>
              </View>
            )}
          </View>

        <View style={styles.bookingSecondaryInfo}>
  <View style={styles.providerInfo}>
    <Text style={styles.providerName}>
      {item.provider_name ?? `${item.provider_type} Provider #${item.provider_id}`}
    </Text>

    <View style={styles.indicatorsRow}>
      {/* Reports Indicator - Only count reports from TEST_COMPLETED tests */}
      {(() => {
        const completedTestsWithReports = item.test_items?.filter(test => 
          test.status === 'TEST_COMPLETED' && test.uploaded_reports && test.uploaded_reports.length > 0
        ) || [];
        const completedReportsCount = completedTestsWithReports.reduce(
          (count, test) => count + (test.uploaded_reports?.length || 0), 0
        );
        
        return completedReportsCount > 0 ? (
          <View style={styles.reportsIndicator}>
            <FileText size={12} color={THEME.success} />
            <Text style={styles.reportsIndicatorText}>
              {completedReportsCount} report{completedReportsCount > 1 ? 's' : ''}
            </Text>
          </View>
        ) : null;
      })()}

      {/* Refund Indicator */}
      {item.refund_summary?.has_refunds && (
        <View style={styles.refundIndicator}>
          <RefreshCw size={12} color={THEME.warning} />
          <Text style={styles.refundIndicatorText}>
            {formatCurrency(item.refund_summary.total_refund_amount)} refunded
          </Text>
        </View>
      )}
    </View>
  </View>

  <Text style={styles.totalAmount}>
    {formatCurrency(Number(item.total_amount ?? 0))}
  </Text>
</View>


          <View style={styles.bookingMetaInfo}>
            <View style={styles.metaItemsContainer}>
              <View style={styles.metaItem}>
                <Calendar size={12} color={THEME.muted} />
                <Text style={styles.metaText}>{formatDate(item.created_at)}</Text>
              </View>
              <View style={styles.metaItem}>
                <Clock size={12} color={THEME.muted} />
                <Text style={styles.metaText}>
                  {item.appointment_date ? formatDate(item.appointment_date) : formatTime(item.created_at)}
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
            {/* Appointment Details */}
            <View style={styles.testsSection}>
              <Text style={styles.sectionTitle}>Appointment Details</Text>
              <View style={styles.testItem}>
                <View style={styles.testIcon}>
                  <Calendar size={14} color={THEME.primary} />
                </View>
                <View style={styles.testInfo}>
                  <Text style={styles.testName}>
                    {item.appointment_date ? formatDate(item.appointment_date) : 'No appointment date'}
                  </Text>
                  <Text style={styles.testCode}>
                    {item.appointment_slot ? `Time: ${formatAppointmentSlot(item.appointment_slot)}` : 'No time slot'}
                  </Text>
                </View>
                <View style={styles.testPricing}>
                  <Text style={styles.testQuantity}>{item.booking_type.replace('_', ' ')}</Text>
                </View>
              </View>
            </View>

            {/* Lab Tests Section - only show if test_items exist */}
            {item.test_items && item.test_items.length > 0 && (
              <View style={styles.testsSection}>
                <Text style={styles.sectionTitle}>Lab Tests ({item.test_items.length})</Text>
                {item.test_items.map((test: TestItem, index: number) => {
                  const gstAmounts = calculateGSTAmounts(test.price, test.gst_percentage);
                  return (
                    <View key={index} style={styles.testItem}>
                      <View style={styles.testIcon}>
                        <Text style={styles.iconEmoji}>{getIconForCategory(test.test_category)}</Text>
                      </View>
                      <View style={styles.testInfo}>
                        <Text style={styles.testName}>{test.test_name}</Text>
                        <Text style={styles.testCode}>Category: {test.test_category}</Text>
                        <View style={styles.testStatusContainer}>
                          <Text style={styles.testCode}>Status: </Text>
                          <View style={[styles.testStatusBadge, { backgroundColor: getStatusInfo(test.status).bgColor }]}>
                            <Text style={[styles.testStatusText, { color: getStatusInfo(test.status).color }]}>
                              {getStatusInfo(test.status).label}
                            </Text>
                          </View>
                        </View>
                        {test.status === 'LAB_REJECTED' && test.rejection_reason && test.rejection_reason.trim() !== '' && (
                          <View style={styles.testRejectionContainer}>
                            <Text style={styles.testRejectionLabel}>Rejection Reason:</Text>
                            <Text style={styles.testRejectionText}>{test.rejection_reason}</Text>
                          </View>
                        )}
                        <View style={styles.gstBreakdown}>
                          <Text style={styles.gstText}>Base: {formatCurrency(gstAmounts.baseAmount)}</Text>
                          <Text style={styles.gstText}>GST ({test.gst_percentage}%): {formatCurrency(gstAmounts.gstAmount)}</Text>
                        </View>
                        
                        {/* Reports Section - Only show for TEST_COMPLETED status */}
                        {test.status === 'TEST_COMPLETED' && test.uploaded_reports && test.uploaded_reports.length > 0 && (
                          <View style={styles.reportsSection}>
                            <Text style={styles.reportsTitle}>
                              📋 Reports ({test.uploaded_reports.length})
                            </Text>
                            {test.uploaded_reports.map((report: UploadedReport, reportIndex: number) => (
                              <View key={reportIndex} style={styles.reportItem}>
                                <View style={styles.reportInfo}>
                                  <View style={styles.reportIcon}>
                                    {getFileTypeIcon(report.mime_type)}
                                  </View>
                                  <View style={styles.reportDetails}>
                                    <Text style={styles.reportName} numberOfLines={1}>
                                      {report.original_filename || 'Unknown filename'}
                                    </Text>
                                    <Text style={styles.reportType}>
                                      {getFileTypeLabel(report.mime_type)} • {formatDate(report.uploaded_at)}
                                    </Text>
                                  </View>
                                </View>
                                <View style={styles.reportActions}>
                                  <TouchableOpacity
                                    style={styles.reportActionButton}
                                    onPress={() => viewReport(report)}
                                  >
                                    <Eye size={14} color={THEME.primary} />
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={styles.reportActionButton}
                                    onPress={() => downloadReport(report)}
                                  >
                                    <Download size={14} color={THEME.success} />
                                  </TouchableOpacity>
                                  
                                </View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                      <View style={styles.testPricing}>
                        <Text style={styles.testPrice}>{formatCurrency(gstAmounts.totalAmount)}</Text>
                      </View>
                    </View>
                  );
                })}
                
                {/* Billing Summary */}
                {(() => {
                  const bookingTotal = calculateBookingTotal(item.test_items);
                  return (
                    <View style={styles.billingSummary}>
                      <View style={styles.billingRow}>
                        <Text style={styles.billingLabel}>Subtotal:</Text>
                        <Text style={styles.billingValue}>₹{bookingTotal.baseTotal.toFixed(2)}</Text>
                      </View>
                      <View style={styles.billingRow}>
                        <Text style={styles.billingLabel}>Total GST:</Text>
                        <Text style={styles.billingValue}>₹{bookingTotal.gstTotal.toFixed(2)}</Text>
                      </View>
                      <View style={[styles.billingRow, styles.billingTotal]}>
                        <Text style={styles.billingTotalLabel}>Grand Total:</Text>
                        <Text style={styles.billingTotalValue}>₹{bookingTotal.grandTotal.toFixed(2)}</Text>
                      </View>
                    </View>
                  );
                })()}
              </View>
            )}

            {/* Address Section */}
            {(item.booking_address || item.delivery_address) && (
              <View style={styles.addressSection}>
                <View style={styles.addressHeader}>
                  <MapPin size={14} color={THEME.muted} />
                  <Text style={styles.sectionTitle}>
                    {item.booking_type === 'HOME_COLLECTION' ? 'Collection Address' : 'Lab Address'}
                  </Text>
                </View>
                <Text style={styles.addressText}>
                  {item.booking_address || item.delivery_address}
                </Text>
                {item.door_number && (
                  <Text style={styles.addressDetails}>Door: {item.door_number}</Text>
                )}
                {item.landmark && (
                  <Text style={styles.addressDetails}>Landmark: {item.landmark}</Text>
                )}
              </View>
            )}

            {/* Contact Information */}
            <View style={styles.testsSection}>
              <Text style={styles.sectionTitle}>Patient Information</Text>
              <View style={styles.testItem}>
                <View style={styles.testInfo}>
                  <Text style={styles.testName}>{item.patient_name}</Text>
                  <Text style={styles.testCode}>Phone: {item.patient_phone}</Text>
                  {item.patient_email && (
                    <Text style={styles.testCode}>Email: {item.patient_email}</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Refund Summary Section */}
            {item.refund_summary && renderRefundSummary(item.refund_summary, item.payment_refunds)}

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
                  onPress={() => cancelBooking(item.id)}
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
      <TestTube size={64} color={THEME.muted} />
      <Text style={styles.emptyTitle}>No lab test bookings found</Text>
      <Text style={styles.emptySubtitle}>
        {`No bookings with ${getStatusInfo(selectedStatus).label.toLowerCase()} status`}
      </Text>
      <TouchableOpacity
        style={styles.emptyAction}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.emptyActionText}>Start Booking</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading your booking history...</Text>
        </View>
        <LabTestsFooter activeTab="history" />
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

      {filteredBookings.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={filteredBookings}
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
              <Text style={styles.modalTitle}>Booking Details</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowDetailsModal(false)}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Booking Information</Text>
                <Text style={styles.modalItem}>Booking Code: {selectedBooking.booking_code}</Text>
                <View style={styles.modalStatusRow}>
                  <Text style={styles.modalItem}>Status: </Text>
                  {(() => {
                    const hasMultipleStatuses = selectedBooking.test_items && selectedBooking.test_items.length > 0 && 
                      new Set(selectedBooking.test_items.map(test => test.status)).size > 1;
                    
                    if (hasMultipleStatuses) {
                      return (
                        <View style={[styles.testStatusBadge, { backgroundColor: '#F3F4F6' }]}>
                          <Text style={[styles.testStatusText, { color: '#6B7280' }]}>
                            Mixed Status (see individual tests below)
                          </Text>
                        </View>
                      );
                    } else {
                      const statusInfo = getStatusInfo(selectedBooking.status || 'REQUESTED');
                      return (
                        <View style={[styles.testStatusBadge, { backgroundColor: statusInfo.bgColor }]}>
                          <Text style={[styles.testStatusText, { color: statusInfo.color }]}>
                            {statusInfo.label}
                          </Text>
                        </View>
                      );
                    }
                  })()}
                </View>
                <Text style={styles.modalItem}>
                  Provider: {selectedBooking.provider_name || `${selectedBooking.provider_type} Provider #${selectedBooking.provider_id}`}
                </Text>
                <Text style={styles.modalItem}>
                  Total Amount: ₹{parseFloat(selectedBooking.total_amount).toFixed(2)}
                </Text>
                <Text style={styles.modalItem}>
                  Booking Date: {formatDate(selectedBooking.created_at)}
                </Text>
                <Text style={styles.modalItem}>
                  Booking Type: {selectedBooking.booking_type.replace('_', ' ')}
                </Text>
                {selectedBooking.appointment_date && (
                  <Text style={styles.modalItem}>
                    Appointment: {formatDate(selectedBooking.appointment_date)} at {formatAppointmentSlot(selectedBooking.appointment_slot)}
                  </Text>
                )}
              </View>

              {/* Patient Information */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Patient Information</Text>
                <Text style={styles.modalItem}>Name: {selectedBooking.patient_name}</Text>
                <Text style={styles.modalItem}>Phone: {selectedBooking.patient_phone}</Text>
                {selectedBooking.patient_email && (
                  <Text style={styles.modalItem}>Email: {selectedBooking.patient_email}</Text>
                )}
              </View>

              {/* Lab Tests - only show if test_items exist */}
              {selectedBooking.test_items && selectedBooking.test_items.length > 0 && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Lab Tests</Text>
                  {selectedBooking.test_items.map((test: TestItem, index: number) => {
                    const gstAmounts = calculateGSTAmounts(test.price, test.gst_percentage);
                    return (
                      <View key={index} style={styles.modalTestItem}>
                        <Text style={styles.modalTestName}>
                          {getIconForCategory(test.test_category)} {test.test_name}
                        </Text>
                        <View style={styles.modalTestStatusRow}>
                          <Text style={styles.modalTestDetails}>Category: {test.test_category}</Text>
                          <View style={styles.modalTestStatusContainer}>
                            <Text style={styles.modalTestDetails}>Status: </Text>
                            <View style={[styles.testStatusBadge, { backgroundColor: getStatusInfo(test.status).bgColor }]}>
                              <Text style={[styles.testStatusText, { color: getStatusInfo(test.status).color }]}>
                                {getStatusInfo(test.status).label}
                              </Text>
                            </View>
                          </View>
                        </View>
                        {test.status === 'LAB_REJECTED' && test.rejection_reason && test.rejection_reason.trim() !== '' && (
                          <View style={[styles.testRejectionContainer, { marginTop: 4, marginBottom: 4 }]}>
                            <Text style={styles.testRejectionLabel}>Rejection Reason:</Text>
                            <Text style={styles.testRejectionText}>{test.rejection_reason}</Text>
                          </View>
                        )}
                        <Text style={styles.modalTestDetails}>
                          Base Price: ₹{gstAmounts.baseAmount.toFixed(2)} • GST ({test.gst_percentage}%): ₹{gstAmounts.gstAmount.toFixed(2)} • Total: ₹{gstAmounts.totalAmount.toFixed(2)}
                        </Text>
                        
                        {/* Reports Section in Modal - Only show for TEST_COMPLETED status */}
                        {test.status === 'TEST_COMPLETED' && test.uploaded_reports && test.uploaded_reports.length > 0 && (
                          <View style={styles.modalReportsSection}>
                            <Text style={styles.modalReportsTitle}>
                              📋 Reports ({test.uploaded_reports.length})
                            </Text>
                            {test.uploaded_reports.map((report: UploadedReport, reportIndex: number) => (
                              <View key={reportIndex} style={styles.modalReportItem}>
                                <View style={styles.reportInfo}>
                                  <View style={styles.reportIcon}>
                                    {getFileTypeIcon(report.mime_type)}
                                  </View>
                                  <View style={styles.reportDetails}>
                                    <Text style={styles.modalReportName} numberOfLines={1}>
                                      {report.original_filename || 'Unknown filename'}
                                    </Text>
                                    <Text style={styles.modalReportType}>
                                      {getFileTypeLabel(report.mime_type)} • {formatDate(report.uploaded_at)}
                                    </Text>
                                  </View>
                                </View>
                                <View style={styles.reportActions}>
                                  <TouchableOpacity
                                    style={styles.modalReportActionButton}
                                    onPress={() => viewReport(report)}
                                  >
                                    <Eye size={16} color={THEME.primary} />
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={styles.modalReportActionButton}
                                    onPress={() => downloadReport(report)}
                                  >
                                    <Download size={16} color={THEME.success} />
                                  </TouchableOpacity>
                                  
                                </View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })}
                  
                  {/* Billing Summary in Modal */}
                  {(() => {
                    const bookingTotal = calculateBookingTotal(selectedBooking.test_items);
                    return (
                      <View style={styles.billingSummary}>
                        <View style={styles.billingRow}>
                          <Text style={styles.billingLabel}>Subtotal:</Text>
                          <Text style={styles.billingValue}>₹{bookingTotal.baseTotal.toFixed(2)}</Text>
                        </View>
                        <View style={styles.billingRow}>
                          <Text style={styles.billingLabel}>Total GST:</Text>
                          <Text style={styles.billingValue}>₹{bookingTotal.gstTotal.toFixed(2)}</Text>
                        </View>
                        <View style={[styles.billingRow, styles.billingTotal]}>
                          <Text style={styles.billingTotalLabel}>Grand Total:</Text>
                          <Text style={styles.billingTotalValue}>₹{bookingTotal.grandTotal.toFixed(2)}</Text>
                        </View>
                      </View>
                    );
                  })()}
                </View>
              )}

              {/* Address Section */}
              {(selectedBooking.booking_address || selectedBooking.delivery_address) && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>
                    {selectedBooking.booking_type === 'HOME_COLLECTION' ? 'Collection Address' : 'Lab Address'}
                  </Text>
                  <Text style={styles.modalItem}>
                    {selectedBooking.booking_address || selectedBooking.delivery_address}
                  </Text>
                  {selectedBooking.door_number && (
                    <Text style={styles.modalItem}>Door: {selectedBooking.door_number}</Text>
                  )}
                  {selectedBooking.landmark && (
                    <Text style={styles.modalItem}>Landmark: {selectedBooking.landmark}</Text>
                  )}
                </View>
              )}

              {/* Refund Summary in Modal */}
              {selectedBooking.refund_summary && (
                <View style={styles.modalSection}>
                  {renderRefundSummary(selectedBooking.refund_summary, selectedBooking.payment_refunds)}
                </View>
              )}

              {(() => {
                // Find all rejected test items with rejection reasons
                const rejectedTests = selectedBooking.test_items?.filter(test => 
                  test.status === 'LAB_REJECTED' && test.rejection_reason && test.rejection_reason.trim() !== ''
                ) || [];
                
                if (rejectedTests.length > 0) {
                  return (
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Rejection Reasons</Text>
                      {rejectedTests.map((test, index) => (
                        <View key={index} style={{ marginBottom: 8 }}>
                          <Text style={[styles.modalItem, { fontWeight: '600', marginBottom: 4 }]}>
                            {test.test_name}:
                          </Text>
                          <Text style={styles.modalItem}>{test.rejection_reason}</Text>
                        </View>
                      ))}
                    </View>
                  );
                }
                return null;
              })()}
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      <LabTestsFooter activeTab="history" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  backButtonText: {
    fontSize: 20,
    color: THEME.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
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
  bookingSecondaryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  providerName: {
    fontSize: 14,
    color: THEME.muted,
    flex: 1,
  },
  providerInfo: {
    flex: 1,
  },
  indicatorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  reportsIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  reportsIndicatorText: {
    fontSize: 10,
    color: THEME.success,
    marginLeft: 4,
    fontWeight: '500',
  },
  refundIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  refundIndicatorText: {
    fontSize: 10,
    color: THEME.warning,
    marginLeft: 4,
    fontWeight: '500',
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
  testsSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  testItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  testIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconEmoji: {
    fontSize: 16,
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  testCode: {
    fontSize: 12,
    color: THEME.muted,
  },
  testStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  testStatusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  testStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  testPricing: {
    alignItems: 'flex-end',
  },
  testQuantity: {
    fontSize: 12,
    color: THEME.muted,
  },
  testPrice: {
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
  modalTestItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTestName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalTestDetails: {
    fontSize: 12,
    color: THEME.muted,
  },
  modalTestStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTestStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gstBreakdown: {
    marginTop: 4,
  },
  gstText: {
    fontSize: 11,
    color: THEME.muted,
    fontStyle: 'italic',
  },
  billingSummary: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  billingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  billingLabel: {
    fontSize: 14,
    color: THEME.muted,
  },
  billingValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  billingTotal: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 8,
    marginTop: 4,
  },
  billingTotalLabel: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '600',
  },
  billingTotalValue: {
    fontSize: 16,
    color: THEME.primary,
    fontWeight: '700',
  },
  testRejectionContainer: {
    marginTop: 6,
    backgroundColor: '#FEE2E2',
    padding: 8,
    borderRadius: 6,
  },
  testRejectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 2,
  },
  testRejectionText: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 16,
  },
  mainRejectionText: {
    fontSize: 11,
    color: '#DC2626',
    marginTop: 2,
    fontStyle: 'italic',
  },
  // Reports Section Styles
  reportsSection: {
    marginTop: 8,
    backgroundColor: '#F8F9FA',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  reportsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 8,
  },
  reportItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  reportInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  reportIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  reportDetails: {
    flex: 1,
  },
  reportName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#212529',
    marginBottom: 2,
  },
  reportType: {
    fontSize: 10,
    color: '#6C757D',
  },
  reportActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reportActionButton: {
    padding: 6,
    marginLeft: 4,
    borderRadius: 4,
    backgroundColor: '#F8F9FA',
  },
  // Modal Reports Section Styles
  modalReportsSection: {
    marginTop: 8,
    backgroundColor: '#F8F9FA',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  modalReportsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 8,
  },
  modalReportItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  modalReportName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#212529',
    marginBottom: 2,
  },
  modalReportType: {
    fontSize: 12,
    color: '#6C757D',
  },
  modalReportActionButton: {
    padding: 8,
    marginLeft: 6,
    borderRadius: 6,
    backgroundColor: '#F8F9FA',
  },
  // Refund Section Styles
  refundSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginTop: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  refundSummaryCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  refundSummaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refundSummaryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  refundTotalAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.success,
  },
  refundStats: {
    flexDirection: 'row',
    gap: 8,
  },
  refundStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refundStatText: {
    fontSize: 12,
    fontWeight: '500',
  },
  refundDetailsList: {
    marginTop: 8,
  },
  refundDetailsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  refundItem: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: THEME.success,
  },
  refundItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refundCodeContainer: {
    flex: 1,
  },
  refundCode: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    fontFamily: 'monospace',
  },
  refundStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 3,
  },
  refundStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  refundItemDetails: {
    gap: 2,
  },
  refundAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.success,
    marginBottom: 4,
  },
  refundReason: {
    fontSize: 12,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  refundDate: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  refundMode: {
    fontSize: 11,
    color: '#6B7280',
  },
  refundFailureReason: {
    fontSize: 11,
    color: THEME.error,
    marginTop: 4,
    fontStyle: 'italic',
  },
});
