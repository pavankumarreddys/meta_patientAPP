// Footer.tsx
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView, 
  Platform,
  Modal,
  ScrollView,
  Animated
} from 'react-native';
import { Home, Calendar, FileText, ClipboardList, User } from 'lucide-react-native';
import { 
  User as UserIcon, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar as CalendarIcon,
  Globe, 
  HelpCircle, 
  LogOut, 
  Users, 
  Edit2, 
  CheckCircle,
  X
} from 'lucide-react-native';

type TabId = 'home' | 'appointments' | 'prescriptions' | 'reports' | 'profile';

const NAV_ITEMS: { id: TabId; label: string; Icon: any }[] = [
  { id: 'home',          label: 'Home',          Icon: Home },
  { id: 'appointments',  label: 'Appointments',  Icon: Calendar },
  { id: 'prescriptions', label: 'Prescriptions', Icon: FileText },
  { id: 'reports',       label: 'Reports',       Icon: ClipboardList },
  { id: 'profile',       label: 'Profile',       Icon: User },
];

const quickActions = [
  {
    icon: <Users color="#6366F1" size={18} />,
    label: "Family Members",
  },
  {
    icon: <Globe color="#34C759" size={18} />,
    label: "Language",
  },
  {
    icon: <HelpCircle color="#A259FF" size={18} />,
    label: "Help",
  },
  {
    icon: <LogOut color="#FF3B30" size={18} />,
    label: "Logout",
    highlight: true,
  },
];

const personalInfo = [
  {
    icon: <UserIcon color="#A3A7B7" size={18} />,
    label: "Full Name",
    value: "Not provided",
  },
  {
    icon: <Phone color="#A3A7B7" size={18} />,
    label: "Phone",
    value: "+91 9876543210",
  },
  {
    icon: <Mail color="#A3A7B7" size={18} />,
    label: "Email",
    value: "Not provided",
  },
  {
    icon: <MapPin color="#A3A7B7" size={18} />,
    label: "Address",
    value: "Not provided",
  },
  {
    icon: <CalendarIcon color="#A3A7B7" size={18} />,
    label: "Age",
    value: "Not provided",
  },
];

