// ============================================
// COMPLETE AUTH UI & SECURITY SYSTEM
// Place this in: js/auth-ui.js
// ============================================

(function() {
  'use strict';

  // ===== ANTI-SPAM CLICK PROTECTION =====
  const clickTracker = {
    counts: new Map(),
    timeouts: new Map(),
    maxClicks: 3,
    timeWindow: 2000, // 2 seconds
    
    track(buttonId) {
      const now = Date.now();
      
      if (!this.counts.has(buttonId)) {
        this.counts.set(buttonId, []);
      }
      
      const clicks = this.counts.get(buttonId);
      clicks.push(now);
      
      // Remove old clicks outside time window
      const recentClicks = clicks.filter(time => now - time < this.timeWindow);
      this.counts.set(buttonId, recentClicks);
      
      // Check if exceeded max clicks
      if (recentClicks.length >= this.maxClicks) {
        this.handleSpam(buttonId);
        return false;
      }
      
      return true;
    },
    
    handleSpam(buttonId) {
      console.warn('🚨 Spam detected on:', buttonId);
      
      // Show warning on first spam
      if (!this.timeouts.has(buttonId)) {
        this.showWarning();
        
        // If they continue, kick them out
        this.timeouts.set(buttonId, setTimeout(() => {
          this.timeouts.delete(buttonId);
        }, this.timeWindow));
      } else {
        // Second spam - kick them out
        this.kickOut();
      }
    },
    
    showWarning() {
      const warning = document.createElement('div');
      warning.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%);
        color: white;
        padding: 2rem;
        border-radius: 16px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        z-index: 99999;
        text-align: center;
        max-width: 400px;
        animation: shake 0.5s;
      `;
      
      warning.innerHTML = `
        <div style="font-size: 48px; margin-bottom: 1rem;">⚠️</div>
        <h3 style="margin: 0 0 1rem; font-size: 1.5rem;">Stop Spamming!</h3>
        <p style="margin: 0 0 1.5rem; opacity: 0.9;">Please don't click buttons repeatedly. One more time and you'll be logged out.</p>
        <button onclick="this.closest('div').remove()" style="background: white; color: #ff6b6b; border: none; padding: 0.75rem 2rem; border-radius: 8px; cursor: pointer; font-weight: 600;">I Understand</button>
      `;
      
      // Add shake animation
      const style = document.createElement('style');
      style.textContent = `
        @keyframes shake {
          0%, 100% { transform: translate(-50%, -50%) rotate(0deg); }
          25% { transform: translate(-50%, -50%) rotate(-5deg); }
          75% { transform: translate(-50%, -50%) rotate(5deg); }
        }
      `;
      document.head.appendChild(style);
      
      document.body.appendChild(warning);
      
      setTimeout(() => warning.remove(), 3000);
    },
    
    kickOut() {
      const kickout = document.createElement('div');
      kickout.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.95);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 999999;
        animation: fadeIn 0.3s;
      `;
      
      kickout.innerHTML = `
        <div style="text-align: center; padding: 2rem;">
          <div style="font-size: 80px; margin-bottom: 1rem;">🚫</div>
          <h2 style="font-size: 2rem; margin: 0 0 1rem;">Access Suspended</h2>
          <p style="font-size: 1.2rem; opacity: 0.8; margin: 0 0 2rem;">You've been temporarily blocked for spamming buttons.</p>
          <p style="font-size: 1rem; opacity: 0.6;">Redirecting to home page...</p>
        </div>
      `;
      
      document.body.appendChild(kickout);
      
      // Sign them out and redirect
      setTimeout(() => {
        if (window.Auth) {
          Auth.signOut();
        }
        window.location.href = 'index.html';
      }, 3000);
    }
  };

  // ===== PROTECTED BUTTON CLICK =====
  function protectedClick(buttonId, callback) {
    if (clickTracker.track(buttonId)) {
      callback();
    }
  }

  // ===== CHECK IF USER IS ADMIN =====
  async function checkIfAdmin(email) {
    try {
      const SHEETS_URL = 'https://script.google.com/macros/s/AKfycbx768100dDw29LajLrayNY3Bm19pmvz-5NtUQ5T2mBTFJCeQCTFNz9mv1GFcVIRblfsBQ/exec';
      
      const formData = new URLSearchParams();
      formData.append('action', 'verifyAdmin');
      formData.append('email', email);
      
      const response = await fetch(SHEETS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString()
      });
      
      const result = await response.json();
      
      if (result.success && result.isAdmin) {
        // Save admin status
        localStorage.setItem('rcfLibraryAdmin', 'true');
        localStorage.setItem('rcfLibraryAdminRole', result.role);
        return true;
      }
      
      return false;
      
    } catch (error) {
      console.error('❌ Admin check error:', error);
      return false;
    }
  }

  // ===== UPDATE AUTH BUTTONS =====
  async function updateAuthUI() {
    console.log('🔄 Updating auth UI...');
    
    const user = localStorage.getItem('rcfLibraryUser');
    const email = localStorage.getItem('rcfLibraryEmail');
    const isSignedIn = !!(user && email);
    
    // Find auth button container
    const authContainer = document.querySelector('.auth-buttons');
    
    if (!authContainer) {
      console.warn('⚠️ Auth buttons container not found');
      return;
    }
    
    if (isSignedIn) {
      console.log('✅ User signed in:', user);
      
      // Check if user is admin
      const isAdmin = await checkIfAdmin(email);
      
      // Create signed-in buttons
      authContainer.innerHTML = `
        ${isAdmin ? `
          <button 
            onclick="handleAdminClick()" 
            class="btn-admin"
            style="background: #FFD700; color: #002366; font-size: 0.65rem; font-weight: 700; padding: 0.4rem 0.7rem; border-radius: 9999px; border: none; cursor: pointer; white-space: nowrap; box-shadow: 0 2px 8px rgba(255, 215, 0, 0.3);"
          >
            Admin
          </button>
        ` : ''}
        
        <button 
          onclick="handlePortfolioClick()" 
          class="btn-portfolio"
          style="background: rgba(255, 255, 255, 0.2); color: white; font-size: 0.65rem; font-weight: 600; padding: 0.4rem 0.7rem; border-radius: 9999px; border: 1px solid rgba(255, 255, 255, 0.3); cursor: pointer; white-space: nowrap; backdrop-filter: blur(10px);"
        >
          ${user.split(' ')[0]}
        </button>
        
        <button 
          onclick="handleSignOutClick()" 
          class="btn-signout"
          style="background: transparent; color: white; font-size: 0.65rem; font-weight: 600; padding: 0.4rem 0.7rem; border-radius: 9999px; border: 1px solid rgba(255, 255, 255, 0.5); cursor: pointer; white-space: nowrap;"
        >
          Sign Out
        </button>
      `;
      
    } else {
      console.log('ℹ️ User not signed in');
      
      // Create sign in/register buttons
      authContainer.innerHTML = `
        <button 
          onclick="handleSignInClick()" 
          class="btn-signin"
          style="color: white; font-size: 0.65rem; font-weight: 600; padding: 0.4rem 0.7rem; border-radius: 9999px; background: transparent; border: none; cursor: pointer; white-space: nowrap;"
        >
          Sign In
        </button>
        
        <button 
          onclick="handleRegisterClick()" 
          class="btn-register"
          style="background: #FFD700; color: #002366; font-size: 0.65rem; font-weight: 700; padding: 0.4rem 0.7rem; border-radius: 9999px; border: none; cursor: pointer; box-shadow: 0 4px 15px rgba(255, 215, 0, 0.3); white-space: nowrap;"
        >
          Register
        </button>
      `;
    }
  }

  // ===== BUTTON CLICK HANDLERS =====
  
  window.handleSignInClick = function() {
    protectedClick('signin-btn', () => {
      window.location.href = 'SignIn.html';
    });
  };
  
  window.handleRegisterClick = function() {
    protectedClick('register-btn', () => {
      window.location.href = 'registration.html';
    });
  };
  
  window.handlePortfolioClick = function() {
    protectedClick('portfolio-btn', () => {
      const user = localStorage.getItem('rcfLibraryUser');
      const email = localStorage.getItem('rcfLibraryEmail');
      
      // Show portfolio modal
      const modal = document.createElement('div');
      modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.7);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        animation: fadeIn 0.3s;
      `;
      
      modal.innerHTML = `
        <div style="background: linear-gradient(135deg, #002366 0%, #003d99 100%); color: white; padding: 2rem; border-radius: 16px; max-width: 400px; width: 90%; box-shadow: 0 8px 32px rgba(0,0,0,0.3);">
          <div style="text-align: center; margin-bottom: 1.5rem;">
            <div style="width: 80px; height: 80px; background: rgba(255, 215, 0, 0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 2rem;">
              👤
            </div>
            <h2 style="margin: 0 0 0.5rem; font-size: 1.5rem;">My Portfolio</h2>
            <p style="opacity: 0.8; font-size: 0.9rem;">Account Information</p>
          </div>
          
          <div style="background: rgba(255,255,255,0.1); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
            <p style="margin: 0 0 0.5rem; opacity: 0.7; font-size: 0.8rem;">Name</p>
            <p style="margin: 0; font-weight: 600; font-size: 1rem;">${user}</p>
          </div>
          
          <div style="background: rgba(255,255,255,0.1); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem;">
            <p style="margin: 0 0 0.5rem; opacity: 0.7; font-size: 0.8rem;">Email</p>
            <p style="margin: 0; font-weight: 600; font-size: 0.9rem; word-break: break-all;">${email}</p>
          </div>
          
          <button onclick="this.closest('div').parentElement.remove()" style="width: 100%; background: #FFD700; color: #002366; border: none; padding: 0.75rem; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 1rem;">
            Close
          </button>
        </div>
      `;
      
      modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
      };
      
      document.body.appendChild(modal);
    });
  };
  
  window.handleAdminClick = function() {
    protectedClick('admin-btn', () => {
      window.location.href = 'admin.html';
    });
  };
  
  window.handleSignOutClick = function() {
    protectedClick('signout-btn', async () => {
      const confirm = window.confirm('Are you sure you want to sign out?');
      
      if (confirm) {
        // Clear all auth data
        localStorage.removeItem('rcfLibraryUser');
        localStorage.removeItem('rcfLibraryEmail');
        localStorage.removeItem('rcfLibraryAdmin');
        localStorage.removeItem('rcfLibraryAdminRole');
        sessionStorage.clear();
        
        // Show sign out message
        const message = document.createElement('div');
        message.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          background: #10b981;
          color: white;
          padding: 1rem 1.5rem;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          z-index: 10001;
          font-weight: 600;
          animation: slideIn 0.3s ease;
        `;
        message.textContent = '✅ Signed out successfully';
        document.body.appendChild(message);
        
        // Reload page
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    });
  };

  // ===== INITIALIZE ON PAGE LOAD =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateAuthUI);
  } else {
    updateAuthUI();
  }

  // ===== LISTEN FOR AUTH CHANGES =====
  window.addEventListener('authStateChanged', updateAuthUI);
  
  // Make updateAuthUI globally available
  window.updateAuthUI = updateAuthUI;

  // ===== ADD FADE IN ANIMATION =====
  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(100px); }
      to { opacity: 1; transform: translateX(0); }
    }
  `;
  document.head.appendChild(style);

  console.log('✅ Auth UI System Loaded');
})();