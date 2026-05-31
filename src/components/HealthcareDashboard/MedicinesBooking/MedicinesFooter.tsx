import React, { useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector, useDispatch } from "react-redux";
import { Home, Clock, ShoppingCart } from "lucide-react-native";
import { updateCartInStore } from "../../Auth/Auth";

const COLORS = {
  primary: "#19b699",
  surface: "#FFFFFF",
  textTertiary: "#64748B",
  border: "#E2E8F0",
};

type RootState = {
  patientId: string | null;
  cartItemCount: number;
};

type MedicinesFooterProps = {
  activeTab?: "home" | "cart" | "history";
};

export default function MedicinesFooter({
  activeTab = "home",
}: MedicinesFooterProps) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const patientId = useSelector((s: RootState) => s.patientId);
  const cartItemCount = useSelector((s: RootState) => s.cartItemCount);

  // Update cart data in Redux store when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (patientId) {
        updateCartInStore(patientId, dispatch).catch((error) => {
          console.error("Failed to update cart in footer:", error);
        });
      }
    }, [patientId, dispatch]),
  );

  const handleNavigation = (tab: "home" | "cart" | "history") => {
    if (tab === "home") {
      navigation.navigate("Dashboard" as never);
    } else if (tab === "cart") {
      navigation.navigate("MedicinesCart" as never);
    } else if (tab === "history") {
      navigation.navigate("MedicinesHistory" as never);
    }
  };

  return (
    <View
      style={[
        styles.footer,
        {
          // Add bottom padding from safe area (home indicator / gesture bar)
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View style={styles.nav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNavigation("home")}
        >
          <View
            style={[
              styles.navIconContainer,
              activeTab === "home" && styles.navIconContainerActive,
            ]}
          >
            <Home
              size={22}
              color={activeTab === "home" ? "#FFFFFF" : COLORS.textTertiary}
            />
          </View>
          <Text
            style={[
              styles.navLabel,
              activeTab === "home" && styles.navLabelActive,
            ]}
          >
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNavigation("cart")}
        >
          <View
            style={[
              styles.navIconContainer,
              activeTab === "cart" && styles.navIconContainerActive,
            ]}
          >
            <ShoppingCart
              size={22}
              color={activeTab === "cart" ? "#FFFFFF" : COLORS.textTertiary}
            />
            {cartItemCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </Text>
              </View>
            )}
          </View>
          <Text
            style={[
              styles.navLabel,
              activeTab === "cart" && styles.navLabelActive,
            ]}
          >
            Cart
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNavigation("history")}
        >
          <View
            style={[
              styles.navIconContainer,
              activeTab === "history" && styles.navIconContainerActive,
            ]}
          >
            <Clock
              size={22}
              color={activeTab === "history" ? "#FFFFFF" : COLORS.textTertiary}
            />
          </View>
          <Text
            style={[
              styles.navLabel,
              activeTab === "history" && styles.navLabelActive,
            ]}
          >
            History
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
    // Removed extra shadow/elevation here — can keep if you like the look
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
      },
    }),
  },
  nav: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    height: 68,
    paddingHorizontal: 4,
  },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    paddingVertical: 6,
  },
  navIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
    backgroundColor: "transparent",
  },
  navIconContainerActive: {
    backgroundColor: COLORS.primary,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#ef4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
});
