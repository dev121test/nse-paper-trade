import React, { useState, useContext } from 'react';
import { StyleSheet, Text, View, ActivityIndicator, SafeAreaView, StatusBar } from 'react-native';
import { TradingProvider, TradingContext } from './src/context/TradingContext';
import TabBar from './src/components/TabBar';
import OptionChainScreen from './src/screens/OptionChainScreen';
import PositionsScreen from './src/screens/PositionsScreen';
import AccountScreen from './src/screens/AccountScreen';

// Inner component to consume context
const MainApp = () => {
  const [activeTab, setActiveTab] = useState('Option Chain');
  const { balance, niftyPrice, loading } = useContext(TradingContext);

  if (loading) return <View style={styles.darkCenter}><ActivityIndicator color="#00B852" size="large" /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* GLOBAL HEADER */}
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.indexTitle}>NIFTY 50</Text>
          <Text style={styles.indexPrice}>{niftyPrice.toFixed(2)}</Text>
        </View>
        <View style={styles.balanceInfo}>
          <Text style={styles.balLabel}>Available Margin</Text>
          <Text style={styles.balVal}>₹{balance.toLocaleString('en-IN', {maximumFractionDigits: 2})}</Text>
        </View>
      </View>

      {/* SCREEN ROUTER */}
      <View style={{ flex: 1 }}>
        {activeTab === 'Option Chain' && <OptionChainScreen />}
        {activeTab === 'Positions' && <PositionsScreen />}
        {activeTab === 'Account' && <AccountScreen />}
        {activeTab === 'Watchlist' && <View style={styles.darkCenter}><Text style={{color: '#8A92A6'}}>Watchlist Bypassed.</Text></View>}
      </View>

      <TabBar activeTab={activeTab} setActiveTab={setActiveTab} />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <TradingProvider>
      <MainApp />
    </TradingProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#131722' },
  darkCenter: { flex: 1, backgroundColor: '#131722', justifyContent: 'center', alignItems: 'center' },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, backgroundColor: '#1E222D', borderBottomWidth: 1, borderBottomColor: '#2A2E39' },
  indexTitle: { color: '#8A92A6', fontSize: 13, fontWeight: '600' },
  indexPrice: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  balanceInfo: { alignItems: 'flex-end' },
  balLabel: { color: '#8A92A6', fontSize: 11, fontWeight: '500' },
  balVal: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginTop: 4 }
});