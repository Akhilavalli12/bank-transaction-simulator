import React, { useState, useEffect } from 'react';
import { useBank } from '../context/BankContext';
import { ArrowRightLeft, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';

export const OperationsForm = ({ title = "Terminal" }) => {
  const [activeTab, setActiveTab] = useState('TRANSFER');
  const { accounts, deposit, withdraw, transfer } = useBank();
  
  const [amount, setAmount] = useState('');
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');

  useEffect(() => {
    if (accounts && accounts.length > 0) {
      if (!fromId) setFromId(accounts[0].id);
      if (!toId) setToId(accounts.length > 1 ? accounts[1].id : accounts[0].id);
    }
  }, [accounts, fromId, toId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if(!amount || Number(amount) <= 0) return;
    
    if (activeTab === 'DEPOSIT') deposit(toId, amount);
    if (activeTab === 'WITHDRAW') withdraw(fromId, amount);
    if (activeTab === 'TRANSFER') transfer(fromId, toId, amount);
    
    setAmount('');
  };

  return (
    <div className="glass-panel">
      <div className="section-title" style={{ color: 'var(--accent)', fontWeight: 700 }}>
        {title}
      </div>
      
      <div className="tabs">
        <button type="button" className={`tab-btn ${activeTab === 'TRANSFER' ? 'active' : ''}`} onClick={() => setActiveTab('TRANSFER')}>Transfer</button>
        <button type="button" className={`tab-btn ${activeTab === 'DEPOSIT' ? 'active' : ''}`} onClick={() => setActiveTab('DEPOSIT')}>Deposit</button>
        <button type="button" className={`tab-btn ${activeTab === 'WITHDRAW' ? 'active' : ''}`} onClick={() => setActiveTab('WITHDRAW')}>Withdraw</button>
      </div>

      <form onSubmit={handleSubmit}>
        {(activeTab === 'TRANSFER' || activeTab === 'WITHDRAW') && (
          <div className="form-group">
            <label>From Account</label>
            <select className="form-control" value={fromId} onChange={e => setFromId(e.target.value)}>
              {accounts && accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({a.id})</option>)}
            </select>
          </div>
        )}

        {(activeTab === 'TRANSFER' || activeTab === 'DEPOSIT') && (
          <div className="form-group">
            <label>To Account</label>
            <select className="form-control" value={toId} onChange={e => setToId(e.target.value)}>
              {accounts && accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({a.id})</option>)}
            </select>
          </div>
        )}

        <div className="form-group">
          <label>Amount ($)</label>
          <input 
            type="number" 
            className="form-control"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            min="1"
            step="any"
            required
          />
        </div>

        <button type="submit" className="btn">
          {activeTab === 'TRANSFER' && <><ArrowRightLeft size={18} /> Execute Transfer</>}
          {activeTab === 'DEPOSIT' && <><ArrowDownToLine size={18} /> Execute Deposit</>}
          {activeTab === 'WITHDRAW' && <><ArrowUpFromLine size={18} /> Execute Withdraw</>}
        </button>
      </form>
    </div>
  );
};
