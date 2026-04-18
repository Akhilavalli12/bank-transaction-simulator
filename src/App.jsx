import React from 'react';
import { useBank, BankProvider } from './context/BankContext';
import { AccountList } from './components/AccountList';
import { OperationsForm } from './components/OperationsForm';
import { TransactionHistory } from './components/TransactionHistory';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

const AppContent = () => {
  const { vulnerableMode, setVulnerableMode } = useBank();

  return (
    <div className="app-container">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem' }}>Bank Transaction Race Condition Simulator</h1>
        </div>
        
        <button 
           type="button" 
           className={`btn ${vulnerableMode ? 'btn-danger' : ''}`} 
           style={{ backgroundColor: vulnerableMode ? undefined : '#059669', width: '300px' }}
           onClick={() => setVulnerableMode?.(!vulnerableMode)}
           title="Toggle account locking on/off to demonstrate race conditions."
        >
          {vulnerableMode ? <><ShieldAlert size={18} /> Disable Safe Mode (VULNERABLE)</> : <><ShieldCheck size={18} /> Enable Safe Mode (SECURE)</>}
        </button>
      </header>
      
      <main className="main-content">
        <AccountList />
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <OperationsForm title="Terminal 1" />
          <OperationsForm title="Terminal 2" />
        </div>
      </main>
      
      <aside className="sidebar">
        <TransactionHistory />
      </aside>
    </div>
  );
};

function App() {
  return (
    <BankProvider>
      <AppContent />
    </BankProvider>
  );
}

export default App;
