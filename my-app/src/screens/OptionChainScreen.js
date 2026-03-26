import React, { useState, useContext } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { TradingContext } from '../context/TradingContext';
import { calcPremium } from '../utils/tradingEngine';
import OrderPadModal from '../components/OrderPadModal';

export default function OptionChainScreen() {
  const { niftyPrice } = useContext(TradingContext);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const currentAtm = Math.round(niftyPrice / 50) * 50;

  const openPad = (name, price, type, strike) => {
    setSelectedOpt({ name, price, type, strike });
    setModalVisible(true);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.optionTabHead}>
          <Text style={styles.otText}>CALL LTP</Text>
          <Text style={styles.otText}>STRIKE</Text>
          <Text style={styles.otText}>PUT LTP</Text>
        </View>
        
        {[-150, -100, -50, 0, 50, 100, 150].map(offset => {
          const strike = currentAtm + offset;
          const ce = parseFloat(calcPremium(strike, 'CE', niftyPrice));
          const pe = parseFloat(calcPremium(strike, 'PE', niftyPrice));
          const isAtm = offset === 0;

          return (
            <View key={strike}>
              {isAtm && <View style={styles.spotIndicator}><Text style={styles.spotText}>Spot Price: {niftyPrice.toFixed(2)}</Text></View>}
              <View style={[styles.optionRow, isAtm && styles.atmRow]}>
                <TouchableOpacity style={styles.optBtn} onPress={() => openPad(`NIFTY ${strike} CE`, ce, 'CE', strike)}>
                  <Text style={[styles.cePrice, { color: isAtm ? '#00B852' : '#FFFFFF' }]}>{ce.toFixed(2)}</Text>
                </TouchableOpacity>
                <View style={styles.strikeBox}><Text style={styles.strikeLabel}>{strike}</Text></View>
                <TouchableOpacity style={styles.optBtn} onPress={() => openPad(`NIFTY ${strike} PE`, pe, 'PE', strike)}>
                  <Text style={[styles.pePrice, { color: isAtm ? '#EB5B3C' : '#FFFFFF' }]}>{pe.toFixed(2)}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
      <OrderPadModal visible={modalVisible} onClose={() => setModalVisible(false)} selectedOpt={selectedOpt} />
    </View>
  );
}

const styles = StyleSheet.create({
  optionTabHead: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#1E222D', paddingHorizontal: 25, paddingVertical: 12 },
  otText: { color: '#8A92A6', fontSize: 11, fontWeight: 'bold' },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#1E222D' },
  atmRow: { backgroundColor: '#1A1E29' },
  optBtn: { width: 80, alignItems: 'center' },
  cePrice: { fontSize: 16, fontWeight: '600' },
  pePrice: { fontSize: 16, fontWeight: '600' },
  strikeBox: { backgroundColor: '#2A2E39', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 6 },
  strikeLabel: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  spotIndicator: { backgroundColor: '#2A2E39', padding: 5, alignItems: 'center' },
  spotText: { color: '#8A92A6', fontSize: 11, fontWeight: 'bold' }
});