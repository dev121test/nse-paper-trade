import React, { useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TradingContext } from '../context/TradingContext';

export default function AccountScreen() {
  const { balance } = useContext(TradingContext);

  return (
    <View style={styles.centerPad}>
       <View style={styles.profileBox}>
          <Text style={styles.avatar}>👤</Text>
          <Text style={styles.balVal}>My Profile</Text>
          <Text style={styles.subText}>Paper Trading Account</Text>
       </View>

       <View style={styles.statsBox}>
          <Text style={styles.statsLabel}>Total Available Margin</Text>
          <Text style={styles.statsValue}>₹{balance.toLocaleString('en-IN', {maximumFractionDigits: 2})}</Text>
       </View>

       <View style={styles.disciplineBox}>
          <Text style={styles.disciplineTitle}>🔒 Trading Discipline Mode Active</Text>
          <Text style={styles.disciplineDesc}>
            To simulate real market psychology, the ability to reset your funds has been permanently disabled. 
            {"\n\n"}
            Every trade, loss, and profit is final. Your daily order ledger will automatically clear at the start of every new calendar day, but your capital balance remains continuous.
          </Text>
       </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerPad: { padding: 20, flex: 1 },
  profileBox: { alignItems: 'center', marginVertical: 30 },
  avatar: { fontSize: 50, marginBottom: 10 },
  balVal: { color: '#FFFFFF', fontSize: 22, fontWeight: 'bold' },
  subText: { color: '#8A92A6', fontSize: 14, marginTop: 4 },
  
  statsBox: { backgroundColor: '#1E222D', padding: 25, borderRadius: 12, borderWidth: 1, borderColor: '#2A2E39', alignItems: 'center', marginBottom: 30 },
  statsLabel: { color: '#8A92A6', fontSize: 13, fontWeight: '500', marginBottom: 8 },
  statsValue: { color: '#00B852', fontSize: 28, fontWeight: 'bold' },

  disciplineBox: { backgroundColor: '#2A1A1C', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#EB5B3C' },
  disciplineTitle: { color: '#EB5B3C', fontSize: 15, fontWeight: 'bold', marginBottom: 10 },
  disciplineDesc: { color: '#F8D7DA', fontSize: 13, lineHeight: 20, opacity: 0.9 }
});