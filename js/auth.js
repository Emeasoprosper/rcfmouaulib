// ============================================
// UNIFIED AUTHENTICATION SYSTEM
// Place this in a new file: js/auth.js
// ============================================
  const AuthState = {
    user: null,
    isAdmin: false
  };

// ===== CONFIGURATION =====
const CONFIG = {
  // Google Sheets Backend
  SHEETS_URL: 'https://script.google.com/macros/s/AKfycbx768100dDw29LajLrayNY3Bm19pmvz-5NtUQ5T2mBTFJCeQCTFNz9mv1GFcVIRblfsBQ/exec',
  
  // Supabase Backend
  SUPABASE_URL: 'https://srmipiwjzcbddlanmipt.supabase.co',
 SUPABASE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNybWlwaXdqemNiZGRsYW5taXB0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5NDU5ODEsImV4cCI6MjA4MDUyMTk4MX0.K69qmwxVhri_HtAbGXOKnSq1zx_50om3Nb5CMSf4pDM',
  
  // Storage Keys
  STORAGE: {
    USER: 'rcfLibraryUser',
    EMAIL: 'rcfLibraryEmail',
    SESSION: 'rcfLibrarySession',
    ADMIN: 'rcfLibraryAdmin'
  }
};

// ===== INITIALIZE SUPABASE =====
let supabase = null;

function initSupabase() {
  try {
    if (window.supabase && window.supabase.createClient) {
      supabase = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
      console.log('✅ Supabase initialized');
      return true;
    } else {
      console.warn('⚠️ Supabase library not loaded');
      return false;
    }
  } catch (error) {
    console.error('❌ Supabase init error:', error);
    return false;
  }
}

// ===== AUTHENTICATION CLASS =====
class AuthSystem {
  constructor() {
    this.user = null;
    this.isAuthenticated = false;
    this.init();
  }

  // Initialize auth system
  init() {
    // Check if user is already signed in
    const storedUser = localStorage.getItem(CONFIG.STORAGE.USER);
    const storedEmail = localStorage.getItem(CONFIG.STORAGE.EMAIL);
    const sessionUser = sessionStorage.getItem(CONFIG.STORAGE.USER);
    
    if (storedUser && storedEmail) {
      this.user = {
        name: storedUser,
        email: storedEmail
      };
      this.isAuthenticated = true;
      
      // Ensure session storage is also set
      if (!sessionUser) {
        sessionStorage.setItem(CONFIG.STORAGE.USER, storedUser);
        sessionStorage.setItem(CONFIG.STORAGE.EMAIL, storedEmail);
      }
      
      console.log('✅ User session restored:', this.user.name);
    }
    
    // Initialize Supabase if available
    initSupabase();
  }

  // Sign In Method
  async signIn(email, password) {
    try {
      console.log('🔐 Signing in:', email);
      
      // Validate inputs
      if (!email || !email.includes('@')) {
        throw new Error('Please enter a valid email address');
      }
      
      if (!password || password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }
      
      // Try Google Sheets authentication
      const result = await this.signInWithSheets(email, password);

      if (result && result.success) {
        // Normalize returned data safely
        const payload = result.data || result || {};
        const name = (payload && (payload.name || payload.fullName)) || result.name || result.email || '';
        const mail = (payload && (payload.email)) || result.email || email;

        const userData = {
          name: name,
          email: mail
        };

        // Save session
        this.saveSession(userData);

        // Save FCM token if available
        await this.saveFCMToken(userData.email, userData.name);

        return { success: true, data: payload };
      } else {
        throw new Error((result && (result.message || result.error)) || 'Invalid credentials');
      }
      
    } catch (error) {
      console.error('❌ Sign in error:', error);
      return { success: false, error: error.message };
    }
  }

