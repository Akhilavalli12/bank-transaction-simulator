import React from 'react';
import { useBank } from '../context/BankContext';
import { Lock, Unlock, AlertTriangle, ShieldCheck } from 'lucide-react';

export const AccountList = () => {
  const { accounts, vulnerableMode } = useBank();

  return (
    <div className="glass-panel">
      <div className="section-title">
        Account Balances
      </div>
      
      {vulnerableMode ? (
        <div className="queue-indicator" style={{ background: '#fef2f2', borderColor: '#fca5a5', color: '#dc2626' }}>
          <AlertTriangle size={20} />
          <span style={{ marginLeft: '10px', fontSize: '0.9rem' }}>Safe Mode Disabled. Race Conditions Exposed!</span>
        </div>
      ) : (
        <div className="queue-indicator" style={{ background: '#ecfdf5', borderColor: '#6ee7b7', color: '#059669' }}>
          <ShieldCheck size={20} />
          <span style={{ marginLeft: '10px', fontSize: '0.9rem' }}>Safe Mode Active. Accounts protected by Row-Level Locks.</span>
        </div>
      )}

      <div className="accounts-grid">
        {accounts.map(acc => (
          <div key={acc.id} className={`account-card ${acc.isLocked ? 'locked' : ''}`}>
            <div className="account-header">
              <span className="account-name">
                {acc.name}
                {acc.isLocked ? (
                  <span className="lock-indicator locked">
                    <Lock size={14} /> Locked
                  </span>
                ) : (
                  <span className="lock-indicator ready">
                    <Unlock size={14} /> Ready
                  </span>
                )}
              </span>
              <span className="account-id">{acc.id}</span>
            </div>
            
            <div className="account-balance">
              <span className="balance-currency">$</span>
              {acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
