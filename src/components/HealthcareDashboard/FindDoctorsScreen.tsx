import React, { useMemo, useState, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  StatusBar,
  ListRenderItemInfo,
} from 'react-native';
import { 
  Search, 
  ArrowLeft, 
  Stethoscope, 
  Baby, 
  Heart, 
  Brain, 
  Bone, 
  Shield, 
  User, 
  Ear, 
  Eye, 
  Smile,
  Activity,
  Wind,
  Calendar,
  FileText,
  BarChart3,
  UserCircle,
  Home,
  Plus,
  Droplets,
  Zap,
  TestTube,
  Syringe,
  Utensils,
  MessageCircle,
  Microscope
} from 'lucide-react-native';

type Spec = {
  id: string;
  name: string;
  icon: keyof typeof iconComponents;
  color: string;
};

const MAIN_SPECIALIZATIONS: Spec[] = [
  { id: 'general', name: 'General Physician', icon: 'Stethoscope', color: '#c7d2fe' },
  { id: 'pediatrician', name: 'Pediatrician', icon: 'Baby', color: '#bbf7d0' },
  { id: 'cardiologist', name: 'Cardiologist', icon: 'Heart', color: '#fecaca' },
  { id: 'neurologist', name: 'Neurologist', icon: 'Brain', color: '#d8b4fe' },
  { id: 'orthopedic', name: 'Orthopedic', icon: 'Bone', color: '#fed7aa' },
  { id: 'dermatologist', name: 'Dermatologist', icon: 'Shield', color: '#fecaca' },
  { id: 'gynecologist', name: 'Gynecologist', icon: 'User', color: '#fca5a5' },
  { id: 'ent', name: 'ENT Specialist', icon: 'Ear', color: '#fed7aa' },
  { id: 'ophthalmologist', name: 'Ophthalmologist', icon: 'Eye', color: '#a7f3d0' },
  { id: 'dentist', name: 'Dentist', icon: 'Smile', color: '#bfdbfe' },
  { id: 'psychiatrist', name: 'Psychiatrist', icon: 'Brain', color: '#d8b4fe' },
  { id: 'pulmonologist', name: 'Pulmonologist', icon: 'Wind', color: '#a7f3d0' },
];

const SPECIALIZATIONS: Spec[] = [
  { id: 'gastroenterologist', name: 'Gastroenterologist', icon: 'Plus', color: '#86efac' },
  { id: 'nephrologist', name: 'Nephrologist', icon: 'Droplets', color: '#7dd3fc' },
  { id: 'urologist', name: 'Urologist', icon: 'Activity', color: '#67e8f9' },
  { id: 'endocrinologist', name: 'Endocrinologist', icon: 'TestTube', color: '#fca5a5' },
  { id: 'rheumatologist', name: 'Rheumatologist', icon: 'User', color: '#fed7aa' },
  { id: 'oncologist', name: 'Oncologist', icon: 'Heart', color: '#fca5a5' },
  { id: 'hematologist', name: 'Hematologist', icon: 'TestTube', color: '#fca5a5' },
  { id: 'radiologist', name: 'Radiologist', icon: 'Zap', color: '#fde047' },
  { id: 'pathologist', name: 'Pathologist', icon: 'Microscope', color: '#d1d5db' },
  { id: 'anesthesiologist', name: 'Anesthesiologist', icon: 'Syringe', color: '#e5e7eb' },
  { id: 'physiotherapist', name: 'Physiotherapist', icon: 'Activity', color: '#86efac' },
  { id: 'dietitian', name: 'Dietitian', icon: 'Utensils', color: '#bef264' },
  { id: 'speech_therapist', name: 'Speech Therapist', icon: 'MessageCircle', color: '#bfdbfe' },
];

const iconComponents = {
  Stethoscope,
  Baby,
  Heart,
  Brain,
  Bone,
  Shield,
  User,
  Ear,
  Eye,
  Smile,
  Activity,
  Wind,
  Plus,
  Droplets,
  Zap,
  TestTube,
  Syringe,
  Utensils,
  MessageCircle,
  Microscope
};

