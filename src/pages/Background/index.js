// Background script for AI Explainer extension
console.log('AI Explainer background script loaded');

// Initialize storage with default enabled state
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ aiExplainerEnabled: true });
  console.log('AI Explainer extension installed and enabled by default');
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getEnabled') {
    chrome.storage.local.get(['aiExplainerEnabled'], (result) => {
      const enabled = result.aiExplainerEnabled !== undefined ? result.aiExplainerEnabled : true;
      sendResponse({ enabled });
    });
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'setEnabled') {
    chrome.storage.local.set({ aiExplainerEnabled: request.enabled }, () => {
      sendResponse({ success: true });
    });
    return true; // Keep message channel open for async response
  }
});
