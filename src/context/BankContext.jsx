import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { TransactionManager } from '../lib/TransactionManager';

const BankContext = createContext(null);

export const useBank = () => {
  const context = useContext(BankContext);
  if (!context) {
    throw new Error('useBank must be used within a BankProvider');
  }
  return context;
};

export const BankProvider = ({ children }) => {
  const [state, setState] = useState({
    accounts: [],
    queue: [],
    logs: []
  });

  const managerRef = useRef(null);

  useEffect(() => {
    // Initialize TransactionManager if not already done
    if (!managerRef.current) {
      managerRef.current = new TransactionManager((newState) => {
        // Trigger React re-render with new state
        setState(newState);
      });
      // Initial notify to populate state
      managerRef.current.notify();
    }
  }, []);

  const deposit = (toId, amount) => {
    managerRef.current?.enqueue({ type: 'DEPOSIT', toId, amount: Number(amount) });
  };

  const withdraw = (fromId, amount) => {
    managerRef.current?.enqueue({ type: 'WITHDRAW', fromId, amount: Number(amount) });
  };

  const transfer = (fromId, toId, amount) => {
    managerRef.current?.enqueue({ type: 'TRANSFER', fromId, toId, amount: Number(amount) });
  };

  const executeBatch = (operations) => {
    if (!managerRef.current) return;
    operations.forEach(op => {
      managerRef.current.enqueue(op);
    });
  };

  return (
    <BankContext.Provider value={{ ...state, deposit, withdraw, transfer, executeBatch }}>
      {children}
    </BankContext.Provider>
  );
};
