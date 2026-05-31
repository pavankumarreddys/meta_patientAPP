import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Clock, MapPin, Navigation, Calendar, Ambulance, Filter, X } from 'lucide-react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';
import { apiRequest } from '../Auth/Auth';

const { width } = Dimensions.get('window');

// Status filter options
type StatusFilter = 'all' | 'completed' | 'cancelled';

const STATUS_FILTERS: { value: StatusFilter; label: string; color: string }[] = [
  { value: 'all', label: 'All', color: '#6B7280' },
  { value: 'completed', label: 'Completed', color: '#059669' },
  { value: 'cancelled', label: 'Cancelled', color: '#DC2626' },
];

interface Booking {
  id: number;
  status: string;
  fromLatitude: string;
  fromLongitude: string;
  toLatitude: string;
  toLongitude: string;
  fromAddress: string;
  toAddress: string;
  requestedAt: string;
  acceptedAt: string | null;
  arrivedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  driverID: number | null;
  driverFirstName: string | null;
  driverLastName: string | null;
  driverMobile: string | null;
  ambulanceID: number | null;
  ambulanceNumber: string | null;
  ambulanceName: string | null;
  ownerUserID: number | null;
  ambulanceType: string | null;
}

const AmbulanceHistoryScreen = () => {
  const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>('all');

  // Fetch booking history on component mount
  useEffect(() => {
    fetchBookingHistory();
  }, []);

  const fetchBookingHistory = async () => {
    try {
      setLoading(true);
      const patientID = dashboardCurrentUser.id;
      
      console.log('Fetching booking history for patientID:', patientID);
      
      if (!patientID) {
        console.log('No patient ID available');
        setLoading(false);
        return;
      }

      const response: any = await apiRequest(
        `/ambulance/patient/history?patientID=${patientID}`,
      );

      console.log('Booking history API response:', response);

      if (response && response.bookings && Array.isArray(response.bookings)) {
        setBookings(response.bookings);
        setFilteredBookings(response.bookings);
        console.log(`✅ Loaded ${response.bookings.length} bookings`);
      } else {
        setBookings([]);
        setFilteredBookings([]);
        console.log('❌ No bookings found');
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching booking history:', error);
      setBookings([]);
      setFilteredBookings([]);
      setLoading(false);
    }
  };

  // Filter bookings based on selected status
  useEffect(() => {
    if (selectedFilter === 'all') {
      setFilteredBookings(bookings);
    } else if (selectedFilter === 'cancelled') {
      // Include all cancelled statuses
      const filtered = bookings.filter((booking) => {
        const status = booking.status.toLowerCase();
        return status === 'cancelled' || 
               status === 'cancelled_by_patient' || 
               status === 'cancelled_by_driver' ||
               status === 'expired';
      });
      setFilteredBookings(filtered);
    } else {
      const filtered = bookings.filter(
        (booking) => booking.status.toLowerCase() === selectedFilter.toLowerCase()
      );
      setFilteredBookings(filtered);
    }
  }, [selectedFilter, bookings]);

  // Handle filter selection
  const handleFilterPress = (filter: StatusFilter) => {
    setSelectedFilter(filter);
  };

  // Format date and time from ISO string
  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString);
    const dateStr = date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).split('/').reverse().join('-');
    const timeStr = date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return { date: dateStr, time: timeStr };
  };

  // Get status badge color and text
  const getStatusInfo = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return { color: '#D1FAE5', textColor: '#059669', text: 'Completed' };
      case 'searching':
        return { color: '#FEF3C7', textColor: '#D97706', text: 'Searching' };
      case 'accepted':
        return { color: '#DBEAFE', textColor: '#2563EB', text: 'Accepted' };
      case 'on_the_way':
        return { color: '#EDE9FE', textColor: '#8B5CF6', text: 'On The Way' };
      case 'in_progress':
        return { color: '#E0E7FF', textColor: '#6366F1', text: 'In Progress' };
      case 'expired':
        return { color: '#FEE2E2', textColor: '#DC2626', text: 'Expired' };
      case 'cancelled_by_patient':
        return { color: '#FEE2E2', textColor: '#DC2626', text: 'Cancelled by Me' };
      case 'cancelled_by_driver':
        return { color: '#FEE2E2', textColor: '#DC2626', text: 'Cancelled by Driver' };
      case 'cancelled':
        return { color: '#FEE2E2', textColor: '#DC2626', text: 'Cancelled' };
      default:
        return { color: '#F3F4F6', textColor: '#6B7280', text: status };
    }
  };

  const renderRideItem = ({ item }: { item: Booking }) => {
    const { date, time } = formatDateTime(item.requestedAt);
    const statusInfo = getStatusInfo(item.status);
    const driverName = item.driverFirstName && item.driverLastName 
      ? `${item.driverFirstName} ${item.driverLastName}` 
      : 'N/A';

    return (
      <View style={styles.rideCard}>
        {/* Header */}
        <View style={styles.rideHeader}>
          <View style={styles.dateContainer}>
            <Calendar size={16} color="#20D9B6" />
            <Text style={styles.dateText}>{date}</Text>
            <Text style={styles.timeText}>{time}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusInfo.color }]}>
            <Text style={[styles.statusText, { color: statusInfo.textColor }]}>
              {statusInfo.text}
            </Text>
          </View>
        </View>

        {/* Route */}
        <View style={styles.routeContainer}>
          <View style={styles.locationRow}>
            <View style={[styles.locationDot, { backgroundColor: '#20D9B6' }]} />
            <View style={styles.locationTextContainer}>
              <Text style={styles.locationLabel}>Pickup</Text>
              <Text style={styles.locationText}>{item.fromAddress}</Text>
            </View>
          </View>

          <View style={styles.routeLine} />

          <View style={styles.locationRow}>
            <View style={[styles.locationDot, { backgroundColor: '#EF4444' }]} />
            <View style={styles.locationTextContainer}>
              <Text style={styles.locationLabel}>Drop</Text>
              <Text style={styles.locationText}>{item.toAddress}</Text>
            </View>
          </View>
        </View>

        {/* Details - Only show if driver assigned */}
        {item.driverID && (
          <View style={styles.rideFooter}>
            <View style={styles.driverInfo}>
              <Ambulance size={16} color="#6B7280" />
              <Text style={styles.driverText}>
                {driverName} • {item.ambulanceNumber || 'N/A'}
              </Text>
            </View>
            {item.ambulanceType && (
              <View style={styles.typeBadge}>
                <Text style={styles.typeText}>{item.ambulanceType}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Clock size={32} color="#20D9B6" />
        <Text style={styles.headerTitle}>Ride History</Text>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollContent}
        >
          {STATUS_FILTERS.map((filter) => {
            const isSelected = selectedFilter === filter.value;
            
            // Calculate count for each filter
            let count = 0;
            if (filter.value === 'all') {
              count = bookings.length;
            } else if (filter.value === 'cancelled') {
              count = bookings.filter(b => {
                const status = b.status.toLowerCase();
                return status === 'cancelled' || 
                       status === 'cancelled_by_patient' || 
                       status === 'cancelled_by_driver' ||
                       status === 'expired';
              }).length;
            } else {
              count = bookings.filter(b => b.status.toLowerCase() === filter.value.toLowerCase()).length;
            }
            
            return (
              <TouchableOpacity
                key={filter.value}
                style={[
                  styles.filterChip,
                  isSelected && { backgroundColor: filter.color, borderColor: filter.color },
                ]}
                onPress={() => handleFilterPress(filter.value)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isSelected && styles.filterChipTextActive,
                  ]}
                >
                  {filter.label}
                </Text>
                {count > 0 && (
                  <View style={[styles.filterBadge, isSelected && styles.filterBadgeActive]}>
                    <Text style={[styles.filterBadgeText, isSelected && styles.filterBadgeTextActive]}>
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#20D9B6" />
          <Text style={[styles.emptyDescription, { marginTop: 16 }]}>
            Loading booking history...
          </Text>
        </View>
      ) : filteredBookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          {selectedFilter === 'all' ? (
            <>
              <Clock size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No Ride History</Text>
              <Text style={styles.emptyDescription}>
                Your completed ambulance rides will appear here
              </Text>
            </>
          ) : (
            <>
              <Filter size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No Results</Text>
              <Text style={styles.emptyDescription}>
                No bookings found with status "{STATUS_FILTERS.find(f => f.value === selectedFilter)?.label}"
              </Text>
            </>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredBookings}
          renderItem={renderRideItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 12,
  },
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterScrollContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterBadge: {
    marginLeft: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  filterBadgeTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 20,
  },
  rideCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  rideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 6,
  },
  timeText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  typeBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#20D9B6',
  },
  routeContainer: {
    marginBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
    marginRight: 12,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 2,
  },
  locationText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
  },
  routeLine: {
    width: 2,
    height: 20,
    backgroundColor: '#D1D5DB',
    marginLeft: 4,
    marginVertical: 4,
  },
  rideFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 6,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default AmbulanceHistoryScreen;