  // Sign In with Google Sheets
  async signInWithSheets(email, password) {
    try {
      const formData = new URLSearchParams();
      formData.append('action', 'signin');
      formData.append('email', email.toLowerCase().trim());
      formData.append('password', password);
      
      const response = await fetch(CONFIG.SHEETS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
        redirect: 'follow',
        mode: 'cors'
      });
      
      if (!response.ok) {
        throw new Error('Network response failed');
      }
      
      const text = await response.text();
      const result = JSON.parse(text);
      
      return result;
      
    } catch (error) {
      console.error('❌ Sheets sign in error:', error);
      throw error;
    }
  }

  // Register Method
  async register(name, email, password) {
    try {
      console.log('📝 Registering:', email);
      
      // Validate inputs
      if (!name || name.trim().length < 2) {
        throw new Error('Please enter your full name');
      }
      
      if (!email || !email.includes('@')) {
        throw new Error('Please enter a valid email address');
      }
      
      if (!password || password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }
      
      // Register with Google Sheets
      const result = await this.registerWithSheets(name, email, password);
      
      if (result.success) {
        // Auto sign in
        this.saveSession(name, email);
        
        // Save FCM token if available
        await this.saveFCMToken(email, name);
        
        return { success: true, data: { name, email } };
      } else {
        throw new Error(result.message || 'Registration failed');
      }
      
    } catch (error) {
      console.error('❌ Registration error:', error);
      return { success: false, error: error.message };
    }
  }

  // Register with Google Sheets
  async registerWithSheets(name, email, password) {
    try {
      const formData = new URLSearchParams();
      formData.append('action', 'register');
      formData.append('name', name.trim());
      formData.append('email', email.toLowerCase().trim());
      formData.append('password', password);
      
      const response = await fetch(CONFIG.SHEETS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
        redirect: 'follow',
        mode: 'cors'
      });
      
      if (!response.ok) {
        throw new Error('Network response failed');
      }
      
      const text = await response.text();
      const result = JSON.parse(text);
      
      return result;
      
    } catch (error) {
      console.error('❌ Sheets registration error:', error);
      throw error;
    }
  }

  // Save Session
  saveSession(userData) {
    // Store in BOTH formats for compatibility
    localStorage.setItem('rcfLibraryUser', userData.name);
    localStorage.setItem('rcfLibraryEmail', userData.email);
    localStorage.setItem(CONFIG.STORAGE.SESSION, JSON.stringify(userData));

    sessionStorage.setItem('rcfLibraryUser', userData.name);
    sessionStorage.setItem('rcfLibraryEmail', userData.email);
    sessionStorage.setItem(CONFIG.STORAGE.SESSION, JSON.stringify(userData));

    this.user = userData;
    this.isAuthenticated = true;

    

    window.dispatchEvent(
      new CustomEvent('authStateChanged', {
        detail: { user: userData }
      })
    );

    console.log('✅ Session saved:', userData);
  }


  // Save FCM Token
  async saveFCMToken(email, name) {
    try {
      // Check if FCM token exists in localStorage
      const fcmToken = localStorage.getItem('fcmToken');
      
      if (!fcmToken) {
        console.log('ℹ️ No FCM token available yet');
        return;
      }
      
      console.log('💾 Saving FCM token for:', email);
      
      const formData = new URLSearchParams();
      formData.append('action', 'saveFCMToken');
      formData.append('email', email);
      formData.append('name', name);
      formData.append('token', fcmToken);
      
      const response = await fetch(CONFIG.SHEETS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString()
      });
      
      const result = await response.json();
      
      if (result.success) {
        console.log('✅ FCM token saved');
      }
      
    } catch (error) {
      console.error('❌ FCM save error:', error);
    }
  }

  // Sign Out
  async signOut() {
    try {
      // Clear storage
      localStorage.removeItem(CONFIG.STORAGE.USER);
      localStorage.removeItem(CONFIG.STORAGE.EMAIL);
      localStorage.removeItem(CONFIG.STORAGE.ADMIN);
      sessionStorage.removeItem(CONFIG.STORAGE.USER);
      sessionStorage.removeItem(CONFIG.STORAGE.EMAIL);
      
      // Clear internal state
      this.user = null;
      this.isAuthenticated = false;
      
      console.log('✅ User signed out');
      
      // Trigger custom event
      window.dispatchEvent(new CustomEvent('authStateChanged', {
        detail: { isAuthenticated: false, user: null }
      }));
      
      return { success: true };
      
    } catch (error) {
      console.error('❌ Sign out error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get Current User
  getCurrentUser() {
    if (this.isAuthenticated && this.user) {
      return this.user;
    }
    
    // Try to restore from storage
    const storedUser = localStorage.getItem(CONFIG.STORAGE.USER);
    const storedEmail = localStorage.getItem(CONFIG.STORAGE.EMAIL);
    
    if (storedUser && storedEmail) {
      this.user = { name: storedUser, email: storedEmail };
      this.isAuthenticated = true;
      return this.user;
    }
    
    return null;
  }

  // Check if user is authenticated
  isSignedIn() {
    return this.isAuthenticated && this.user !== null;
  }
}

// ===== INITIALIZE AUTH SYSTEM =====
const Auth = new AuthSystem();

// Make it globally available
window.Auth = Auth;

// ===== HELPER FUNCTIONS =====

// Show loading overlay
function showLoading(message = 'Loading...') {
  let overlay = document.getElementById('authLoadingOverlay');
  
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'authLoadingOverlay';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(4px);
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    overlay.innerHTML = `
      <div style="background: white; border-radius: 16px; padding: 2rem; text-align: center; max-width: 300px;">
        <div style="width: 48px; height: 48px; border: 4px solid #e5e7eb; border-top-color: #3b82f6; border-radius: 50%; margin: 0 auto 1rem; animation: spin 1s linear infinite;"></div>
        <p style="color: #374151; font-weight: 600;" id="loadingMessage">${message}</p>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    // Add animation
    const style = document.createElement('style');
    style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
    document.head.appendChild(style);
  } else {
    overlay.querySelector('#loadingMessage').textContent = message;
    overlay.style.display = 'flex';
  }
}

// Hide loading overlay
function hideLoading() {
  const overlay = document.getElementById('authLoadingOverlay');
  if (overlay) {
    overlay.style.display = 'none';
  }
}

// Show message
function showMessage(message, type = 'success') {
  const messageDiv = document.createElement('div');
  messageDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'success' ? '#10b981' : '#ef4444'};
    color: white;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 10001;
    font-weight: 600;
    animation: slideIn 0.3s ease;
  `;
  
  messageDiv.textContent = message;
  document.body.appendChild(messageDiv);
  
  setTimeout(() => {
    messageDiv.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => messageDiv.remove(), 300);
  }, 3000);
}

// Export functions
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.showMessage = showMessage;

console.log('✅ Auth System Loaded');
console.log('📱 Current User:', Auth.getCurrentUser());