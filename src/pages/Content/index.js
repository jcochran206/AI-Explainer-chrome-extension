// Content script for AI Explainer extension
let isEnabled = true;
let apiKey = '';
let icon = null;

// Create floating circle icon
function createFloatingIcon() {
  // Check if API key exists before creating icon
  chrome.storage.local.get(['openaiApiKey'], (result) => {
    if (result.openaiApiKey) {
      apiKey = result.openaiApiKey;
      showIcon();
    }
  });
}

function showIcon() {
  if (icon) return; // Icon already exists
  
  icon = document.createElement('div');
  icon.id = 'ai-explainer-icon';
  icon.innerHTML = '🤖';
  icon.style.cssText = `
    position: fixed;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    width: 50px;
    height: 50px;
    background: #3396D3;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    cursor: pointer;
    z-index: 10000;
    box-shadow: 0 4px 12px rgba(51, 150, 211, 0.3);
    transition: all 0.3s ease;
    user-select: none;
    border: 2px solid #ffffff;
  `;

  // Hover effects
  icon.addEventListener('mouseenter', () => {
    icon.style.transform = 'translateY(-50%) scale(1.1)';
    icon.style.boxShadow = '0 6px 20px rgba(51, 150, 211, 0.4)';
  });

  icon.addEventListener('mouseleave', () => {
    icon.style.transform = 'translateY(-50%) scale(1)';
    icon.style.boxShadow = '0 4px 12px rgba(51, 150, 211, 0.3)';
  });

  // Click handler
  icon.addEventListener('click', handleIconClick);
  
  document.body.appendChild(icon);
}

function hideIcon() {
  if (icon) {
    icon.remove();
    icon = null;
  }
}

// Handle icon click - extract text and show dialog with AI summary
async function handleIconClick() {
  if (!isEnabled || !apiKey) return;
  
  const extractedText = extractPageText();
  showLoadingDialog();
  
  try {
    const summary = await generateAISummary(extractedText);
    showSummaryDialog(extractedText, summary);
  } catch (error) {
    console.error('Error generating summary:', error);
    showErrorDialog(error.message);
  }
}

// Extract text from the current page
function extractPageText() {
  // Remove script and style elements
  const scripts = document.querySelectorAll('script, style, noscript, iframe, img, svg, canvas');
  scripts.forEach(el => el.remove());
  
  // Get main content areas
  const mainContent = document.querySelector('main, article, .content, .post, .entry, #content, #main');
  let text = '';
  
  if (mainContent) {
    text = mainContent.innerText || mainContent.textContent;
  } else {
    // Fallback to body text
    text = document.body.innerText || document.body.textContent;
  }
  
  // Clean up the text
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim()
    .substring(0, 4000); // Limit to 4000 characters for API
    
  return text || 'No text content found on this page.';
}

