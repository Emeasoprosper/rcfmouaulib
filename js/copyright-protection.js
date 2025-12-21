// ============================================
// COPYRIGHT PROTECTION SYSTEM
// Place in js/copyright-protection.js
// ============================================

(function() {
  'use strict';
  
  // Disable right-click
  document.addEventListener('contextmenu', function(e) {
    e.preventDefault();
    showCopyrightAlert();
    return false;
  });

  // Disable text selection
  document.addEventListener('selectstart', function(e) {
    const allowedElements = ['INPUT', 'TEXTAREA'];
    if (!allowedElements.includes(e.target.tagName)) {
      e.preventDefault();
      return false;
    }
  });

  // Disable keyboard shortcuts
  document.addEventListener('keydown', function(e) {
    // Ctrl+C (Copy)
    if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
      e.preventDefault();
      showCopyrightAlert();
      return false;
    }
    
    // Ctrl+U (View Source)
    if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
      e.preventDefault();
      showCopyrightAlert();
      return false;
    }
    
    // Ctrl+S (Save)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      showCopyrightAlert();
      return false;
    }
    
    // F12 (DevTools)
    if (e.key === 'F12') {
      e.preventDefault();
      showCopyrightAlert();
      return false;
    }
    
    // Ctrl+Shift+I (Inspect)
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      showCopyrightAlert();
      return false;
    }
  });

  // Disable drag/drop of images
  document.addEventListener('dragstart', function(e) {
    if (e.target.tagName === 'IMG') {
      e.preventDefault();
      return false;
    }
  });

  // Copyright Alert
  function showCopyrightAlert() {
    const existing = document.querySelector('.copyright-alert');
    if (existing) return;

    const alert = document.createElement('div');
    alert.className = 'copyright-alert';
    alert.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 2rem;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
      z-index: 99999;
      max-width: 400px;
      text-align: center;
    `;
    
    alert.innerHTML = `
      <div style="color: #e74c3c; font-size: 48px; margin-bottom: 1rem;">🔒</div>
      <h3 style="margin: 0 0 1rem; font-size: 1.25rem; color: #2c3e50;">Content Protected</h3>
      <p style="color: #5a6c7d; margin: 0 0 1.5rem;">This content is protected by copyright law.</p>
      <button onclick="this.closest('.copyright-alert').remove()" style="background: #3b82f6; color: white; border: none; padding: 0.75rem 2rem; border-radius: 8px; cursor: pointer; font-weight: 600;">I Understand</button>
    `;
    
    document.body.appendChild(alert);
    
    setTimeout(() => alert.remove(), 3000);
  }

  // Console warning
  console.log('%c⚠️ COPYRIGHT NOTICE', 'color: #e74c3c; font-size: 20px; font-weight: bold;');
  console.log('%c© 2025 RCF MOUAU Library. All rights reserved.', 'color: #2c3e50; font-size: 14px;');
})();