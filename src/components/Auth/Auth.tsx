
import AsyncStorage from '@react-native-async-storage/async-storage';
import { debounceApiCall } from '../../utils/apiDebounce';

const BASE_URL = 'http://43.205.232.252:3000/api/v1';
const BASE_URL_SOCKET = 'http://43.205.232.252:3000';


//test server

// const BASE_URL = 'http://192.168.0.5:3000/api/v1';
// const BASE_URL_SOCKET ='http://192.168.0.5:3000';
export { BASE_URL, BASE_URL_SOCKET };




// Generic API request function
export const apiRequest = async (endpoint: string, method: string = 'GET', body?: any) => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    // const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpbmZvIjp7ImlkIjo1NDAsImhJRCI6MTc4LCJncm91cCI6NDAwMX0sImlhdCI6MTc1OTIxOTQ3MiwiZXhwIjoxNzU5ODI0MjcyfQ.auwyisjEV-xLYG5SKmuvyH_laXtTI2wcY9WmHdqyFuU"
    
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = token;
    }

    const config: RequestInit = {
      method,
      headers,
    };

    if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      config.body = JSON.stringify(body);
    }
    console.log("AuthFetch", `${BASE_URL}${endpoint}`, config);
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    
    // Check if response is ok and content-type is JSON
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text();
      console.error('Non-JSON response:', text);
      throw new Error(`Expected JSON but got ${contentType}. Response: ${text.substring(0, 100)}...`);
    }
 
    const result = await response.json();
    console.log("fetchresponse", result);

    return result;
  } catch (error) {
    throw error;
  }
};

export const AuthPut = async (url: string, data: any, token?: string) => {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    // Use provided token or get from storage
    const authToken = token || await AsyncStorage.getItem('authToken');
    if (authToken) {
      headers['Authorization'] = authToken;
    }

    const config: RequestInit = {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    };

    const response = await fetch(`${BASE_URL}/${url}`, config);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    throw error;
  }
};

export const AuthPatch = async (url: string, data: any, token?: string) => {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    // Use provided token or get from storage
    const authToken = token || await AsyncStorage.getItem('authToken');
    if (authToken) {
      headers['Authorization'] = authToken;
    }

    const config: RequestInit = {
      method: 'PATCH',
      headers,
      body: JSON.stringify(data),
    };

    const response = await fetch(`${BASE_URL}/${url}`, config);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    throw error;
  }
};

// Add this function to your Auth.tsx file
export const AuthPost = async (url: string, data: any, token?: string) => {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    // Use provided token or get from storage
    const authToken = token || await AsyncStorage.getItem('authToken');
    if (authToken) {
      headers['Authorization'] = authToken;
    }

    const config: RequestInit = {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    };
    console.log("AuthPost", `${BASE_URL}/${url}`, config);
    const response = await fetch(`${BASE_URL}/${url}`, config);
  
    
    if (!response.ok) {
      const errorText = await response.json();
      console.log("errorText",errorText)
      // console.log("errorTextresponse",errorText.error)
      throw new Error(errorText?.errors?.[0]?.message || errorText?.message || errorText.error||"Something went wrong!");
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.log("AuthPost error", error);
    console.log(error,"authposterror")
    throw error;
  }
};

export const AuthDelete = async (url: string, data?: any, token?: string) => {
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    // Use provided token or get from storage
    const authToken = token || await AsyncStorage.getItem('authToken');
    if (authToken) {
      headers['Authorization'] = authToken;
    }

    const config: RequestInit = {
      method: 'DELETE',
      headers,
    };

    // Add body if data is provided
    if (data) {
      config.body = JSON.stringify(data);
    }

    console.log("AuthDelete", `${BASE_URL}/${url}`, config);
    const response = await fetch(`${BASE_URL}/${url}`, config);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    throw error;
  }
};

export const fetchPatientData = async (patientId: string) => {
  const key = `fetchPatientData_${patientId}`;
  
  return debounceApiCall(
    key,
    async (id: string) => {
      try {
        const endpoint = `/patient/getPatientDetailsById/${id}`;
        return await apiRequest(endpoint, 'GET');
      } catch (error) {
        throw error;
      }
    },
    [patientId],
    1000 // 1 second debounce
  );
};

// Auth-specific functions
export const loginUser = async (email: string, password: string) => {
  return apiRequest('/auth/login', 'POST', { email, password });
};

export const registerUser = async (userData: any) => {
  return apiRequest('/auth/register', 'POST', userData);
};

export const logoutUser = async () => {
  await AsyncStorage.removeItem('authToken');
  await AsyncStorage.removeItem('userData');
};

export const getCurrentUser = async () => {
  return apiRequest('/auth/me');
};

// Token management
export const storeAuthToken = async (token: string) => {
  await AsyncStorage.setItem('authToken', token);
};

export const getAuthToken = async (): Promise<string | null> => {
  return await AsyncStorage.getItem('authToken');
};

export const isAuthenticated = async (): Promise<boolean> => {
  const token = await getAuthToken();
  return !!token;
};

// Specific functions using the common apiRequest
export async function AuthFetch(url: string) {
  return apiRequest(url, 'GET');
}

// Cart API functions
export const getCartData = async (patientId: string | number) => {
  try {
    const endpoint = `/medicinesbooking/cart/patient/${patientId}`;
    const response = await apiRequest(endpoint, 'GET');
    return response;
  } catch (error) {
    console.error('Error fetching cart data:', error);
    throw error;
  }
};

