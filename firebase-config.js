// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyBPANF0iw6lf96D12fWT7g-BM9byDjdtHM",
  authDomain: "rcf-mouau-library.firebaseapp.com",
  projectId: "rcf-mouau-library",
  storageBucket: "rcf-mouau-library.firebasestorage.app",
  messagingSenderId: "472967717524",
  appId: "1:472967717524:web:1578075a65d43068d90a81",
  measurementId: "G-H0S0KZVLEK"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Request notification permission
async function requestNotificationPermission() {
  try {
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      console.log('✅ Notification permission granted');
      
      // Get FCM token
      const token = await messaging.getToken({
        vapidKey: '472967717524' // 👈 Replace with your VAPID key
      });
      
      if (token) {
        console.log('✅ FCM Token:', token);
        
        // Save to Google Sheets
        await saveFCMToken(token);
        localStorage.setItem('fcmToken', token);
        
        return token;
      }
    } else {
      console.log('❌ Permission denied');
      return null;
    }
  } catch (error) {
    console.error('Error:', error);
    return null;
  }
}

// Save token to Google Sheets
async function saveFCMToken(fcmToken) {
  const userEmail = sessionStorage.getItem('rcfLibraryEmail');
  const userName = sessionStorage.getItem('rcfLibraryUser');
  
  try {
    await fetch('https://script.google.com/macros/s/AKfycby-mnUx2zqNFFZx-Nf5D14jtiwGJ-1DfL-tKSsaUGq9-ldwZurC-8F9R2kkBt9UybM9/exec', {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'saveFCMToken',
        email: userEmail,
        name: userName,
        fcmToken: fcmToken
      })
    });
    
    console.log('✅ Token saved');
  } catch (error) {
    console.error('Error saving token:', error);
  }
}

// Listen for messages
messaging.onMessage((payload) => {
  console.log('📬 Message received:', payload);
  
  const title = payload.notification.title;
  const body = payload.notification.body;
  
  // Show in-app notification
  showInAppNotification(title, body);
});

// Show custom notification
function showInAppNotification(title, body) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #002366 0%, #003d99 100%);
    color: white;
    padding: 20px;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    max-width: 350px;
    animation: slideInRight 0.3s ease;
  `;
  
  notification.innerHTML = `
    <div style="display: flex; gap: 12px;">
      <img src="/IMG/LOGO.png" style="width: 40px; height: 40px; border-radius: 8px;">
      <div style="flex: 1;">
        <h4 style="font-weight: 700; margin: 0 0 4px 0;">${title}</h4>
        <p style="font-size: 14px; margin: 0;">${body}</p>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" 
              style="background: none; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0;">×</button>
    </div>
  `;
  
  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 5000);
}