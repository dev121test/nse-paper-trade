import React, { useState, useContext } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Modal, TextInput, Alert, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { TradingContext } from '../context/TradingContext';
import { calculateRequiredMargin, isMarketOpen } from '../utils/tradingEngine'; // IMPORT ADDED

export default function OrderPadModal({ visible, onClose, selectedOpt }) {
  const { balance, placeOrder } = useContext(TradingContext);
  
  const [orderAction, setOrderAction] = useState('BUY'); 
  const [orderMode, setOrderMode] = useState('MARKET'); 
  const [lots, setLots] = useState('1');
  const [limitPrice, setLimitPrice] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [slPrice, setSlPrice] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const marginReq = calculateRequiredMargin(selectedOpt?.price, lots, orderAction);
  const marketOpen = isMarketOpen(); // Check status

  const handleConfirm = () => {
    // HARD BLOCK FOR MARKET HOURS
    if (!marketOpen && orderMode === 'MARKET') {
        return Alert.alert("Market Closed", "Market orders can only be placed between 09:15 AM and 03:30 PM IST.");
    }

    const qty = parseInt(lots) * 50;
    if (qty <= 0 || isNaN(qty)) return Alert.alert("Invalid Quantity");
    if (balance < marginReq) return Alert.alert("Margin Shortfall", `Required: ₹${marginReq}\nAvailable: ₹${balance.toFixed(2)}`);
    
    if (orderMode === 'LIMIT' && (!limitPrice || isNaN(limitPrice))) return Alert.alert("Enter Limit Price");
    
    const basePrice = orderMode === 'LIMIT' ? parseFloat(limitPrice) : selectedOpt.price;

    if (showAdvanced) {
      const tp = parseFloat(targetPrice);
      const sl = parseFloat(slPrice);

      if (orderAction === 'BUY') {
        if (targetPrice && tp <= basePrice) return Alert.alert("Invalid Target", `Target must be greater than your entry price of ₹${basePrice}`);
        if (slPrice && sl >= basePrice) return Alert.alert("Invalid Stop Loss", `SL must be lower than your entry price of ₹${basePrice}`);
      } else {
        if (targetPrice && tp >= basePrice) return Alert.alert("Invalid Target", `Target must be lower than your entry price of ₹${basePrice} for Short Selling`);
        if (slPrice && sl <= basePrice) return Alert.alert("Invalid Stop Loss", `SL must be greater than your entry price of ₹${basePrice} for Short Selling`);
      }
    }

    placeOrder(selectedOpt, lots, orderAction, marginReq, orderMode, limitPrice, targetPrice, slPrice);
    
    Alert.alert("Success", `${orderMode} Order Placed successfully`);
    onClose();
    
    setLots('1'); setLimitPrice(''); setTargetPrice(''); setSlPrice(''); setShowAdvanced(false); setOrderMode('MARKET');
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
        <View style={styles.orderPad}>
          <View style={styles.dragBar} />
          
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.rowBetween}>
              <Text style={styles.orderTitle}>{selectedOpt?.name}</Text>
              <Text style={styles.orderLtp}>LTP ₹{selectedOpt?.price}</Text>
            </View>

            {/* Market Closed Banner */}
            {!marketOpen && (
                <View style={styles.marketClosedBanner}>
                    <Text style={styles.marketClosedText}>⚠️ Market is currently closed. (Open: Mon-Fri, 9:15 AM - 3:30 PM IST).</Text>
                </View>
            )}

            <View style={styles.segmentContainer}>
              <TouchableOpacity style={[styles.segmentBtn, orderAction === 'BUY' && styles.bgBuy]} onPress={() => setOrderAction('BUY')}>
                <Text style={[styles.segmentText, orderAction === 'BUY' && {color: '#FFF'}]}>BUY</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.segmentBtn, orderAction === 'SELL' && styles.bgSell]} onPress={() => setOrderAction('SELL')}>
                <Text style={[styles.segmentText, orderAction === 'SELL' && {color: '#FFF'}]}>SELL</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.rowBetween}>
                <View style={[styles.segmentContainer, { flex: 0.8, marginTop: 0 }]}>
                    <TouchableOpacity style={[styles.segmentBtn, orderMode === 'MARKET' && styles.bgNeutral]} onPress={() => setOrderMode('MARKET')}>
                        <Text style={[styles.segmentText, orderMode === 'MARKET' && {color: '#FFF'}]}>MARKET</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.segmentBtn, orderMode === 'LIMIT' && styles.bgNeutral]} onPress={() => setOrderMode('LIMIT')}>
                        <Text style={[styles.segmentText, orderMode === 'LIMIT' && {color: '#FFF'}]}>LIMIT</Text>
                    </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={() => setShowAdvanced(!showAdvanced)}>
                    <Text style={{color: '#00B852', fontWeight: 'bold'}}>+ Advanced</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Lots (1 Lot = 50 Qty)</Text>
              <View style={styles.qtyBox}>
                <TouchableOpacity onPress={() => setLots(String(Math.max(1, parseInt(lots)-1)))}><Text style={styles.qtyControls}>-</Text></TouchableOpacity>
                <TextInput style={styles.qtyInput} value={lots} onChangeText={setLots} keyboardType="numeric" textAlign="center" />
                <TouchableOpacity onPress={() => setLots(String(parseInt(lots)+1))}><Text style={styles.qtyControls}>+</Text></TouchableOpacity>
              </View>
            </View>

            {orderMode === 'LIMIT' && (
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Limit Price (₹)</Text>
                <TextInput style={styles.standardInput} value={limitPrice} onChangeText={setLimitPrice} keyboardType="numeric" placeholder={`LTP is ${selectedOpt?.price}`} placeholderTextColor="#555" />
              </View>
            )}

            {showAdvanced && (
                <View style={styles.advancedBox}>
                    <Text style={styles.advancedTitle}>Robo/Bracket Configuration</Text>
                    <View style={styles.rowBetween}>
                        <View style={{flex: 0.48}}>
                            <Text style={styles.inputLabel}>Target Price</Text>
                            <TextInput style={styles.standardInput} value={targetPrice} onChangeText={setTargetPrice} keyboardType="numeric" placeholder="Optional" placeholderTextColor="#555" />
                        </View>
                        <View style={{flex: 0.48}}>
                            <Text style={styles.inputLabel}>Stop Loss Price</Text>
                            <TextInput style={styles.standardInput} value={slPrice} onChangeText={setSlPrice} keyboardType="numeric" placeholder="Optional" placeholderTextColor="#555" />
                        </View>
                    </View>
                </View>
            )}

            <View style={styles.marginInfoBox}>
              <Text style={styles.subText}>Margin Required: ₹{marginReq}</Text>
              <Text style={styles.subText}>Available: ₹{balance.toLocaleString('en-IN', {maximumFractionDigits: 2})}</Text>
            </View>

            <View style={styles.rowBetween}>
               <TouchableOpacity 
                  style={[styles.actionBtn, {backgroundColor: marketOpen || orderMode === 'LIMIT' ? (orderAction === 'BUY' ? '#00B852' : '#EB5B3C') : '#3A4050'}]} 
                  onPress={handleConfirm}>
                 <Text style={styles.btnText}>PLACE {orderAction}</Text>
               </TouchableOpacity>
               <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#2A2E39'}]} onPress={onClose}>
                 <Text style={styles.btnText}>CANCEL</Text>
               </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  orderPad: { backgroundColor: '#1E222D', padding: 25, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  dragBar: { width: 45, height: 5, backgroundColor: '#3A4050', alignSelf: 'center', borderRadius: 3, marginBottom: 20 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  orderTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  orderLtp: { color: '#8A92A6', fontSize: 16, fontWeight: '600' },
  
  marketClosedBanner: { backgroundColor: '#2A1A1C', padding: 10, borderRadius: 6, marginBottom: 15, borderWidth: 1, borderColor: '#EB5B3C' },
  marketClosedText: { color: '#F8D7DA', fontSize: 11, fontWeight: 'bold', textAlign: 'center' },

  segmentContainer: { flexDirection: 'row', backgroundColor: '#131722', borderRadius: 8, marginBottom: 20 },
  segmentBtn: { flex: 1, padding: 10, alignItems: 'center', borderRadius: 8 },
  bgBuy: { backgroundColor: '#00B852' },
  bgSell: { backgroundColor: '#EB5B3C' },
  bgNeutral: { backgroundColor: '#3A4050' },
  segmentText: { color: '#8A92A6', fontWeight: 'bold', fontSize: 12 },

  inputSection: { marginBottom: 15 },
  inputLabel: { color: '#8A92A6', fontSize: 12, marginBottom: 8, fontWeight: '500' },
  qtyBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#131722', borderRadius: 8, borderWidth: 1, borderColor: '#2A2E39' },
  qtyControls: { color: '#FFFFFF', fontSize: 24, paddingHorizontal: 20, paddingVertical: 5 },
  qtyInput: { flex: 1, color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  standardInput: { backgroundColor: '#131722', color: '#FFFFFF', fontSize: 16, padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#2A2E39' },
  
  advancedBox: { backgroundColor: '#131722', padding: 15, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#2A2E39' },
  advancedTitle: { color: '#00B852', fontSize: 12, fontWeight: 'bold', marginBottom: 10 },

  marginInfoBox: { backgroundColor: '#1A1E29', padding: 12, borderRadius: 8, marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between' },
  subText: { color: '#8A92A6', fontSize: 12, fontWeight: '500' },
  actionBtn: { flex: 0.48, paddingVertical: 16, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
});