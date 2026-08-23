import { useState, useEffect } from 'react';
import './style.css';

function App() {
  const [token, setToken] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [status, setStatus] = useState<string>('Ready');

  useEffect(() => {
    browser.runtime.sendMessage({ action: 'GET_TOKEN' }).then((res: any) => {
      if (res.success && res.token) {
        setToken(res.token);
      }
    });
  }, []);

  const saveToken = () => {
    browser.runtime.sendMessage({ action: 'SET_TOKEN', token: tokenInput }).then((res: any) => {
      if (res.success) {
        setToken(tokenInput);
        setStatus('Token saved securely.');
      }
    });
  };

  const analyzeCurrentPage = async () => {
    setStatus('Analyzing...');
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.id) throw new Error('No active tab');

      const res: any = await browser.tabs.sendMessage(tabs[0].id, { action: 'EXTRACT_LISTING' });
      if (res?.success) {
        setStatus(`Found listing: ${res.data.title.substring(0, 30)}...`);
      } else {
        setStatus(`Error: ${res?.error || 'Unknown error'}`);
      }
    } catch (e: any) {
      setStatus(`Error: ${e.message}`);
    }
  };

  if (!token) {
    return (
      <div className="p-4 w-64 font-sans text-gray-800">
        <h1 className="text-lg font-bold mb-2">MarketRank AI</h1>
        <p className="text-sm mb-4 text-gray-600">Please connect your extension by pasting your Personal Access Token.</p>
        <input 
          type="password" 
          value={tokenInput} 
          onChange={e => setTokenInput(e.target.value)}
          className="w-full border p-2 mb-2 rounded text-sm"
          placeholder="Sanctum Token"
        />
        <button onClick={saveToken} className="w-full bg-blue-600 text-white p-2 rounded text-sm font-semibold">
          Connect
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 w-64 font-sans text-gray-800">
      <h1 className="text-lg font-bold mb-2 text-blue-700">MarketRank AI</h1>
      <p className="text-xs text-gray-500 mb-4">Connected to Dashboard</p>

      <button onClick={analyzeCurrentPage} className="w-full bg-blue-600 text-white p-2 rounded mb-2 hover:bg-blue-700 transition text-sm font-semibold">
        Analyze Current Page
      </button>

      <button className="w-full bg-gray-100 text-gray-700 border p-2 rounded mb-2 hover:bg-gray-200 transition text-sm font-semibold">
        Save as Competitor
      </button>

      <button className="w-full bg-gray-100 text-gray-700 border p-2 rounded mb-4 hover:bg-gray-200 transition text-sm font-semibold">
        Open Dashboard
      </button>

      <div className="text-xs text-gray-500 mt-2 p-2 bg-gray-50 rounded min-h-[40px] break-words">
        {status}
      </div>
    </div>
  );
}

export default App;
