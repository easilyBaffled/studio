import type { Order, Portfolio } from '@/lib/types';
import { MAX_ORDER_QUANTITY, MAX_POSITION_PCT } from './constants';

interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export function validateOrder(
  order: Omit<Order, 'id'>,
  portfolio: Portfolio,
  netWorth: number,
  currentPrice: number
): ValidationResult {
  if (!order.quantity || order.quantity <= 0 || !Number.isInteger(order.quantity)) {
    return { isValid: false, message: 'Order quantity must be a positive integer.' };
  }
  
  if (order.quantity > MAX_ORDER_QUANTITY) {
    return { isValid: false, message: `Quantity cannot exceed ${MAX_ORDER_QUANTITY}.` };
  }

  if (order.type === 'buy') {
    const cost = order.quantity * currentPrice;
    if (cost > portfolio.cash) {
      return { isValid: false, message: 'Insufficient cash.' };
    }

    const currentPositionValue = (portfolio.positions[order.playerId] || 0) * currentPrice;
    const newPositionValue = currentPositionValue + cost;
    if (newPositionValue > netWorth * MAX_POSITION_PCT) {
      return { isValid: false, message: `Position cap of ${MAX_POSITION_PCT * 100}% exceeded.` };
    }
  } else if (order.type === 'sell') {
    const sharesOwned = portfolio.positions[order.playerId] || 0;
    if (order.quantity > sharesOwned) {
      return { isValid: false, message: 'Cannot sell more shares than you own.' };
    }
  }

  return { isValid: true };
}
