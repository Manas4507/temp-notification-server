const admin = require("firebase-admin");

// Service Account JSON (Firebase Project Settings → Service Accounts → Generate New Private Key)
//const serviceAccount = require("./serviceAccountKey.json");

// This code securely reads your credentials from an environment variable on the server.
if (!process.env.SERVICE_ACCOUNT_JSON) {
  console.error("FATAL ERROR: The SERVICE_ACCOUNT_JSON environment variable is not set.");
  process.exit(1); // Exit the app if the key is missing.
}
const serviceAccount = JSON.parse(process.env.SERVICE_ACCOUNT_JSON);

// Firebase Admin SDK initialize
// admin.initializeApp({
//   credential: admin.credential.cert(serviceAccount),
//   databaseURL: "https://test-1-55aa7-default-rtdb.firebaseio.com/"
// });


//var serviceAccount = require("path/to/serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://test-1-55aa7-default-rtdb.firebaseio.com"
});

// --- 2. HARDCODE YOUR FCM TOKENS ---
// IMPORTANT: Replace these with the actual FCM tokens from your two devices.
const registrationTokens = [
  'f34rvXzJRValPS_W2cJw0b:APA91bGLpiVI-RPcryha3xmYC7oxQyyxFttg-1jBt9fSHto6A-g0wvBidom8PRLfBipDmrL_QPGhOLh3O9jw8D7Z3K0Kg_EdAebhCrhm9wA6Sj_DFbwzPG4',
  'c3bY0KhcS5y-nTcwVflJeH:APA91bEvEGYu1auwabCcL-fZwSRsBhP-uGdQ-JCNZsME-lb0BCr59KW5eq6O1U9UCo48-e4XoEblfxBLhBsNP-0LgW138eI9keDeBV65UHfqiI3lUJt0B9Y'
];

// --- 3. DATABASE LISTENER ---
// This reference points to the 'notification' node for a specific device.
// We get the deviceId from your screenshot: F4:65:0B:49:05:04
const deviceId = 'F4:65:0B:49:05:04';
const notificationsRef = admin.database().ref(`/${deviceId}/notification`);

const serverStartTime = Date.now();
console.log(`Server started. Listening for new notifications for device: ${deviceId}`);

// Listen for new children (notifications) being added to the path
notificationsRef.on('child_added', async (snapshot) => {
  // The notification key looks like 'notif_1758049620_...'
  // We extract the timestamp to check if it's a new notification since the server started.
  const notificationKey = snapshot.key;
  const timestamp = parseInt(notificationKey.split('_')[1]) * 1000; // Convert to milliseconds

  // Only process notifications that were added *after* the server started.
  if (timestamp > serverStartTime) {
    const notificationData = snapshot.val();
    console.log('New notification detected:', notificationData);

    // --- 4. SEND PUSH NOTIFICATION ---
    // Assuming your notification data has 'title' and 'body' fields.
    const message = {
      notification: {
        title: notificationData.title || 'Alert 🚨:', // Fallback title
        body: notificationData.body || 'Please attend the patient on bed B1 in Room 201' // Fallback body
      },
      tokens: registrationTokens
    };

    try {
      // Send the message to the array of tokens
      const response = await admin.messaging().sendEachForMulticast(message);
      console.log('Successfully sent message:', response);

      if (response.failureCount > 0) {
        const failedTokens = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            failedTokens.push(registrationTokens[idx]);
          }
        });
        console.log('List of tokens that caused failures: ' + failedTokens);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }
});

// // Hardcoded device tokens
// const NURSE_DEVICE_TOKEN = "c3bY0KhcS5y-nTcwVflJeH:APA91bEvEGYu1auwabCcL-fZwSRsBhP-uGdQ-JCNZsME-lb0BCr59KW5eq6O1U9UCo48-e4XoEblfxBLhBsNP-0LgW138eI9keDeBV65UHfqiI3lUJt0B9Y";
// const ADMIN_DEVICE_TOKEN = "cD2JWtvnT4OFUp46j6gpNi:APA91bF-pTr8SwTO8d0bnm3uFsQfSdenN7_TCRNpOMs3q4wTzLL5PU5s6gr9-aziuVuHD3aVB1cyFcIRhpuzokyn1Gr7Jq3hxsfP9kf2HHDhaI-vjk32Vh4";

// // Database reference
// const db = admin.database();
// const notifRef = db.ref("notifications");

// // =============================
// // LISTENER 1: Naya notification create
// // =============================
// notifRef.on("child_added", async (snapshot) => {
//   const data = snapshot.val();
//   const notifId = snapshot.key;

//   console.log("📢 New Notification:", notifId, data);

//   const message = {
//     token: NURSE_DEVICE_TOKEN,
//     notification: {
//       title: "Please attend !",
//       body: "Please attend the patient on bed_XYZ"
//     }
//   };

//   try {
//     await admin.messaging().send(message);
//     console.log("✅ Sent to Nurse");
//   } catch (err) {
//     console.error("❌ Error sending to Nurse:", err);
//   }
// });

// // =============================
// // LISTENER 2: Status Update
// // =============================
// notifRef.on("child_changed", async (snapshot) => {
//   const data = snapshot.val();
//   const notifId = snapshot.key;
//   const newStatus = data.status;

//   if (!newStatus) return;

//   console.log("⚡ Status Changed:", notifId, newStatus);

//   if (newStatus === "attended" || newStatus === "timeout") {
//     const messageBody = newStatus === "attended"
//       ? `Patient has been attended by nurse.`
//       : `No one attended the patient. Please check.`;

//     const message = {
//       token: ADMIN_DEVICE_TOKEN,
//       notification: {
//         title: "Notification Status Update",
//         body: messageBody
//       }
//     };

//     try {
//       await admin.messaging().send(message);
//       console.log("✅ Sent to Admin");
//     } catch (err) {
//       console.error("❌ Error sending to Admin:", err);
//     }
//   }
// });
