/**
 * Jest Test Setup for Chrome Extension
 * Provides mock implementations of Chrome Extension APIs
 */

// Mock Chrome Extension APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn((message, callback) => {
      // Simulate async response
      if (callback) {
        setTimeout(() => callback({ success: true }), 10);
      }
      return Promise.resolve({ success: true });
    }),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn(),
      hasListener: jest.fn(() => false)
    },
    getURL: jest.fn((path) => `chrome-extension://test-id/${path}`),
    reload: jest.fn(),
    lastError: null,
    id: 'test-extension-id'
  },
  
  storage: {
    local: {
      get: jest.fn((keys, callback) => {
        const mockData = {
          webhookUrl: 'https://test.webhook.com',
          lastProcessed: Date.now() - 3600000,
          userSettings: { theme: 'light' }
        };
        
        const result = typeof keys === 'string' 
          ? { [keys]: mockData[keys] }
          : Array.isArray(keys)
          ? keys.reduce((acc, key) => ({ ...acc, [key]: mockData[key] }), {})
          : mockData;
        
        if (callback) callback(result);
        return Promise.resolve(result);
      }),
      
      set: jest.fn((items, callback) => {
        if (callback) callback();
        return Promise.resolve();
      }),
      
      remove: jest.fn((keys, callback) => {
        if (callback) callback();
        return Promise.resolve();
      }),
      
      clear: jest.fn((callback) => {
        if (callback) callback();
        return Promise.resolve();
      })
    }
  },
  
  tabs: {
    query: jest.fn((queryInfo, callback) => {
      const mockTabs = [{
        id: 1,
        url: 'https://example.com',
        title: 'Example Page',
        active: true,
        windowId: 1
      }];
      
      if (callback) callback(mockTabs);
      return Promise.resolve(mockTabs);
    }),
    
    sendMessage: jest.fn((tabId, message, callback) => {
      if (callback) callback({ success: true });
      return Promise.resolve({ success: true });
    }),
    
    create: jest.fn((createProperties, callback) => {
      const mockTab = {
        id: Date.now(),
        url: createProperties.url,
        title: 'New Tab',
        active: createProperties.active !== false
      };
      
      if (callback) callback(mockTab);
      return Promise.resolve(mockTab);
    })
  },
  
  action: {
    setBadgeText: jest.fn(),
    setBadgeBackgroundColor: jest.fn(),
    setTitle: jest.fn(),
    setIcon: jest.fn()
  }
};

// Mock DOM APIs commonly used in extensions
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ success: true, data: 'mock response' }),
    text: () => Promise.resolve('mock response text')
  })
);

// Mock window.location for popup tests
Object.defineProperty(window, 'location', {
  value: {
    href: 'chrome-extension://test-id/popup.html',
    origin: 'chrome-extension://test-id',
    reload: jest.fn()
  },
  writable: true
});

// Suppress console warnings in tests unless debugging
if (!process.env.DEBUG_TESTS) {
  global.console = {
    ...console,
    warn: jest.fn(),
    error: jest.fn()
  };
}

// Custom matchers for Chrome Extension testing
expect.extend({
  toHaveBeenCalledWithChromeMessage(received, expectedMessage) {
    const pass = received.mock.calls.some(call => 
      JSON.stringify(call[0]) === JSON.stringify(expectedMessage)
    );
    
    if (pass) {
      return {
        message: () => `Expected chrome.runtime.sendMessage not to be called with ${JSON.stringify(expectedMessage)}`,
        pass: true
      };
    } else {
      return {
        message: () => `Expected chrome.runtime.sendMessage to be called with ${JSON.stringify(expectedMessage)}`,
        pass: false
      };
    }
  }
});

// Setup DOM elements commonly used in popup
document.body.innerHTML = `
  <div id="popup-container">
    <div id="status"></div>
    <button id="process-btn">Process</button>
    <div id="results"></div>
    <div id="loading" style="display: none;">Loading...</div>
  </div>
`;

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
  
  // Reset DOM to initial state
  const statusEl = document.getElementById('status');
  if (statusEl) statusEl.textContent = '';
  
  const resultsEl = document.getElementById('results');
  if (resultsEl) resultsEl.innerHTML = '';
  
  const loadingEl = document.getElementById('loading');
  if (loadingEl) loadingEl.style.display = 'none';
});

console.log('🧪 Chrome Extension test environment initialized');