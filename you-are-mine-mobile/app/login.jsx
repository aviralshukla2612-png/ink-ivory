import React from 'react';
import { Redirect } from 'expo-router';

export default function LoginScreen() {
  // Direct access: No login gate needed. Browsing and editing is 100% open like the website.
  return <Redirect href="/(tabs)/home" />;
}
