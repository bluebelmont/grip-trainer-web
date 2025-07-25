# Firebase Setup Instructions

## 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project"
3. Enter a project name (e.g., "big-gains")
4. Choose whether to enable Google Analytics (optional)
5. Click "Create project"

## 2. Enable Authentication

1. In the Firebase Console, go to "Authentication" in the left sidebar
2. Click "Get started"
3. Go to the "Sign-in method" tab
4. Click on "Google" provider
5. Click "Enable"
6. Add your project name for the public-facing name
7. Choose a support email
8. Click "Save"

## 3. Create a Firestore Database

1. In the Firebase Console, go to "Firestore Database" in the left sidebar
2. Click "Create database"
3. Choose "Start in production mode" for now (we'll set up rules later)
4. Select your preferred location
5. Click "Enable"

## 4. Get Your Configuration

1. In the Firebase Console, click the gear icon and select "Project settings"
2. Scroll down to "Your apps" section
3. Click the "</>" (Web) icon to add a web app
4. Register your app with a nickname (e.g., "BIG Gains Web App")
5. Copy the configuration object

## 5. Set Up Environment Variables

1. Create a `.env` file in the web app directory
2. Add your Firebase configuration:

```
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain_here
VITE_FIREBASE_PROJECT_ID=your_project_id_here
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket_here
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id_here
VITE_FIREBASE_APP_ID=your_app_id_here
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id_here
```

## 6. Configure OAuth Consent Screen (for Google Sign-In)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your Firebase project
3. Go to "APIs & Services" > "OAuth consent screen"
4. Configure the consent screen with your app information
5. Add your domain to authorized domains (for production)

## 7. Set Up Firestore Security Rules

In the Firebase Console, go to Firestore Database > Rules and add:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only access their own data
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## 8. Enable Required APIs

Make sure these APIs are enabled in the Google Cloud Console:
- Identity Toolkit API
- Token Service API

## Local Development

The app is now ready to use Firebase Authentication and Firestore. Make sure to:
1. Never commit your `.env` file
2. Add `.env` to your `.gitignore`
3. For production, set these environment variables in your hosting platform