import React, { useState } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
} from 'react-native';
import { ArrowLeft, Calendar, Clock, CheckCircle } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native'; // ADD THIS IMPORT
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'; // ADD THIS IMPORT
import { RootStackParamList } from './Dashboard'; // ADD THIS IMPORT

type NavProp = NativeStackNavigationProp<RootStackParamList>; // ADD THIS TYPE

type NotificationType = {
    id: string;
    title: string;
    message: string;
    type: 'appointment' | 'medicine' | 'stock';
    date: string;
    priority: 'high' | 'medium' | 'low';
    isRead: boolean;
};

const Notifications: React.FC = () => {
    const navigation = useNavigation<NavProp>(); // ADD THIS HOOK
    const [notifications, setNotifications] = useState<NotificationType[]>([
        {
            id: '1',
            title: 'Upcoming Appointment',
            message: 'You have an appointment with Dr. Anil Reddy today at 4:00 PM',
            type: 'appointment',
            date: '16 Jan',
            priority: 'high',
            isRead: false,
        },
        {
            id: '2',
            title: 'Medicine Reminder',
            message: 'Time to take your Aspirin 75mg - After breakfast',
            type: 'medicine',
            date: '16 Jan',
            priority: 'medium',
            isRead: false,
        },
        {
            id: '3',
            title: 'Medicine Stock Low',
            message: 'Your Metoprolol 50mg is running low. Only 3 tablets left.',
            type: 'stock',
            date: '14 Jan',
            priority: 'medium',
            isRead: false,
        },
    ]);

    const [selectedTab, setSelectedTab] = useState<'unread' | 'all'>('unread');

    const unreadCount = notifications.filter(n => !n.isRead).length;
    const allCount = notifications.length;

    const markAllAsRead = () => {
        setNotifications(prev =>
            prev.map(notification => ({ ...notification, isRead: true }))
        );
    };

    const handleNotificationPress = (id: string) => {
        setNotifications(prev =>
            prev.filter(notification => notification.id !== id)
        );
    };

    const getIconBackgroundColor = (type: string) => {
        switch (type) {
            case 'appointment':
                return '#E3F2FD';
            case 'medicine':
                return '#E8F5E9';
            case 'stock':
                return '#E8F5E9';
            default:
                return '#F5F5F5';
        }
    };

    const getIconColor = (type: string) => {
        switch (type) {
            case 'appointment':
                return '#2196F3';
            case 'medicine':
                return '#4CAF50';
            case 'stock':
                return '#4CAF50';
            default:
                return '#9E9E9E';
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'high':
                return '#FFEBEE';
            case 'medium':
                return '#FFF9C4';
            case 'low':
                return '#E8F5E9';
            default:
                return '#F5F5F5';
        }
    };

    const getPriorityTextColor = (priority: string) => {
        switch (priority) {
            case 'high':
                return '#D32F2F';
            case 'medium':
                return '#F57C00';
            case 'low':
                return '#388E3C';
            default:
                return '#666666';
        }
    };

    const renderIcon = (type: string) => {
        const iconColor = getIconColor(type);
        const iconSize = 24;

        if (type === 'appointment') {
            return <Calendar size={iconSize} color={iconColor} />;
        }

        // Medicine pill icon (using a simple rounded rectangle representation)
        return (
            <View style={{ width: iconSize, height: iconSize, justifyContent: 'center', alignItems: 'center' }}>
                <View style={{
                    width: 20,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: iconColor,
                    transform: [{ rotate: '-45deg' }]
                }} />
            </View>
        );
    };

    const displayedNotifications = selectedTab === 'unread'
        ? notifications.filter(n => !n.isRead)
        : notifications;

    return (
        <SafeAreaView style={styles.safe}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.navigate('Dashboard')} // NOW THIS WILL WORK
                >
                    <ArrowLeft size={24} color="#000000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Notifications</Text>
                <TouchableOpacity onPress={markAllAsRead}>
                    <Text style={styles.markAllRead}>Mark all read</Text>
                </TouchableOpacity>
            </View>

            {/* Tabs */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, selectedTab === 'unread' && styles.activeTab]}
                    onPress={() => setSelectedTab('unread')}
                >
                    <Text style={[styles.tabText, selectedTab === 'unread' && styles.activeTabText]}>
                        Unread ({unreadCount})
                    </Text>
                    {selectedTab === 'unread' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, selectedTab === 'all' && styles.activeTab]}
                    onPress={() => setSelectedTab('all')}
                >
                    <Text style={[styles.tabText, selectedTab === 'all' && styles.activeTabText]}>
                        All ({allCount})
                    </Text>
                    {selectedTab === 'all' && <View style={styles.tabIndicator} />}
                </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                {displayedNotifications.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.checkCircle}>
                            <CheckCircle size={80} color="#4CAF50" strokeWidth={2} />
                        </View>
                        <Text style={styles.emptyStateTitle}>All Caught Up!</Text>
                        <Text style={styles.emptyStateText}>
                            You have no unread notifications
                        </Text>
                    </View>
                ) : (
                    displayedNotifications.map((notification) => (
                        <TouchableOpacity
                            key={notification.id}
                            style={styles.notificationCard}
                            onPress={() => handleNotificationPress(notification.id)}
                        >
                            <View style={[styles.iconContainer, { backgroundColor: getIconBackgroundColor(notification.type) }]}>
                                {renderIcon(notification.type)}
                            </View>

                            <View style={styles.notificationContent}>
                                <View style={styles.notificationHeader}>
                                    <Text style={styles.notificationTitle}>{notification.title}</Text>
                                    <View style={styles.headerRight}>
                                        <View style={styles.alertIcon}>
                                            <Text style={styles.alertText}>!</Text>
                                        </View>
                                        {!notification.isRead && <View style={styles.unreadDot} />}
                                    </View>
                                </View>

                                <Text style={styles.notificationMessage}>{notification.message}</Text>

                                <View style={styles.notificationFooter}>
                                    <View style={styles.dateContainer}>
                                        <Clock size={14} color="#999999" />
                                        <Text style={styles.dateText}>{notification.date}</Text>
                                    </View>
                                    <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(notification.priority) }]}>
                                        <Text style={[styles.priorityText, { color: getPriorityTextColor(notification.priority) }]}>
                                            {notification.priority}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 16,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        marginTop: 40,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000000',
        flex: 1,
        textAlign: 'center',
    },
    markAllRead: {
        fontSize: 14,
        fontWeight: '600',
        color: '#000000',
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    tab: {
        flex: 1,
        paddingVertical: 16,
        alignItems: 'center',
        position: 'relative',
    },
    activeTab: {
        // Active tab styling handled by indicator
    },
    tabText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666666',
    },
    activeTabText: {
        color: '#000000',
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 3,
        backgroundColor: '#000000',
    },
    container: {
        flex: 1,
        backgroundColor: '#F8F8F8',
    },
    scrollContent: {
        padding: 16,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 100,
        paddingHorizontal: 40,
    },
    checkCircle: {
        marginBottom: 24,
    },
    emptyStateTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#000000',
        marginBottom: 8,
    },
    emptyStateText: {
        fontSize: 16,
        color: '#999999',
        textAlign: 'center',
    },
    notificationCard: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    notificationContent: {
        flex: 1,
    },
    notificationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 6,
    },
    notificationTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000000',
        flex: 1,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    alertIcon: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#FF5252',
        alignItems: 'center',
        justifyContent: 'center',
    },
    alertText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#FF5252',
        marginTop: -2,
    },
    unreadDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#2196F3',
    },
    notificationMessage: {
        fontSize: 14,
        color: '#666666',
        lineHeight: 20,
        marginBottom: 12,
    },
    notificationFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    dateText: {
        fontSize: 12,
        color: '#999999',
    },
    priorityBadge: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    priorityText: {
        fontSize: 12,
        fontWeight: '600',
    },
});

export default Notifications;