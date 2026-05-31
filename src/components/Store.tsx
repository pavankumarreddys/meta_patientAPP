// store.ts
import { createStore } from "redux";

type CartItem = {
  id: number;
  cart_id: number;
  medicine_inventory_id: number;
  quantity: number;
  unit_price: string;
  created_at: string;
  medicine_name: string;
  medicine_category: string;
  current_price: number;
  available_quantity: number;
  gst: string;
  item_total: string;
};

type Cart = {
  id: number;
  patient_id: number;
  provider_type: string;
  provider_id: number;
  status: string;
  created_at: string;
  updated_at: string;
  item_count: number;
  total_amount: string;
  providerName: string;
  items: CartItem[];
};

type UserProfile = {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
};

type State = {
  currentUserID: number | null;
  currentUser: any | null;
  authToken: string | null;
  patientId: string | null;
  selectedLanguage?: string | null;
  mainPatientId: string | null;
  hospitalId: string | null;
  isNewUser: boolean | null;
  profileCompleted: boolean | null;
  patientTimelineID?: string | null;
  currentUserType: 'main' | 'family' | null; 
  currentFamilyMember: any | null;
  dashboardCurrentUser: UserProfile | null;
  cartData: Cart[];
  cartItemCount: number;
  labTestsCartItemCount: number;
  bloodBankCartItemCount: number;
};

const initialData: State = {
  currentUserID: null,
  currentUser: null,
  authToken: null,
  patientId: null,
  selectedLanguage: null,
  mainPatientId: null,
  hospitalId: null,
  isNewUser: null,
  profileCompleted: null,
  patientTimelineID: null,
  currentUserType: null,
  currentFamilyMember: null,
  dashboardCurrentUser: null,
  cartData: [],
  cartItemCount: 0,
  labTestsCartItemCount: 0,
  bloodBankCartItemCount: 0,
};

interface Action {
  type: string;
  payload?: any;
}

function Reducer(state = initialData, action: Action): State {
  switch (action.type) {
    case "SET_CURRENT_USER":
      return {
        ...state,
        currentUser: action.payload,
        currentUserID: action.payload?.id ?? state.currentUserID,
      };

    case "SET_AUTH_TOKEN":
      return { ...state, authToken: action.payload ?? null };

    case "patientId":
      return { ...state, patientId: action.payload ?? null };

    case "CLEAR_USER":
      return { 
        ...state, 
        currentUser: null, 
        currentUserID: null, 
        authToken: null,
        patientId: null,
        mainPatientId: null,
        dashboardCurrentUser: null,
        currentUserType: null,
        currentFamilyMember: null,
        selectedLanguage: null,
        hospitalId: null,
        isNewUser: null,
        profileCompleted: null,
        patientTimelineID: null,
        cartData: [],
        cartItemCount: 0,
        labTestsCartItemCount: 0,
        bloodBankCartItemCount: 0,
      };

    case "SelectedLanguage":
      return {
        ...state,
        selectedLanguage: action.payload,
      };
    case "mainPatientId":
      return { ...state, mainPatientId: action.payload ?? null };
    case "hospitalId":
      return { ...state, hospitalId: action.payload ?? null };
    case "isNewUser":
      return { ...state, isNewUser: action.payload ?? null };
    case "profileCompleted":
      return { ...state, profileCompleted: action.payload ?? null };
    case "patientTimelineID":
      return { ...state, patientTimelineID: action.payload ?? null };
    case "currentUserType":
      return { ...state, currentUserType: action.payload ?? null };   
    case "currentFamilyMember":
      return { ...state, currentFamilyMember: action.payload ?? null }; 
    case "dashboardCurrentUser":
      return { ...state, dashboardCurrentUser: action.payload ?? null };
    case "SET_CART_DATA":
      return { 
        ...state, 
        cartData: action.payload ?? [], 
        cartItemCount: (action.payload || []).reduce((sum: number, cart: Cart) => sum + (cart.item_count || 0), 0)
      };
    case "CLEAR_CART_DATA":
      return { 
        ...state, 
        cartData: [], 
        cartItemCount: 0 
      };
    case "SET_LAB_TESTS_CART_COUNT":
      return { 
        ...state, 
        labTestsCartItemCount: action.payload ?? 0
      };
    case "CLEAR_LAB_TESTS_CART_COUNT":
      return { 
        ...state, 
        labTestsCartItemCount: 0 
      };
    case "SET_BLOOD_BANK_CART_COUNT":
      return { 
        ...state, 
        bloodBankCartItemCount: action.payload ?? 0
      };
    case "CLEAR_BLOOD_BANK_CART_COUNT":
      return { 
        ...state, 
        bloodBankCartItemCount: 0 
      };
    default:
      return state;
  }
}

const store = createStore(Reducer);
export default store;
export type RootState = State;