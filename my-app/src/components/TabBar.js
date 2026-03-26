import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';

export default function TabBar({ activeTab, setActiveTab }) {
  const NavItem = ({ name, iconText }) => (
    <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab(name)}>
      <Text style={[styles.navIconText, { color: activeTab === name ? '#FFFFFF' : '#7D8694' }]}>{iconText}</Text>
      <Text style={[styles.navLabel, { color: activeTab === name ? '#FFFFFF' : '#7D8694' }]}>{name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.tabBar}>
      <NavItem name="Watchlist" iconText="⭐" />
      <NavItem name="Option Chain" iconText="🔗" />
      <NavItem name="Positions" iconText="💼" />
      <NavItem name="Account" iconText="👤" />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: { flexDirection: 'row', height: 65, backgroundColor: '#1E222D', borderTopWidth: 1, borderTopColor: '#2A2E39', paddingBottom: 5 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navIconText: { fontSize: 20, marginBottom: 4 },
  navLabel: { fontSize: 10, fontWeight: '600' },
});