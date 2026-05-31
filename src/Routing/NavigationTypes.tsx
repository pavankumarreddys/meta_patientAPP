// NavigationTypes.ts

// Minimal types used across navigation params
export interface Appointment {
  id?: string;
  doctorId?: string;
  hospitalId?: string;
  date?: string;
  time?: string;
}
export type RootStackParamList = {
  Splash: undefined;
  LanguageSelection: {
    fromSidebar?: boolean;
  };
  Login: undefined;
  Dashboard: undefined;

  ChooseSpecialization: undefined;
  FindDoctors: undefined;
  DoctorProfile: {
    doctorId: number;
    hospitalId: number;
    doctorName?: string;
    specializationName?: string;
  };
  SelectSlot: {
    doctorId: string;
    hospitalId: string;
    doctorName: string;
    specializationName: string;
    selectedDate?: string;
    slotData?: any;
    fromReschedule?: boolean;
    departmentID?: number;
    previousAppointmentData?: {
      doctorId: string;
      doctorName: string;
      specialization: string;
      hospitalId: string;
    };
  };
  ConfirmBooking: {
    doctorId: number;
    hospitalId: number;
    doctorName: string;
    specializationName: string;
    selectedDate: string;
    selectedTime: string;
    appointmentDate: string;
    appointmentFee: number;
    slotData?: any;
    fromTime?: string;
    toTime?: string;
    appointmentSlotId?: number;
    departmentID?: number;
    hospitalName?: string;
    doctorImage?: string;
    previousAppointmentData?: {
      doctorId: string;
      doctorName: string;
      specialization: string;
      hospitalId: string;
      departmentID?: number;
    };
    fromReschedule?: boolean;
  };
  AppointmentDetails: {
    doctorId: string;
    doctorName: string;
    specializationName: string;
    selectedDate: string;
    selectedTime: string;
    appointmentDate: string;
    appointmentFee: number;
  };
  BookingConfirmed: {
    bookingId?: string;
    doctorName?: string;
    specializationName?: string;
    appointmentDate?: string;
    selectedTime?: string;
    hospitalName?: string;
    appointmentFee?: number;
    patientName?: string;
    mobileNumber?: string;
  };

  MyAppointments: undefined;
  CancelAppointment: {
    appointmentId: string;
    doctorName: string;
    appointmentDate: string;
    appointmentTime: string;
    hospitalId?: string; 
    doctorId?: string; 
    specializationName?: string; 
  };

  Reports: undefined;
  MedicalHistory: undefined;
 Prescriptions: { 
    appointmentData?: Appointment;
    doctorId?: string;
    hospitalId?: string;
    appointmentId?: string;
  };
    PrescriptionDetails: undefined;
  IPDMedicineTrack: undefined;
  OPDMedicineTrack: undefined;
  Profile: undefined;
  HelpAndSupport: undefined;
  FamilyMembers:undefined;
  AddFamily:undefined;
  Notifications:undefined;
  Symptoms: undefined;
  Vitals: undefined;
  Tests: undefined;
  Medicines: undefined;
  MedicinesBooking: undefined;
  MedicinesBookingConfirmed: {
    pharmacyId?: string;
    pharmacyName?: string;
    medicineQuery?: string;
  };
  MedicinesHistory: undefined;
  MedicinesCart: undefined;
  LabTestsBooking: undefined;
  LabTestsCheckout: { cartData: any } | undefined;
  LabTestsBookingConfirmed: {
    bookingDetails?: {
      booking_code: string;
      total_amount: string;
      provider_name: string;
      provider_type: string;
      delivery_address: string;
      estimated_collection_date: string;
      items: Array<{
        test_name: string;
        test_code: string;
        quantity: number;
        unit_price: string;
      }>;
    };
  };
  LabTestsHistory: undefined;
  LabTestsCart: undefined;
  BloodBooking: undefined;
  BloodBankCheckout: { cartData: any } | undefined;
  BloodBankBookingConfirmed: {
    bookingDetails?: {
      booking_code: string;
      total_amount: string;
      provider_name: string;
      provider_type: string;
      delivery_address: string;
      estimated_collection_date: string;
      items: Array<{
        product_name: string;
        product_code: string;
        quantity: number;
        unit_price: string;
      }>;
    };
  };
  BloodBankHistory: undefined;
  BloodBankCart: undefined;
  DeliveryAddressManager: undefined;
  // Ambulance module with bottom tabs
  AmbulanceModule: {
    screen?: 'Location' | 'ActiveRide' | 'History' | 'Settings';
    params?: {
      selectedDestination?: {
        latitude: number;
        longitude: number;
        address: string;
        name: string;
      };
    };
  } | undefined;
  Ambulance: undefined;
  AmbulanceSearch: {
    bookingID: number;
    driversNotified: number;
    pickupLocation: {
      latitude: number;
      longitude: number;
      address: string;
    };
    destinationLocation: {
      latitude: number;
      longitude: number;
      address: string;
    };
  };
  SOSSearch: {
    bookingID?: number;
    pickupLocation?: {
      latitude: number;
      longitude: number;
      address: string;
    };
  };
  ProfileSetup: {
    patientData?: {
      pName?: string;
      firstName?: string;
      lastName?: string;
      dob?: string;
      gender?: number | string;
      email?: string;
      address?: string;
      city?: string;
      state?: string;
      pincode?: string;
      country?: string;
      relation?: string;
      age?: string;
    } | null;
    isNewUser?: boolean;
    hospitalId?: string;
    patientId?: string;
    isEdit?: boolean;
    relationDisabled?: boolean;
  } | undefined;
};