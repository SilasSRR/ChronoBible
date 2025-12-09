// app/_layout.js
import { Stack } from 'expo-router';
import React from 'react';
import Snackbar from '../components/Snackbar';
import { AuthProvider } from '../contexts/AuthContext';
import { LanguageProvider } from '../contexts/LanguageContext';
import { ThemeProvider } from '../contexts/ThemeContext';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="video/[day]"
                options={{ presentation: 'card' }}
              />
            </Stack>

            {/* global snackbar overlay */}
            <Snackbar />
          </>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