// Generate AI summary using OpenAI API
async function generateAISummary(text) {
  const prompt = `Please provide a concise summary of the following text in 2-3 sentences. Focus on the main points and key information:

${text}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 200,
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to generate summary');
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

// Show loading dialog
function showLoadingDialog() {
  const dialog = createDialog('Generating AI Summary...', `
    <div style="text-align: center; padding: 40px 20px;">
      <div style="font-size: 24px; margin-bottom: 16px;">🤖</div>
      <div style="font-size: 16px; color: #64748b; margin-bottom: 8px;">Analyzing page content...</div>
      <div style="font-size: 14px; color: #9ca3af;">This may take a few seconds</div>
    </div>
  `);
  
  return dialog;
}

// Show summary dialog with AI-generated content and action buttons
function showSummaryDialog(originalText, summary) {
  // Remove loading dialog
  const loadingDialog = document.getElementById('ai-explainer-dialog');
  if (loadingDialog) {
    loadingDialog.remove();
  }

  const dialog = createDialog('AI Summary', `
    <div style="margin-bottom: 20px;">
      <h4 style="margin: 0 0 12px 0; color: #0f172a; font-size: 16px; font-weight: 600;">🤖 AI Summary</h4>
      <div style="background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 16px;">
        <p style="margin: 0; line-height: 1.6; color: #374151;">${summary}</p>
      </div>
    </div>
    
    <div style="margin-bottom: 20px;">
      <h4 style="margin: 0 0 12px 0; color: #0f172a; font-size: 16px; font-weight: 600;">📄 Original Content</h4>
      <div style="background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; max-height: 200px; overflow-y: auto;">
        <p style="margin: 0; line-height: 1.6; color: #64748b; white-space: pre-wrap; font-size: 13px;">${originalText}</p>
      </div>
    </div>
    
    <div style="display: flex; gap: 12px; margin-bottom: 16px;">
      <button id="save-summary" style="flex: 1; padding: 12px 16px; background: #000000; color: white; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s ease; font-family: inherit;">
        💾 Save Summary
      </button>
      <button id="share-summary" style="flex: 1; padding: 12px 16px; background: #000000; color: white; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s ease; font-family: inherit;">
        📤 Share Summary
      </button>
    </div>
    
    <div style="text-align: center; color: #9ca3af; font-size: 12px;">
      Powered by OpenAI GPT-4o-mini
    </div>
  `);

  // Add event listeners for save and share buttons
  const saveButton = dialog.querySelector('#save-summary');
  const shareButton = dialog.querySelector('#share-summary');

  saveButton.addEventListener('click', () => {
    saveSummary(summary, originalText, window.location.href, document.title);
    saveButton.textContent = '✅ Saved!';
    saveButton.style.background = '#059669';
    saveButton.disabled = true;
  });

  shareButton.addEventListener('click', () => {
    shareSummary(summary, window.location.href, document.title);
  });

  // Add hover effects
  saveButton.addEventListener('mouseenter', () => {
    if (!saveButton.disabled) {
      saveButton.style.background = '#1a1a1a';
      saveButton.style.transform = 'translateY(-1px)';
      saveButton.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
    }
  });

  saveButton.addEventListener('mouseleave', () => {
    if (!saveButton.disabled) {
      saveButton.style.background = '#000000';
      saveButton.style.transform = 'translateY(0)';
      saveButton.style.boxShadow = 'none';
    }
  });

  shareButton.addEventListener('mouseenter', () => {
    shareButton.style.background = '#1a1a1a';
    shareButton.style.transform = 'translateY(-1px)';
    shareButton.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
  });

  shareButton.addEventListener('mouseleave', () => {
    shareButton.style.background = '#000000';
    shareButton.style.transform = 'translateY(0)';
    shareButton.style.boxShadow = 'none';
  });
}

// Save summary to Chrome storage
async function saveSummary(summary, originalText, url, title) {
  try {
    const summaryData = {
      id: Date.now().toString(),
      summary: summary,
      originalText: originalText,
      url: url,
      title: title,
      timestamp: new Date().toISOString(),
      pageUrl: window.location.href
    };

    // Get existing summaries
    const result = await chrome.storage.local.get(['savedSummaries']);
    const savedSummaries = result.savedSummaries || [];
    
    // Add new summary
    savedSummaries.unshift(summaryData); // Add to beginning
    
    // Limit to 50 summaries to prevent storage overflow
    if (savedSummaries.length > 50) {
      savedSummaries.splice(50);
    }
    
    // Save back to storage
    await chrome.storage.local.set({ savedSummaries: savedSummaries });
    
    console.log('Summary saved successfully');
  } catch (error) {
    console.error('Error saving summary:', error);
    alert('Error saving summary. Please try again.');
  }
}

// Share summary
function shareSummary(summary, url, title) {
  const shareText = `AI Summary of "${title}":\n\n${summary}\n\nOriginal page: ${url}`;
  
  if (navigator.share) {
    // Use native sharing if available
    navigator.share({
      title: `AI Summary: ${title}`,
      text: shareText,
      url: url
    }).catch(error => {
      console.log('Error sharing:', error);
      fallbackShare(shareText);
    });
  } else {
    // Fallback to clipboard copy
    fallbackShare(shareText);
  }
}

// Fallback sharing method
function fallbackShare(shareText) {
  navigator.clipboard.writeText(shareText).then(() => {
    alert('Summary copied to clipboard! You can now paste it anywhere.');
  }).catch(() => {
    // Final fallback - create temporary textarea
    const textarea = document.createElement('textarea');
    textarea.value = shareText;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    alert('Summary copied to clipboard! You can now paste it anywhere.');
  });
}

// Show error dialog
function showErrorDialog(errorMessage) {
  // Remove loading dialog
  const loadingDialog = document.getElementById('ai-explainer-dialog');
  if (loadingDialog) {
    loadingDialog.remove();
  }

  const dialog = createDialog('Error', `
    <div style="text-align: center; padding: 20px;">
      <div style="font-size: 24px; margin-bottom: 16px;">❌</div>
      <div style="font-size: 16px; color: #dc2626; margin-bottom: 12px;">Failed to generate summary</div>
      <div style="font-size: 14px; color: #64748b;">${errorMessage}</div>
    </div>
  `);
}

// Create dialog with common functionality
function createDialog(title, content) {
  // Remove existing dialog if any
  const existingDialog = document.getElementById('ai-explainer-dialog');
  if (existingDialog) {
    existingDialog.remove();
  }

  const dialog = document.createElement('div');
  dialog.id = 'ai-explainer-dialog';
  dialog.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90%;
    max-width: 600px;
    max-height: 80vh;
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
    z-index: 10001;
    padding: 24px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    border: 1px solid #e2e8f0;
  `;

  dialog.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
      <h3 style="margin: 0; color: #0f172a; font-size: 18px; font-weight: 600;">${title}</h3>
      <button id="close-dialog" style="background: none; border: none; font-size: 24px; cursor: pointer; color: #64748b; padding: 4px; border-radius: 4px; transition: all 0.2s ease;">×</button>
    </div>
    <div style="flex: 1; overflow-y: auto;">
      ${content}
    </div>
  `;

  // Close button functionality
  const closeButton = dialog.querySelector('#close-dialog');
  closeButton.addEventListener('click', () => {
    dialog.remove();
  });

  // Close button hover effect
  closeButton.addEventListener('mouseenter', () => {
    closeButton.style.background = '#f1f5f9';
    closeButton.style.color = '#0f172a';
  });

  closeButton.addEventListener('mouseleave', () => {
    closeButton.style.background = 'none';
    closeButton.style.color = '#64748b';
  });

  // Close on outside click
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      dialog.remove();
    }
  });

  // Close on escape key
  document.addEventListener('keydown', function closeOnEscape(e) {
    if (e.key === 'Escape') {
      dialog.remove();
      document.removeEventListener('keydown', closeOnEscape);
    }
  });

  document.body.appendChild(dialog);
  return dialog;
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'setEnabled') {
    isEnabled = request.enabled;
    if (icon) {
      icon.style.opacity = isEnabled ? '1' : '0.5';
      icon.style.pointerEvents = isEnabled ? 'auto' : 'none';
    }
    sendResponse({ success: true });
  } else if (request.action === 'showIcon') {
    apiKey = request.apiKey;
    showIcon();
    sendResponse({ success: true });
  } else if (request.action === 'hideIcon') {
    hideIcon();
    apiKey = '';
    sendResponse({ success: true });
  }
});

// Initialize the floating icon when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createFloatingIcon);
} else {
  createFloatingIcon();
}