// Sidebar Component
const SideBar: React.FC<{ visible: boolean; onClose: () => void }> = ({ visible, onClose }) => {
  const slideAnim = React.useRef(new Animated.Value(280)).current;

  React.useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : 280,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.sidebarOverlay}>
        <TouchableOpacity 
          style={StyleSheet.absoluteFill} 
          activeOpacity={1} 
          onPress={onClose}
        />
        <Animated.View 
          style={[
            styles.sidebarContainer,
            { transform: [{ translateX: slideAnim }] }
          ]}
        >
          {/* Close Button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={20} color="#6B7280" />
          </TouchableOpacity>

          <ScrollView style={styles.sidebarContent} showsVerticalScrollIndicator={false}>
            {/* Profile Card */}
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <View style={styles.avatarContainer}>
                  <UserIcon color="#fff" size={28} />
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName}>Guest User</Text>
                  <Text style={styles.profilePhone}>+91 98765 43210</Text>
                  <View style={styles.verifiedBadge}>
                    <CheckCircle size={12} color="#34C759" />
                    <Text style={styles.verifiedText}>Verified</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity style={styles.editButton} activeOpacity={0.8}>
                <Edit2 size={16} color="#fff" />
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActionsCard}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.quickActionsList}>
                {quickActions.map((item, index) => (
                  <TouchableOpacity 
                    key={item.label} 
                    style={[
                      styles.quickActionItem,
                      item.highlight && styles.highlightedAction
                    ]}
                    activeOpacity={0.7}
                  >
                    <View style={styles.actionIconContainer}>
                      {item.icon}
                    </View>
                    <Text style={styles.actionLabel}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Personal Information */}
            <View style={styles.personalInfoCard}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
              <View style={styles.personalInfoList}>
                {personalInfo.map((item) => (
                  <View key={item.label} style={styles.infoItem}>
                    <View style={styles.infoIconContainer}>
                      {item.icon}
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>{item.label}</Text>
                      <Text style={styles.infoValue}>{item.value}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const Footer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const active = NAV_ITEMS.find(n => n.id === activeTab);

  const handleTabPress = (tabId: TabId) => {
    setActiveTab(tabId);
    if (tabId === 'profile') {
      setSidebarVisible(true);
    }
  };

  const handleCloseSidebar = () => {
    setSidebarVisible(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Main content placeholder */}
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.subtitle}>Navigate using the menu below</Text>
          <View style={styles.innerCard}>
            <Text style={styles.heading}>{active?.label}</Text>
            <Text style={styles.text}>You selected: {active?.label}</Text>
          </View>
        </View>
      </View>

      {/* Sidebar */}
      <SideBar visible={sidebarVisible} onClose={handleCloseSidebar} />

      {/* Footer nav */}
      <View style={styles.footer}>
        <View style={styles.nav}>
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => handleTabPress(id)}
                style={styles.navItem}
                activeOpacity={0.6}
              >
                <View style={[
                  styles.iconWrapper,
                  isActive && styles.activeIconWrapper
                ]}>
                  <Icon size={20} strokeWidth={2.5} color={isActive ? '#14b8a6' : '#6b7280'} />
                </View>
                <Text style={[styles.navLabel, { color: isActive ? '#14b8a6' : '#6b7280' }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.grabber} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  card: { maxWidth: 920, alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: '#1f2937', marginBottom: 6, textAlign: 'center' },
  subtitle: { color: '#4b5563', fontSize: 14, marginBottom: 14, textAlign: 'center' },
  innerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
    }),
  },
  heading: { fontSize: 18, fontWeight: '600', color: '#0f766e', marginBottom: 6 },
  text: { color: '#4b5563', fontSize: 14 },

  footer: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,
    backgroundColor: '#ffffff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e5e7eb',
    paddingBottom: 6,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: -2 } },
      android: { elevation: 12 },
    }),
  },
  nav: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', height: 60, paddingHorizontal: 8 },
  navItem: { minWidth: 64, alignItems: 'center', justifyContent: 'center' },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconWrapper: {
    backgroundColor: '#ccfbf1',
  },
  navLabel: { fontSize: 10, fontWeight: '600', marginTop: 2 },

  // Sidebar Styles
  sidebarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebarContainer: {
    width: 280,
    height: '100%',
    backgroundColor: '#F8FAFC',
    marginLeft: 'auto',
    paddingTop: 50,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: -4, height: 0 } },
      android: { elevation: 16 },
    }),
  },
  sidebarContent: {
    flex: 1,
    paddingHorizontal: 0,
  },
  closeButton: {
    position: 'absolute',
    top: 30,
    right: 12,
    zIndex: 10,
    padding: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
    }),
  },
  
  // Profile Card Styles
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    margin: 12,
    marginBottom: 16,
    padding: 16,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
    }),
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#667EEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontWeight: '600',
    fontSize: 16,
    color: '#111827',
    marginBottom: 2,
  },
  profilePhone: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F9ED',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 4,
  },
  verifiedText: {
    color: '#34C759',
    fontWeight: '500',
    fontSize: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#5ED6C0',
    borderRadius: 8,
    paddingVertical: 10,
    gap: 6,
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },

  // Quick Actions Styles
  quickActionsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    margin: 12,
    marginBottom: 16,
    padding: 16,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
    }),
  },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 15,
    color: '#111827',
    marginBottom: 12,
  },
  quickActionsList: {
    gap: 6,
  },
  quickActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 10,
    padding: 8,
  },
  highlightedAction: {
    backgroundColor: '#E6F9ED',
    paddingVertical: 10,
  },
  actionIconContainer: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontWeight: '500',
    fontSize: 14,
    color: '#111827',
  },

  // Personal Information Styles
  personalInfoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    margin: 12,
    marginBottom: 20,
    padding: 16,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
    }),
  },
  personalInfoList: {
    gap: 14,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconContainer: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    color: '#6B7280',
    fontWeight: '500',
    fontSize: 12,
  },
  infoValue: {
    color: '#111827',
    fontWeight: '600',
    fontSize: 14,
  },

  grabber: {
    height: 4,
    width: 100,
    alignSelf: 'center',
    borderRadius: 9999,
    backgroundColor: '#d1d5db',
    marginBottom: 4,
  },
});