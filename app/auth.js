// app/auth.js
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  useEffect(() => {
    const mode = params.mode;
    let targetRoute = '/login';

    if (mode === 'signUp') {
      targetRoute = '/register';
    } else if (mode === 'signIn') {
      targetRoute = '/login';
    }

    router.replace(targetRoute);
  }, [params.mode, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#faf9f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