export const updateCartInStore = async (patientId: string | number, dispatch: any) => {
  try {
    const cartResponse = await getCartData(patientId);
    if (cartResponse && cartResponse.carts) {
      dispatch({ type: 'SET_CART_DATA', payload: cartResponse.carts });
    } else {
      dispatch({ type: 'CLEAR_CART_DATA' });
    }
    return cartResponse;
  } catch (error) {
    console.error('Error updating cart in store:', error);
    dispatch({ type: 'CLEAR_CART_DATA' });
    throw error;
  }
};

// Lab Tests Cart API functions
export const getLabTestsCartData = async (patientId: string | number) => {
  try {
    
    const endpoint = `/labtestbooking/getcart/${patientId}`;
    const response = await apiRequest(endpoint, 'GET');
    console.log("usercartget",response)
    return response;
  } catch (error) {
    // console.error('Error fetching lab tests cart data:', error);
    throw error;
  }
};

export const updateLabTestsCartInStore = async (patientId: string | number, dispatch: any) => {
  try {
    const cartResponse = await getLabTestsCartData(patientId);
    
    // Calculate total items count from the cart response
    let totalItems = 0;
    if (cartResponse && cartResponse?.data?.items && Array.isArray(cartResponse.data.items)) {
      totalItems = cartResponse.data.items.reduce((sum: number, item: any) => {
        return sum + (item.quantity || 1);
      }, 0);
    }
    
    dispatch({ type: 'SET_LAB_TESTS_CART_COUNT', payload: totalItems });
    return cartResponse;
  } catch (error) {
    // console.error('Error updating lab tests cart in store:', error);
    dispatch({ type: 'CLEAR_LAB_TESTS_CART_COUNT' });
    throw error;
  }
};

// Blood Bank Cart API functions
export const getBloodBankCartData = async (patientId: string | number) => {
  try {
    const endpoint = `/bloodbankbooking/cart/${patientId}`;
    const response = await apiRequest(endpoint, 'GET');
    console.log("bloodbankcartgetgetBloodBankCartData", response);
    return response;
  } catch (error) {
    // console.error('Error fetching blood bank cart data:', error);
    throw error;
  }
};

export const updateBloodBankCartInStore = async (patientId: string | number, dispatch: any) => {
  try {
    const cartResponse = await getBloodBankCartData(patientId);
    
    // Calculate total items count from the cart response
    let totalItems = 0;
    if (cartResponse && cartResponse?.data?.items && Array.isArray(cartResponse.data.items)) {
      totalItems = cartResponse.data.items.reduce((sum: number, item: any) => {
        return sum + (item.quantity || 1);
      }, 0);
    }
    
    dispatch({ type: 'SET_BLOOD_BANK_CART_COUNT', payload: totalItems });
    return cartResponse;
  } catch (error) {
    // console.error('Error updating blood bank cart in store:', error);
    dispatch({ type: 'CLEAR_BLOOD_BANK_CART_COUNT' });
    throw error;
  }
};

// import axios from 'axios';

// const BASE_URL = 'http://192.168.0.21:3000';


// // Common error handling function
// const handleError = (err: any) => {
//     console.error('API Error:', err);
//   if (err?.response?.data?.message) { 
//     return { message: err.response.data.message, status: 'error' };
//   } else if (err?.response?.data?.error) {
//     return { message: err.response.data.error, status: 'error' };
//   }
//   return { message: 'Something went wrong', status: 'error' };
// };

// // Common API function
// interface ApiRequestParams {
//   url: string;
//   method?: string;
//   data?: any;
//   token?: string | null | undefined;
//   contentType?: string;
// }

// export async function apiRequest({ 
//   url, 
//   method = 'get', 
//   data = null, 
//   token = null as string | null | undefined, 
//   contentType = 'application/json' 
// }: ApiRequestParams) {
//   try {
//     const fullUrl =`${BASE_URL}/${url}`;
//     console.log("data",fullUrl)
//     const config = {
//       method,
//       url: fullUrl,
//       headers: {
//         ...(token && { Authorization: `Bearer ${token}` }),
//         ...(contentType && { 'Content-Type': contentType }),
//       },
//       ...(typeof data === 'object' && data !== null ? { data } : {}),
//     };

//     const response = await axios(config);
//     return { data: response.data, status: 'success' };
//   } catch (err) {
//     console.log('API Request login Error:', err);
//     return handleError(err);
//   }
// }

// // Specific functions using the common apiRequest
// export async function AuthFetch(url: string, token: string | null | undefined) {
//   return apiRequest({ url, method: 'get', token });
// }

// export async function AuthPost(url: string, body: any, token: string | null | undefined) {
//   return apiRequest({ url, method: 'post', data: body, token });
// }

// export async function AuthPut(url: string, body: any, token: string | null | undefined) {
//   return apiRequest({ url, method: 'put', data: body, token });
// }

// export async function UploadFiles(url: string, body: any, token: string | null | undefined) {
//   return apiRequest({ 
//     url, 
//     method: 'post', 
//     data: body, 
//     token, 
//     contentType: 'multipart/form-data' 
//   });
// }

// export async function UsePost(url: string, body: any) {
//   console.log("body",url, body)
//   return apiRequest({ url, method: 'post', data: body });
// }

// export async function authDelete(
//   url: string,
//   body: any,
//   token: string
// ) {
//   return apiRequest({ url, method: 'delete', data: body, token });
// }

