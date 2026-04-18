// src/lib/TransactionManager.js

export class TransactionManager {
  constructor(onUpdate) {
    this.accounts = [
      { id: 'ACC-001', name: 'Alice Smith', balance: 5000, isLocked: false },
      { id: 'ACC-002', name: 'Bob Jones', balance: 3200, isLocked: false },
      { id: 'ACC-003', name: 'Charlie Dave', balance: 1000, isLocked: false }
    ];
    this.activeTransactions = [];
    this.logs = [];
    this.onUpdate = onUpdate; 
    
    // Toggle for simulation modes
    this.vulnerableMode = false;
  }

  setVulnerableMode(value) {
    this.vulnerableMode = value;
    this.notify();
  }

  notify() {
    this.onUpdate({
      accounts: [...this.accounts],
      queue: [...this.activeTransactions], // keep sending as queue for context compatibility
      logs: [...this.logs],
      vulnerableMode: this.vulnerableMode,
      setVulnerableMode: this.setVulnerableMode.bind(this)
    });
  }

  generateId() {
    return 'TXN-' + Math.random().toString(36).substr(2, 9).toUpperCase();
  }

  addLog(txnId, type, details, status, message = '') {
    this.logs.unshift({
      id: txnId,
      type,
      details,
      status, // 'WAITING_FOR_LOCK', 'PROCESSING', 'SUCCESS', 'FAILED'
      message,
      timestamp: new Date().toISOString()
    });
    // keep logs limited
    if (this.logs.length > 50) this.logs.pop(); 
    this.notify();
  }

  updateLog(id, status, message = null) {
    const log = this.logs.find(l => l.id === id);
    if(log) {
      log.status = status;
      if (message !== null) log.message = message;
      this.notify();
    }
  }

  getAccount(id) {
    return this.accounts.find(a => a.id === id);
  }

  enqueue(action) {
    const txnId = this.generateId();
    const activeTxn = { ...action, txnId };
    this.activeTransactions.push(activeTxn);
    
    const formatMoney = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
    const amountStr = formatMoney(action.amount);

    const getAcctName = (id) => {
        const acc = this.getAccount(id);
        return acc ? `${acc.name} (${id})` : id;
    };
    
    let details = '';
    if(action.type === 'DEPOSIT') details = `Deposit ${amountStr} to ${getAcctName(action.toId)}`;
    if(action.type === 'WITHDRAW') details = `Withdraw ${amountStr} from ${getAcctName(action.fromId)}`;
    if(action.type === 'TRANSFER') details = `Transfer ${amountStr} from ${getAcctName(action.fromId)} to ${getAcctName(action.toId)}`;

    // Immediately start async execution instead of pushing to a sequential global queue
    this.executeTransaction(activeTxn, details);
    return txnId;
  }

  async executeTransaction(currentTxn, details) {
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const { type, amount, fromId, toId, txnId } = currentTxn;

    // Fast path: if vulnerable mode, ignore locks and do it immediately
    if (this.vulnerableMode) {
      this.addLog(txnId, type, details, 'PROCESSING', 'Executing concurrently (Vulnerable Mode)');
      await this._performOperationVulnerable(currentTxn);
      this._finalizeTransaction(txnId);
      return;
    }

    // Safe Mode: Attempt to acquire locks
    this.addLog(txnId, type, details, 'WAITING_FOR_LOCK', 'Attempting to acquire account locks...');

    let locksAcquired = false;
    let attempts = 0;
    while (!locksAcquired) {
      const accountsToLock = [];
      if(fromId) accountsToLock.push(this.getAccount(fromId));
      if(toId) accountsToLock.push(this.getAccount(toId));

      // Are any required accounts already locked by someone else?
      const anyLocked = accountsToLock.some(a => a && a.isLocked);

      if (anyLocked) {
        // Spin lock: wait 200ms and try again
        await delay(200);
        attempts++;
        if (attempts === 15) {
           this.updateLog(txnId, 'FAILED', 'Transaction timed out waiting for lock.');
           this._finalizeTransaction(txnId);
           return;
        }
      } else {
        // Acquire locks!
        accountsToLock.forEach(a => { if(a) a.isLocked = true; });
        locksAcquired = true;
        this.notify();
      }
    }

    this.updateLog(txnId, 'PROCESSING', 'Locks acquired. Executing transaction...');
    await this._performOperationSafe(currentTxn);
    this._finalizeTransaction(txnId);
  }

