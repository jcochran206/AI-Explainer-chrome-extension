import React, { useState, useEffect } from 'react';
import './Popup.css';

const Popup = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [isApiKeySaved, setIsApiKeySaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [savedSummaries, setSavedSummaries] = useState([]);
  const [activeTab, setActiveTab] = useState('main'); // 'main' or 'summaries'

  // Load current state when popup opens
  useEffect(() => {
    chrome.storage.local.get(['aiExplainerEnabled', 'openaiApiKey', 'savedSummaries'], (result) => {
      const enabled = result.aiExplainerEnabled !== undefined ? result.aiExplainerEnabled : true;
      const savedApiKey = result.openaiApiKey || '';
      const summaries = result.savedSummaries || [];
      setIsEnabled(enabled);
      setApiKey(savedApiKey);
      setIsApiKeySaved(!!savedApiKey);
      setSavedSummaries(summaries);
    });
  }, []);

  // Listen for storage changes to update summaries
  useEffect(() => {
    const handleStorageChange = (changes) => {
      if (changes.savedSummaries) {
        setSavedSummaries(changes.savedSummaries.newValue || []);
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, []);

  // Handle toggle button click
  const handleToggle = async () => {
    const newState = !isEnabled;
    setIsEnabled(newState);
    
    // Save to storage
    await chrome.storage.local.set({ aiExplainerEnabled: newState });
    
    // Send message to content script
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'setEnabled',
          enabled: newState
        });
      }
    } catch (error) {
      console.log('Content script not ready yet or tab not accessible');
    }
  };

  // Handle API key save
  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      alert('Please enter a valid API key');
      return;
    }

    setIsLoading(true);
    try {
      await chrome.storage.local.set({ openaiApiKey: apiKey.trim() });
      setIsApiKeySaved(true);
      
      // Send message to content script to show the icon
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          await chrome.tabs.sendMessage(tab.id, {
            action: 'showIcon',
            apiKey: apiKey.trim()
          });
        }
      } catch (error) {
        console.log('Content script not ready yet or tab not accessible');
      }
    } catch (error) {
      console.error('Error saving API key:', error);
      alert('Error saving API key. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle API key clear
  const handleClearApiKey = async () => {
    setIsLoading(true);
    try {
      await chrome.storage.local.remove(['openaiApiKey']);
      setApiKey('');
      setIsApiKeySaved(false);
      
      // Send message to content script to hide the icon
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          await chrome.tabs.sendMessage(tab.id, {
            action: 'hideIcon'
          });
        }
      } catch (error) {
        console.log('Content script not ready yet or tab not accessible');
      }
    } catch (error) {
      console.error('Error clearing API key:', error);
      alert('Error clearing API key. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle delete summary
  const handleDeleteSummary = async (summaryId) => {
    try {
      const updatedSummaries = savedSummaries.filter(summary => summary.id !== summaryId);
      await chrome.storage.local.set({ savedSummaries: updatedSummaries });
      setSavedSummaries(updatedSummaries);
    } catch (error) {
      console.error('Error deleting summary:', error);
      alert('Error deleting summary. Please try again.');
    }
  };

  // Handle share summary
  const handleShareSummary = async (summary) => {
    const shareText = `AI Summary of "${summary.title}":\n\n${summary.summary}\n\nOriginal page: ${summary.url}`;
    
    try {
      await navigator.clipboard.writeText(shareText);
      alert('Summary copied to clipboard! You can now paste it anywhere.');
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      alert('Error copying to clipboard. Please try again.');
    }
  };

  // Format date
  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Truncate text
  const truncateText = (text, maxLength = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="popup-container">
      <div className="popup-content">
        {/* Navigation Tabs */}
        <div className="popup-tabs">
          <button 
            className={`tab-button ${activeTab === 'main' ? 'active' : ''}`}
            onClick={() => setActiveTab('main')}
          >
            ⚙️ Settings
          </button>
          <button 
            className={`tab-button ${activeTab === 'summaries' ? 'active' : ''}`}
            onClick={() => setActiveTab('summaries')}
          >
            📚 Summaries ({savedSummaries.length})
          </button>
        </div>

        {/* Main Settings Tab */}
        {activeTab === 'main' && (
          <>
            <div className="popup-header">
              <h2>AI Explainer</h2>
              <p>Extract and analyze web page content with AI</p>
            </div>
            
            <div className="toggle-section">
              <label className="toggle-label">
                <span>Enable Extension</span>
                <button 
                  className={`toggle-button ${isEnabled ? 'enabled' : 'disabled'}`}
                  onClick={handleToggle}
                >
                  <div className={`toggle-slider ${isEnabled ? 'enabled' : 'disabled'}`}></div>
                </button>
              </label>
              
              <div className="status-text">
                {isEnabled ? 'Extension is active' : 'Extension is disabled'}
              </div>
            </div>

            <div className="api-key-section">
              <h3>OpenAI API Key</h3>
              <div className="api-key-input-group">
                <input
                  type="password"
                  placeholder="Enter your OpenAI API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="api-key-input"
                  disabled={isLoading}
                />
                <div className="api-key-buttons">
                  {!isApiKeySaved ? (
                    <button 
                      onClick={handleSaveApiKey}
                      disabled={isLoading || !apiKey.trim()}
                      className="save-button"
                    >
                      {isLoading ? 'Saving...' : 'Save'}
                    </button>
                  ) : (
                    <button 
                      onClick={handleClearApiKey}
                      disabled={isLoading}
                      className="clear-button"
                    >
                      {isLoading ? 'Clearing...' : 'Clear'}
                    </button>
                  )}
                </div>
              </div>
              <div className="api-key-status">
                {isApiKeySaved ? (
                  <span className="status-success">✅ API key saved</span>
                ) : (
                  <span className="status-warning">⚠️ API key required to use AI features</span>
                )}
              </div>
            </div>
            
            <div className="instructions">
              <p>💡 Click the 🤖 icon on any webpage to extract and summarize its content</p>
              {!isApiKeySaved && (
                <p className="warning-text">⚠️ Please save your OpenAI API key to enable AI summarization</p>
              )}
            </div>
          </>
        )}

        {/* Saved Summaries Tab */}
        {activeTab === 'summaries' && (
          <div className="summaries-section">
            <div className="summaries-header">
              <h2>Saved Summaries</h2>
              <p>Your AI-generated summaries</p>
            </div>

            {savedSummaries.length === 0 ? (
              <div className="empty-summaries">
                <div className="empty-icon">📚</div>
                <p>No saved summaries yet</p>
                <p className="empty-subtitle">Generate summaries using the 🤖 icon on web pages</p>
              </div>
            ) : (
              <div className="summaries-list">
                {savedSummaries.map((summary) => (
                  <div key={summary.id} className="summary-item">
                    <div className="summary-header">
                      <h3 className="summary-title">{truncateText(summary.title, 50)}</h3>
                      <div className="summary-actions">
                        <button 
                          className="action-button share-button"
                          onClick={() => handleShareSummary(summary)}
                          title="Share summary"
                        >
                          📤
                        </button>
                        <button 
                          className="action-button delete-button"
                          onClick={() => handleDeleteSummary(summary.id)}
                          title="Delete summary"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                    
                    <div className="summary-content">
                      <p className="summary-text">{truncateText(summary.summary, 120)}</p>
                    </div>
                    
                    <div className="summary-footer">
                      <span className="summary-date">{formatDate(summary.timestamp)}</span>
                      <a 
                        href={summary.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="summary-link"
                      >
                        🔗 View Page
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Popup;
