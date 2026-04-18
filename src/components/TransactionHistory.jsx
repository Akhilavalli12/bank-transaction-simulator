import React from 'react';
import { useBank } from '../context/BankContext';
import { CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react';

export const TransactionHistory = () => {
  const { logs } = useBank();

  const getStatusIcon = (status) => {
    switch(status) {
      case 'SUCCESS': return <CheckCircle2 size={16} className="status-SUCCESS" />;
      case 'FAILED': return <XCircle size={16} className="status-FAILED" />;
      case 'PROCESSING': return <Loader2 size={16} className="status-PROCESSING spin" />;
      case 'WAITING_FOR_LOCK': return <Clock size={16} className="status-WAITING_FOR_LOCK" />;
      default: return <Clock size={16} />;
    }
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="section-title">Transaction Log</div>
      
      <div className="history-list">
        {logs.length === 0 && (
          <div style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>
            No transactions yet.
          </div>
        )}
        
        {logs.map(log => (
          <div key={log.id} className="log-item">
            <div className="log-header">
              <span className="log-type">{log.type}</span>
              <span className={`log-status status-${log.status}`}>
                {getStatusIcon(log.status)}
                {log.status}
              </span>
            </div>
            
            <div className="log-details">{log.details}</div>
            
            {(log.message && log.status !== 'WAITING_FOR_LOCK') && (
              <div className={`log-message ${log.status === 'FAILED' ? 'error' : ''}`}>
                {log.message}
              </div>
            )}
            
            <div className="log-time">
              {new Date(log.timestamp).toLocaleTimeString([], { hour12: true, hour: 'numeric', minute:'2-digit', second:'2-digit' })}
              {' • '}
              <span style={{opacity: 0.5}}>{log.id}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
