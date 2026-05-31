import React, { useEffect } from "react";
import { Provider } from "react-redux";
import { StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Routing from "./src/Routing/Routing";
import store from "./src/components/Store";
import { enableScreens } from "react-native-screens";
import { initSocket } from "./src/socket/socket";
import SocketBootstrap from "./src/socket/SocketBootstrap";

// must be called once, at module load okay test
enableScreens(true);
const App = () => {
  useEffect(() => {
    initSocket(); // ✅ connect once
  }, []);

  return (
    <SafeAreaProvider>
      <Provider store={store}>
        {/* 🔌 Socket lifecycle lives here */}
        <SocketBootstrap />
        <View style={styles.container}>
          <Routing />
          <Toast />
        </View>
      </Provider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default App;