  async _performOperationSafe(currentTxn) {
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const { type, amount, fromId, toId, txnId } = currentTxn;

    try {
      // Simulated processing delay to make the lock visibly hold
      await delay(2500); 

      if (!amount || isNaN(amount) || amount <= 0) throw new Error("Amount must be a valid positive number");

      if (type === 'DEPOSIT') {
        const toAcc = this.getAccount(toId);
        if (!toAcc) throw new Error("Account not found");
        toAcc.balance += amount;
      } 
      else if (type === 'WITHDRAW') {
        const fromAcc = this.getAccount(fromId);
        if (!fromAcc) throw new Error("Account not found");
        if (fromAcc.balance < amount) throw new Error("Insufficient funds (Overdraft prevented)");
        fromAcc.balance -= amount;
      }
      else if (type === 'TRANSFER') {
        const fromAcc = this.getAccount(fromId);
        const toAcc = this.getAccount(toId);
        
        if (!fromAcc || !toAcc) throw new Error("Account not found");
        if (fromAcc.id === toAcc.id) throw new Error("Cannot transfer to the same account");
        if (fromAcc.balance < amount) throw new Error("Insufficient funds (Overdraft prevented)");
        
        // Atomic update
        fromAcc.balance -= amount;
        toAcc.balance += amount;
      }

      this.updateLog(txnId, 'SUCCESS', 'Transaction completed successfully');

    } catch (error) {
       this.updateLog(txnId, 'FAILED', error.message);
    } finally {
       // --- Release Phase ---
       const accountsToUnlock = [];
       if(fromId) accountsToUnlock.push(this.getAccount(fromId));
       if(toId) accountsToUnlock.push(this.getAccount(toId));
       
       accountsToUnlock.forEach(a => { if(a) a.isLocked = false; });
       this.notify();
    }
  }

  async _performOperationVulnerable(currentTxn) {
    // In vulnerable mode, we intentionally read the balance upfront, 
    // delay, and write back, creating classic lost update anomaly.
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const { type, amount, fromId, toId, txnId } = currentTxn;

    try {
      if (!amount || isNaN(amount) || amount <= 0) throw new Error("Amount must be a valid positive number");

      if (type === 'DEPOSIT') {
        const toAcc = this.getAccount(toId);
        if (!toAcc) throw new Error("Account not found");
        
        // VULNERABILITY: Read upfront
        const initialBalance = toAcc.balance;
        
        await delay(2500); // simulate network latency
        
        // VULNERABILITY: Write based on stale read
        toAcc.balance = initialBalance + amount;
      } 
      else if (type === 'WITHDRAW') {
        const fromAcc = this.getAccount(fromId);
        if (!fromAcc) throw new Error("Account not found");
        
        const initialBalance = fromAcc.balance;
        if (initialBalance < amount) {
          await delay(2500); 
          throw new Error("Insufficient funds (Overdraft prevented)");
        }
        
        await delay(2500); 
        fromAcc.balance = initialBalance - amount;
      }
      else if (type === 'TRANSFER') {
        const fromAcc = this.getAccount(fromId);
        const toAcc = this.getAccount(toId);
        
        if (!fromAcc || !toAcc) throw new Error("Account not found");
        if (fromAcc.id === toAcc.id) throw new Error("Cannot transfer to the same account");
        
        const initialFromStr = fromAcc.balance;
        const initialToStr = toAcc.balance;

        if (initialFromStr < amount) {
           await delay(2500);
           throw new Error("Insufficient funds");
        }
        await delay(2500); 
        
        fromAcc.balance = initialFromStr - amount;
        toAcc.balance = initialToStr + amount;
      }

      this.updateLog(txnId, 'SUCCESS', 'Transaction finished (Vulnerability EXPOSED)');

    } catch (error) {
       this.updateLog(txnId, 'FAILED', error.message);
    }
  }

  _finalizeTransaction(txnId) {
    this.activeTransactions = this.activeTransactions.filter(t => t.txnId !== txnId);
    this.notify();
  }
}
