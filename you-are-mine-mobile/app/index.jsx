import React from 'react';
import { useRouter, Redirect } from 'expo-router';
import { Platform } from 'react-native';
import { RoyalLoadingScreen } from '../components/common/RoyalLoadingScreen';

export default function AppEntryScreen() {
  const router = useRouter();

  if (Platform.OS === 'web') {
    return <Redirect href="/(tabs)/home" />;
  }

  const handleFinished = () => {
    router.replace('/(tabs)/home');
  };

  return (
    <RoyalLoadingScreen
      fullScreen={true}
      title="YOU ARE MINE"
      subtitle="DIGITAL INVITATIONS"
      message="Let's celebrate today and craft your bespoke royal invitation"
      onFinished={handleFinished}
    />
  );
}
