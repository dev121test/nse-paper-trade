import React, { createContext, useState, useEffect } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { calcPremium, isMarketOpen } from '../utils/tradingEngine'; // IMPORT ADDED

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const TradingContext = createContext();

export const TradingProvider = ({ children }) => {
  const [balance, setBalance] = useState(200000); 
  const [niftyPrice, setNiftyPrice] = useState(22000.00); // Fallback price
  const [positions, setPositions] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]); 
  const [closedPositions, setClosedPositions] = useState([]); 
  const [loading, setLoading] = useState(true);

  const sendPushNotification = async (title, body) => {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  };

  // --- REAL DATA FETCH FUNCTION ---
  const fetchRealNiftyPrice = async () => {
    try {
      const res = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI');
      const data = await res.json();
      const livePrice = data.chart.result[0].meta.regularMarketPrice;
      if (livePrice) setNiftyPrice(livePrice);
    } catch (e) {
      console.log("Yahoo Finance API Error. Using fallback/cached price.");
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const todayDate = new Date().toLocaleDateString();
        const lastSavedDate = await AsyncStorage.getItem('@lastDate');
        
        const b = await AsyncStorage.getItem('@bal');
        const p = await AsyncStorage.getItem('@pos');
        
        if (b) setBalance(parseFloat(b));
        if (p) setPositions(JSON.parse(p));

        if (lastSavedDate !== todayDate) {
           setPendingOrders([]);
           setClosedPositions([]);
           await AsyncStorage.removeItem('@pending');
           await AsyncStorage.removeItem('@closed');
           await AsyncStorage.setItem('@lastDate', todayDate);
        } else {
           const po = await AsyncStorage.getItem('@pending');
           const cp = await AsyncStorage.getItem('@closed');
           if (po) setPendingOrders(JSON.parse(po));
           if (cp) setClosedPositions(JSON.parse(cp));
        }

        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') console.log('Notification permissions denied!');

        // Fetch initial real price on load
        await fetchRealNiftyPrice();

      } catch (e) { console.error("Storage Error:", e); }
      setLoading(false);
    };
    loadData();

    // --- REAL MARKET POLLER ---
    const t = setInterval(() => {
      // ONLY pull data and calculate triggers if the market is open
      if (isMarketOpen()) {
         fetchRealNiftyPrice();
      }
    }, 5000); // Poll every 5 seconds (Yahoo API is strict, don't poll too fast)
    
    return () => clearInterval(t);
  }, []);

  const calculateCharges = (buyPrice, sellPrice, qty) => {
    const turnover = (buyPrice * qty) + (sellPrice * qty);
    const taxes = turnover * 0.0005; 
    const brokerage = 40; 
    return taxes + brokerage;
  };

  useEffect(() => {
    if (loading || !isMarketOpen()) return; // Stop executing auto-orders if market closed

    let updatedBalance = balance;
    let positionsChanged = false;
    let ordersChanged = false;
    let newlyClosed = [];

    const activePositions = positions.filter(pos => {
      const currentPremium = parseFloat(calcPremium(pos.strike, pos.type, niftyPrice));
      const isLong = pos.qty > 0;
      let shouldSquareOff = false;
      let exitReason = '';

      if (isLong) {
        if (pos.targetPrice && currentPremium >= pos.targetPrice) { shouldSquareOff = true; exitReason = 'Target Hit'; }
        if (pos.slPrice && currentPremium <= pos.slPrice) { shouldSquareOff = true; exitReason = 'SL Hit'; }
      } else { 
        if (pos.targetPrice && currentPremium <= pos.targetPrice) { shouldSquareOff = true; exitReason = 'Target Hit'; }
        if (pos.slPrice && currentPremium >= pos.slPrice) { shouldSquareOff = true; exitReason = 'SL Hit'; }
      }

      if (shouldSquareOff) {
        const absQty = Math.abs(pos.qty);
        const grossPnl = isLong ? (currentPremium - pos.buyPrice) * absQty : (pos.buyPrice - currentPremium) * absQty;
        const charges = calculateCharges(pos.buyPrice, currentPremium, absQty);
        const netPnl = grossPnl - charges;

        updatedBalance += (pos.marginUsed + netPnl);
        
        newlyClosed.push({
            ...pos,
            sellPrice: currentPremium,
            grossPnl,
            netPnl,
            charges,
            exitReason,
            exitTime: new Date().toLocaleTimeString()
        });

        sendPushNotification("Order Executed 🔔", `${pos.name} squared off (${exitReason}). Net P&L: ₹${netPnl.toFixed(2)}`);
        
        positionsChanged = true;
        return false; 
      }
      return true; 
    });

    const remainingPending = pendingOrders.filter(order => {
      const currentPremium = parseFloat(calcPremium(order.strike, order.type, niftyPrice));
      let shouldExecute = false;

      if (order.qty > 0 && currentPremium <= order.limitPrice) shouldExecute = true;
      if (order.qty < 0 && currentPremium >= order.limitPrice) shouldExecute = true;

      if (shouldExecute) {
        activePositions.push({
          ...order,
          id: Date.now().toString() + Math.random(),
          buyPrice: currentPremium,
          entryTime: new Date().toLocaleTimeString()
        });
        
        sendPushNotification("Limit Order Triggered 🚀", `${order.name} executed at ₹${currentPremium}`);
        
        positionsChanged = true;
        ordersChanged = true;
        return false; 
      }
      return true; 
    });

    if (positionsChanged || ordersChanged) {
      setPositions(activePositions);
      setPendingOrders(remainingPending);
      setBalance(updatedBalance);
      
      const updatedClosed = [...newlyClosed, ...closedPositions];
      setClosedPositions(updatedClosed);

      AsyncStorage.setItem('@bal', updatedBalance.toString());
      AsyncStorage.setItem('@pos', JSON.stringify(activePositions));
      AsyncStorage.setItem('@pending', JSON.stringify(remainingPending));
      if (newlyClosed.length > 0) AsyncStorage.setItem('@closed', JSON.stringify(updatedClosed));
    }
  }, [niftyPrice]); 

  const placeOrder = async (selectedOpt, lots, orderAction, marginReq, orderMode, limitPrice, targetPrice, slPrice) => {
    const qty = orderAction === 'BUY' ? (parseInt(lots) * 50) : -(parseInt(lots) * 50);
    const newOrder = { 
      id: Date.now().toString(), 
      name: selectedOpt.name,
      strike: selectedOpt.strike,
      type: selectedOpt.type,
      qty: qty,
      marginUsed: parseFloat(marginReq),
      targetPrice: targetPrice ? parseFloat(targetPrice) : null,
      slPrice: slPrice ? parseFloat(slPrice) : null,
      entryTime: new Date().toLocaleTimeString()
    };

    const newBalance = balance - marginReq;
    setBalance(newBalance);
    await AsyncStorage.setItem('@bal', newBalance.toString());

    if (orderMode === 'MARKET') {
      newOrder.buyPrice = selectedOpt.price;
      const updatedPositions = [newOrder, ...positions];
      setPositions(updatedPositions);
      await AsyncStorage.setItem('@pos', JSON.stringify(updatedPositions));
    } else if (orderMode === 'LIMIT') {
      newOrder.limitPrice = parseFloat(limitPrice);
      const updatedPending = [newOrder, ...pendingOrders];
      setPendingOrders(updatedPending);
      await AsyncStorage.setItem('@pending', JSON.stringify(updatedPending));
    }
  };

  const cancelPendingOrder = async (orderId) => {
    const orderToCancel = pendingOrders.find(o => o.id === orderId);
    if (!orderToCancel) return;
    const newBalance = balance + orderToCancel.marginUsed; 
    const updatedPending = pendingOrders.filter(o => o.id !== orderId);
    
    setBalance(newBalance);
    setPendingOrders(updatedPending);
    await AsyncStorage.setItem('@bal', newBalance.toString());
    await AsyncStorage.setItem('@pending', JSON.stringify(updatedPending));
  };

  const squareOff = async (posId) => {
    const posToClose = positions.find(p => p.id === posId);
    if (!posToClose) return null;

    const currentPremium = parseFloat(calcPremium(posToClose.strike, posToClose.type, niftyPrice));
    const isLong = posToClose.qty > 0;
    const absQty = Math.abs(posToClose.qty);
    
    const grossPnl = isLong ? (currentPremium - posToClose.buyPrice) * absQty : (posToClose.buyPrice - currentPremium) * absQty;
    const charges = calculateCharges(posToClose.buyPrice, currentPremium, absQty);
    const netPnl = grossPnl - charges;

    const newBalance = balance + posToClose.marginUsed + netPnl;
    const updatedPositions = positions.filter(p => p.id !== posId);
    
    const closedTrade = {
        ...posToClose,
        sellPrice: currentPremium,
        grossPnl,
        netPnl,
        charges,
        exitReason: 'Manual Exit',
        exitTime: new Date().toLocaleTimeString()
    };
    const updatedClosed = [closedTrade, ...closedPositions];

    setBalance(newBalance);
    setPositions(updatedPositions);
    setClosedPositions(updatedClosed);
    
    await AsyncStorage.setItem('@bal', newBalance.toString());
    await AsyncStorage.setItem('@pos', JSON.stringify(updatedPositions));
    await AsyncStorage.setItem('@closed', JSON.stringify(updatedClosed));
    
    return { currentPremium, netPnl, charges };
  };

  const updateBracket = async (posId, targetPrice, slPrice) => {
    const updatedPositions = positions.map(pos => {
      if (pos.id === posId) {
        return {
          ...pos,
          targetPrice: targetPrice ? parseFloat(targetPrice) : null,
          slPrice: slPrice ? parseFloat(slPrice) : null
        };
      }
      return pos;
    });
    setPositions(updatedPositions);
    await AsyncStorage.setItem('@pos', JSON.stringify(updatedPositions));
  };

  return (
    <TradingContext.Provider value={{ balance, niftyPrice, positions, pendingOrders, closedPositions, loading, placeOrder, squareOff, cancelPendingOrder, updateBracket }}>
      {children}
    </TradingContext.Provider>
  );
};