function AllSpecializationsButton({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.allSpecializationsCard} onPress={onPress}>
      <View style={[styles.iconContainer, { backgroundColor: '#bfdbfe' }]}>
        <Search size={24} />
      </View>
      <Text style={styles.cardText}>All Specializations</Text>
    </TouchableOpacity>
  );
}

export default function FindDoctorsScreen() {
  const [search, setSearch] = useState('');
  const [showAllSpecializations, setShowAllSpecializations] = useState(false);

  const dataToShow: Spec[] = useMemo(
    () => (showAllSpecializations ? [...MAIN_SPECIALIZATIONS, ...SPECIALIZATIONS] : MAIN_SPECIALIZATIONS),
    [showAllSpecializations]
  );

  const filtered = useMemo(
    () => dataToShow.filter(s => s.name.toLowerCase().includes(search.toLowerCase())),
    [dataToShow, search]
  );

  const keyExtractor = useCallback((item: Spec) => item.id, []);

  const renderSpecializationCard = useCallback(
    ({ item }: ListRenderItemInfo<Spec>) => {
      const IconComponent = iconComponents[item.icon];
      return (
        <TouchableOpacity style={styles.card} onPress={() => { /* TODO: navigate */ }}>
          <View style={[styles.iconContainer, { backgroundColor: item.color }]}>
            {IconComponent ? <IconComponent size={24} /> : null}
          </View>
          <Text style={styles.cardText}>{item.name}</Text>
        </TouchableOpacity>
      );
    },
    []
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Search size={20} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search specializations..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Subtitle */}
      <Text style={styles.subtitle}>Select the medical specialization you need</Text>

      {/* Specializations Grid */}
      <FlatList
        data={search ? filtered : dataToShow}
        keyExtractor={keyExtractor}
        numColumns={3}
        contentContainerStyle={styles.gridContainer}
        showsVerticalScrollIndicator={false}
        renderItem={renderSpecializationCard}
        ListFooterComponent={
          !search && !showAllSpecializations
            ? <AllSpecializationsButton onPress={() => setShowAllSpecializations(true)} />
            : null
        }
      />

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Home size={24} />
          <Text style={[styles.navText, { color: '#06b6d4' }]}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <Calendar size={24} />
          <Text style={styles.navText}>Appointments</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <FileText size={24} />
          <Text style={styles.navText}>Prescriptions</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <BarChart3 size={24} />
          <Text style={styles.navText}>Reports</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem}>
          <UserCircle size={24} />
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb',
  },
  backButton: { marginRight: 16 },
  title: { fontSize: 20, fontWeight: '600', color: '#111827' },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginTop: 16,
    backgroundColor: '#f9fafb', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  searchIcon: { marginRight: 12 },
  searchInput: { flex: 1, fontSize: 16, color: '#111827' },
  subtitle: { fontSize: 14, color: '#6b7280', marginHorizontal: 16, marginTop: 20, marginBottom: 24 },
  gridContainer: { paddingHorizontal: 8, paddingBottom: 100 },
  card: { flex: 1, alignItems: 'center', marginHorizontal: 8, marginBottom: 24, maxWidth: '30%' },
  allSpecializationsCard: {
    alignItems: 'center', marginHorizontal: 8, marginBottom: 24, marginTop: 16,
    padding: 20, borderWidth: 2, borderColor: '#e5e7eb', borderStyle: 'dashed',
    borderRadius: 12, backgroundColor: '#fefefe',
  },
  iconContainer: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  cardText: { fontSize: 12, fontWeight: '600', color: '#374151', textAlign: 'center', lineHeight: 16 },
  bottomNav: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', backgroundColor: '#fff',
    paddingVertical: 8, paddingHorizontal: 16,
    borderTopWidth: 1, borderTopColor: '#e5e7eb', justifyContent: 'space-around',
  },
  navItem: { alignItems: 'center', paddingVertical: 4 },
  navText: { fontSize: 12, color: '#9ca3af', marginTop: 4, fontWeight: '500' },
});
