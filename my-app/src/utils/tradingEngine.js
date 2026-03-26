export const isMarketOpen = () => {
  // Create a date object adjusted to Indian Standard Time (UTC +5:30)
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const ist = new Date(utc + (3600000 * 5.5)); 

  const day = ist.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const hours = ist.getHours();
  const minutes = ist.getMinutes();

  // Market is closed on weekends
  if (day === 0 || day === 6) return false;

  // Convert current time to total minutes for easy comparison
  const currentTimeInMinutes = hours * 60 + minutes;
  const marketOpenMinutes = 9 * 60 + 15;  // 09:15 AM IST
  const marketCloseMinutes = 15 * 60 + 30; // 03:30 PM IST

  return currentTimeInMinutes >= marketOpenMinutes && currentTimeInMinutes <= marketCloseMinutes;
};

export const calcPremium = (strike, type, currentNifty) => {
  const diff = strike - currentNifty;
  // A simulated intrinsic value + time decay model based on the real Nifty price
  const base = 150;
  let premium = type === 'CE' ? base - diff * 0.5 : base + diff * 0.5;
  
  // Only add slight volatility noise if the market is actually open
  if (isMarketOpen()) {
      premium += (Math.random() * 2); 
  }
  
  return Math.max(0.5, premium).toFixed(2);
};

export const calculateRequiredMargin = (price, lots, orderType) => {
  const qty = (parseInt(lots) || 0) * 50;
  if (orderType === 'BUY') {
    return (price * qty).toFixed(2);
  } else {
    return ((parseInt(lots) || 0) * 100000).toFixed(2); 
  }
};