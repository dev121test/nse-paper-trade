import React, { useContext, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { TradingContext } from '../context/TradingContext';
import { calcPremium } from '../utils/tradingEngine';

export default function PositionsScreen() {
  const { positions, pendingOrders, closedPositions, niftyPrice, squareOff, cancelPendingOrder, updateBracket } = useContext(TradingContext);
  const [view, setView] = useState('POSITIONS'); // POSITIONS, ORDERS, or CLOSED

  // Bracket Modal State
  const [bracketModalVisible, setBracketModalVisible] = useState(false);
  const [activePos, setActivePos] = useState(null);
  const [tempTarget, setTempTarget] = useState('');
  const [tempSl, setTempSl] = useState('');

  const handleSquareOff = async (id) => {
    const result = await squareOff(id);
    if (result) {
        Alert.alert("Manual Exit", `Squared off at ₹${result.currentPremium}\nCharges: ₹${result.charges.toFixed(2)}\nNet P&L: ₹${result.netPnl.toFixed(2)}`);
    }
  };

  const openBracketModal = (pos) => {
    setActivePos(pos);
    setTempTarget(pos.targetPrice ? String(pos.targetPrice) : '');
    setTempSl(pos.slPrice ? String(pos.slPrice) : '');
    setBracketModalVisible(true);
  };

  const saveBracket = () => {
    if (activePos) {
      updateBracket(activePos.id, tempTarget, tempSl);
      Alert.alert("Risk Configured", "Target and SL updated successfully.");
    }
    setBracketModalVisible(false);
  };

  const totalUnrealizedPnL = positions.reduce((acc, p) => {
    const currentPrice = parseFloat(calcPremium(p.strike, p.type, niftyPrice));
    const pnl = p.qty > 0 ? (currentPrice - p.buyPrice) * Math.abs(p.qty) : (p.buyPrice - currentPrice) * Math.abs(p.qty);
    return acc + pnl;
  }, 0);

  const totalRealizedPnL = closedPositions.reduce((acc, p) => acc + p.netPnl, 0);

  return (
    <View style={{ flex: 1 }}>
      {/* 3-Way Top Toggle */}
      <View style={styles.topToggle}>
        <TouchableOpacity style={[styles.toggleBtn, view === 'POSITIONS' && styles.activeToggle]} onPress={() => setView('POSITIONS')}>
          <Text style={[styles.toggleText, view === 'POSITIONS' && styles.activeText]}>OPEN ({positions.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.toggleBtn, view === 'ORDERS' && styles.activeToggle]} onPress={() => setView('ORDERS')}>
          <Text style={[styles.toggleText, view === 'ORDERS' && styles.activeText]}>PENDING ({pendingOrders.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.toggleBtn, view === 'CLOSED' && styles.activeToggle]} onPress={() => setView('CLOSED')}>
          <Text style={[styles.toggleText, view === 'CLOSED' && styles.activeText]}>HISTORY</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ padding: 15 }} showsVerticalScrollIndicator={false}>
        
        {/* === POSITIONS VIEW === */}
        {view === 'POSITIONS' && (
          <>
            <View style={styles.pnlBox}>
              <Text style={styles.balLabel}>Total Unrealized P&L</Text>
              <Text style={[styles.pnlTotal, { color: totalUnrealizedPnL >= 0 ? '#00B852' : '#EB5B3C' }]}>
                {totalUnrealizedPnL >= 0 ? '+' : ''}₹{totalUnrealizedPnL.toFixed(2)}
              </Text>
            </View>

            {positions.length === 0 && <Text style={styles.emptyText}>No active positions.</Text>}

            {positions.map(p => {
              const currentPrice = parseFloat(calcPremium(p.strike, p.type, niftyPrice));
              const pnl = p.qty > 0 ? (currentPrice - p.buyPrice) * Math.abs(p.qty) : (p.buyPrice - currentPrice) * Math.abs(p.qty);
              const pnlColor = pnl >= 0 ? '#00B852' : '#EB5B3C';

              return (
                <View key={p.id} style={styles.posCard}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.stockName}><Text style={{color: p.type === 'CE' ? '#00B852' : '#EB5B3C'}}>{p.type}</Text> {p.name}</Text>
                      <Text style={styles.subText}>{p.qty > 0 ? 'LONG' : 'SHORT'} • Qty: {Math.abs(p.qty)} • Avg: ₹{p.buyPrice.toFixed(2)}</Text>
                    </View>
                    <View style={{alignItems: 'flex-end'}}>
                      <Text style={[styles.cePrice, { color: pnlColor }]}>{pnl >= 0 ? '+' : ''}₹{pnl.toFixed(2)}</Text>
                      <Text style={styles.subText}>LTP: ₹{currentPrice}</Text>
                    </View>
                  </View>

                  {(p.targetPrice || p.slPrice) && (
                    <View style={styles.bracketDisplayBox}>
                      <Text style={styles.bracketText}>🎯 Target: {p.targetPrice ? `₹${p.targetPrice}` : 'None'}</Text>
                      <Text style={styles.bracketText}>🛡️ SL: {p.slPrice ? `₹${p.slPrice}` : 'None'}</Text>
                    </View>
                  )}

                  <View style={styles.actionRow}>
                    <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#1E222D', borderWidth: 1, borderColor: '#3A4050'}]} onPress={() => openBracketModal(p)}>
                      <Text style={[styles.btnText, {color: '#8A92A6'}]}>RISK CONFIG</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtn, {backgroundColor: '#2A2E39'}]} onPress={() => handleSquareOff(p.id)}>
                      <Text style={styles.btnText}>EXIT</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* === PENDING ORDERS VIEW === */}
        {view === 'ORDERS' && (
          <>
             {pendingOrders.length === 0 && <Text style={styles.emptyText}>No pending limit orders.</Text>}

             {pendingOrders.map(o => {
                 const currentPrice = parseFloat(calcPremium(o.strike, o.type, niftyPrice));
                 return (
                    <View key={o.id} style={styles.posCard}>
                        <View style={styles.rowBetween}>
                            <View>
                                <Text style={styles.stockName}><Text style={{color: '#00B852'}}>LIMIT {o.qty > 0 ? 'BUY' : 'SELL'}</Text> {o.name}</Text>
                                <Text style={styles.subText}>Qty: {Math.abs(o.qty)} • At Price: ₹{o.limitPrice}</Text>
                            </View>
                            <View style={{alignItems: 'flex-end'}}>
                                <Text style={styles.subText}>LTP: ₹{currentPrice}</Text>
                                <Text style={{color: '#8A92A6', fontSize: 10}}>Pending Execution</Text>
                            </View>
                        </View>
                        <TouchableOpacity style={[styles.actionBtn, {marginTop: 15, backgroundColor: '#EB5B3C', width: '100%'}]} onPress={() => cancelPendingOrder(o.id)}>
                            <Text style={styles.btnText}>CANCEL ORDER</Text>
                        </TouchableOpacity>
                    </View>
                 )
             })}
          </>
        )}

        {/* === CLOSED HISTORY VIEW === */}
        {view === 'CLOSED' && (
          <>
            <View style={styles.pnlBox}>
              <Text style={styles.balLabel}>Total Realized Net P&L</Text>
              <Text style={[styles.pnlTotal, { color: totalRealizedPnL >= 0 ? '#00B852' : '#EB5B3C' }]}>
                {totalRealizedPnL >= 0 ? '+' : ''}₹{totalRealizedPnL.toFixed(2)}
              </Text>
              <Text style={{color: '#8A92A6', fontSize: 10, marginTop: 5}}>After standard brokerage & taxes</Text>
            </View>

            {closedPositions.length === 0 && <Text style={styles.emptyText}>No trading history yet.</Text>}

            {closedPositions.map((c, index) => {
               const pnlColor = c.netPnl >= 0 ? '#00B852' : '#EB5B3C';
               return (
                  <View key={index} style={[styles.posCard, { opacity: 0.85 }]}>
                    <View style={styles.rowBetween}>
                       <View>
                          <Text style={styles.stockName}><Text style={{color: c.type === 'CE' ? '#00B852' : '#EB5B3C'}}>{c.type}</Text> {c.name}</Text>
                          <Text style={styles.subText}>{c.exitReason} • Qty: {Math.abs(c.qty)}</Text>
                       </View>
                       <View style={{alignItems: 'flex-end'}}>
                          <Text style={[styles.cePrice, { color: pnlColor }]}>{c.netPnl >= 0 ? '+' : ''}₹{c.netPnl.toFixed(2)}</Text>
                       </View>
                    </View>
                    
                    <View style={styles.historyDetailsBox}>
                       <View style={styles.rowBetween}>
                          <Text style={styles.historyLabel}>Buy Price</Text>
                          <Text style={styles.historyVal}>₹{c.buyPrice.toFixed(2)}</Text>
                       </View>
                       <View style={styles.rowBetween}>
                          <Text style={styles.historyLabel}>Sell Price</Text>
                          <Text style={styles.historyVal}>₹{c.sellPrice.toFixed(2)}</Text>
                       </View>
                       <View style={styles.rowBetween}>
                          <Text style={styles.historyLabel}>Est. Charges</Text>
                          <Text style={styles.historyVal}>-₹{c.charges.toFixed(2)}</Text>
                       </View>
                       <View style={[styles.rowBetween, {marginTop: 5, borderTopWidth: 1, borderColor: '#3A4050', paddingTop: 5}]}>
                          <Text style={styles.historyLabel}>Time</Text>
                          <Text style={styles.historyVal}>{c.entryTime || '--'} to {c.exitTime}</Text>
                       </View>
                    </View>
                  </View>
               )
            })}
            <View style={{height: 30}} />
          </>
        )}
      </ScrollView>

      {/* TARGET & STOP LOSS MODAL (UNCHANGED) */}
      <Modal visible={bracketModalVisible} animationType="fade" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Set Target & Stop Loss</Text>
            <Text style={styles.subText}>For {activePos?.name}</Text>
            
            <View style={{marginTop: 20}}>
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Take Profit (Target Price)</Text>
                <TextInput style={styles.standardInput} value={tempTarget} onChangeText={setTempTarget} keyboardType="numeric" placeholder="Enter Target Price" placeholderTextColor="#555" />
              </View>
              
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Stop Loss Price</Text>
                <TextInput style={styles.standardInput} value={tempSl} onChangeText={setTempSl} keyboardType="numeric" placeholder="Enter SL Price" placeholderTextColor="#555" />
              </View>
            </View>

            <View style={styles.actionRowModal}>
               <TouchableOpacity style={[styles.actionBtnModal, {backgroundColor: '#00B852'}]} onPress={saveBracket}>
                 <Text style={styles.btnText}>SAVE RISK SETTINGS</Text>
               </TouchableOpacity>
               <TouchableOpacity style={[styles.actionBtnModal, {backgroundColor: '#2A2E39'}]} onPress={() => setBracketModalVisible(false)}>
                 <Text style={styles.btnText}>CANCEL</Text>
               </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  topToggle: { flexDirection: 'row', backgroundColor: '#1E222D', padding: 8, borderBottomWidth: 1, borderColor: '#2A2E39' },
  toggleBtn: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 6, marginHorizontal: 2 },
  activeToggle: { backgroundColor: '#2A2E39' },
  toggleText: { color: '#8A92A6', fontWeight: 'bold', fontSize: 11 },
  activeText: { color: '#FFFFFF' },

  pnlBox: { backgroundColor: '#1E222D', padding: 25, borderRadius: 12, marginBottom: 20, alignItems: 'center', borderWidth: 1, borderColor: '#2A2E39' },
  balLabel: { color: '#8A92A6', fontSize: 11, fontWeight: '500' },
  pnlTotal: { fontSize: 32, fontWeight: 'bold', marginTop: 8 },
  posCard: { backgroundColor: '#1E222D', padding: 20, borderRadius: 12, marginBottom: 15, borderWidth: 1, borderColor: '#2A2E39' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stockName: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15, marginBottom: 6 },
  subText: { color: '#8A92A6', fontSize: 12, fontWeight: '500', marginTop: 4 },
  cePrice: { fontSize: 16, fontWeight: '600' },
  
  bracketDisplayBox: { backgroundColor: '#131722', padding: 10, borderRadius: 6, marginTop: 15, flexDirection: 'row', justifyContent: 'space-around', borderWidth: 1, borderColor: '#2A2E39' },
  bracketText: { color: '#8A92A6', fontSize: 11, fontWeight: 'bold' },

  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
  actionBtn: { flex: 0.48, paddingVertical: 12, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 12 },
  emptyText: { color: '#8A92A6', textAlign: 'center', marginTop: 40, fontSize: 15 },

  // History Ledger Styles
  historyDetailsBox: { backgroundColor: '#131722', padding: 12, borderRadius: 6, marginTop: 15 },
  historyLabel: { color: '#8A92A6', fontSize: 11, marginBottom: 4 },
  historyVal: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1E222D', padding: 25, borderRadius: 16, borderWidth: 1, borderColor: '#3A4050' },
  modalTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  inputSection: { marginBottom: 15 },
  inputLabel: { color: '#8A92A6', fontSize: 12, marginBottom: 8, fontWeight: '500' },
  standardInput: { backgroundColor: '#131722', color: '#FFFFFF', fontSize: 16, padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#2A2E39' },
  actionRowModal: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  actionBtnModal: { flex: 0.48, paddingVertical: 15, borderRadius: 8, alignItems: 'center' }
});