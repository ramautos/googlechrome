/**
 * Basic Extension Tests
 * Tests core extension functionality and Chrome API interactions
 */

describe('Chrome Extension Core', () => {
  
  describe('Chrome APIs', () => {
    test('chrome.storage.local should be available', () => {
      expect(chrome.storage.local).toBeDefined();
      expect(chrome.storage.local.get).toBeInstanceOf(Function);
      expect(chrome.storage.local.set).toBeInstanceOf(Function);
    });

    test('chrome.runtime should be available', () => {
      expect(chrome.runtime).toBeDefined();
      expect(chrome.runtime.sendMessage).toBeInstanceOf(Function);
    });

    test('should handle storage operations', async () => {
      // Test setting data
      await chrome.storage.local.set({ testKey: 'testValue' });
      expect(chrome.storage.local.set).toHaveBeenCalledWith({ testKey: 'testValue' });

      // Test getting data
      const result = await chrome.storage.local.get('testKey');
      expect(chrome.storage.local.get).toHaveBeenCalledWith('testKey');
      expect(result).toBeDefined();
    });
  });

  describe('Message Passing', () => {
    test('should send runtime messages', async () => {
      const message = { action: 'test', data: 'hello' };
      const response = await chrome.runtime.sendMessage(message);
      
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(message);
      expect(response).toEqual({ success: true });
    });

    test('should handle message listeners', () => {
      const listener = jest.fn();
      chrome.runtime.onMessage.addListener(listener);
      
      expect(chrome.runtime.onMessage.addListener).toHaveBeenCalledWith(listener);
    });
  });

  describe('Tab Operations', () => {
    test('should query active tabs', async () => {
      const tabs = await chrome.tabs.query({ active: true });
      
      expect(chrome.tabs.query).toHaveBeenCalledWith({ active: true });
      expect(Array.isArray(tabs)).toBe(true);
      expect(tabs.length).toBeGreaterThan(0);
    });

    test('should send messages to tabs', async () => {
      const tabId = 1;
      const message = { action: 'inject' };
      
      const response = await chrome.tabs.sendMessage(tabId, message);
      
      expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(tabId, message);
      expect(response).toEqual({ success: true });
    });
  });

  describe('Extension Actions', () => {
    test('should set badge text', () => {
      chrome.action.setBadgeText({ text: '5' });
      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({ text: '5' });
    });

    test('should set badge background color', () => {
      chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({ color: '#FF0000' });
    });
  });

});

describe('Webhook Integration', () => {
  
  beforeEach(() => {
    fetch.mockClear();
  });

  test('should make webhook requests', async () => {
    const webhookUrl = 'https://test.webhook.com/endpoint';
    const payload = { data: 'test payload' };

    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, processedData: 'result' })
    });

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    expect(fetch).toHaveBeenCalledWith(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    expect(result).toEqual({ success: true, processedData: 'result' });
  });

  test('should handle webhook errors', async () => {
    const webhookUrl = 'https://test.webhook.com/endpoint';
    
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error'
    });

    const response = await fetch(webhookUrl);
    
    expect(response.ok).toBe(false);
    expect(response.status).toBe(500);
  });

  test('should handle network errors', async () => {
    const webhookUrl = 'https://test.webhook.com/endpoint';
    
    fetch.mockRejectedValueOnce(new Error('Network error'));

    await expect(fetch(webhookUrl)).rejects.toThrow('Network error');
  });

});

describe('DOM Manipulation', () => {
  
  test('should find popup elements', () => {
    const statusEl = document.getElementById('status');
    const processBtn = document.getElementById('process-btn');
    const resultsEl = document.getElementById('results');
    
    expect(statusEl).toBeTruthy();
    expect(processBtn).toBeTruthy();
    expect(resultsEl).toBeTruthy();
  });

  test('should update status element', () => {
    const statusEl = document.getElementById('status');
    statusEl.textContent = 'Processing...';
    
    expect(statusEl.textContent).toBe('Processing...');
  });

  test('should show/hide loading indicator', () => {
    const loadingEl = document.getElementById('loading');
    
    // Show loading
    loadingEl.style.display = 'block';
    expect(loadingEl.style.display).toBe('block');
    
    // Hide loading
    loadingEl.style.display = 'none';
    expect(loadingEl.style.display).toBe('none');
  });

  test('should handle button clicks', () => {
    const processBtn = document.getElementById('process-btn');
    const clickHandler = jest.fn();
    
    processBtn.addEventListener('click', clickHandler);
    processBtn.click();
    
    expect(clickHandler).toHaveBeenCalled();
  });

});

describe('Data Processing', () => {
  
  test('should process valid JSON data', () => {
    const validJson = '{"name": "John", "email": "john@example.com"}';
    const parsed = JSON.parse(validJson);
    
    expect(parsed).toEqual({ name: "John", email: "john@example.com" });
  });

  test('should handle invalid JSON gracefully', () => {
    const invalidJson = '{"name": "John", "email":}';
    
    expect(() => JSON.parse(invalidJson)).toThrow();
  });

  test('should validate webhook URLs', () => {
    const validUrls = [
      'https://webhook.example.com',
      'https://n8n.mydomain.com/webhook/abc123',
      'http://localhost:5678/webhook/test'
    ];
    
    const invalidUrls = [
      'not-a-url',
      'ftp://example.com',
      'javascript:alert("xss")'
    ];
    
    validUrls.forEach(url => {
      expect(url).toMatch(/^https?:\/\/.+/);
    });
    
    invalidUrls.forEach(url => {
      expect(url).not.toMatch(/^https?:\/\/.+/);
    });
  });

});

describe('Error Handling', () => {
  
  test('should handle storage errors', async () => {
    chrome.storage.local.get.mockRejectedValueOnce(new Error('Storage error'));
    
    try {
      await chrome.storage.local.get('testKey');
    } catch (error) {
      expect(error.message).toBe('Storage error');
    }
  });

  test('should handle runtime errors', () => {
    chrome.runtime.lastError = { message: 'Runtime error occurred' };
    
    expect(chrome.runtime.lastError.message).toBe('Runtime error occurred');
    
    // Clean up
    chrome.runtime.lastError = null;
  });

  test('should validate required fields', () => {
    const requiredFields = ['webhookUrl', 'apiKey'];
    const data = { webhookUrl: 'https://example.com' };
    
    const missingFields = requiredFields.filter(field => !data[field]);
    expect(missingFields).toContain('apiKey');
  });

});