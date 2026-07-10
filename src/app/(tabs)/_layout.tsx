import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#059669',
        tabBarInactiveTintColor: '#64748b',
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="operations" options={{ title: 'Direct' }} />
      <Tabs.Screen name="account-abstraction" options={{ title: '4337' }} />
    </Tabs>
  );
}
