# Mobile App Permissions Setup

## 🔐 Camera Permissions for Native Apps

The current implementation uses `navigator.mediaDevices.getUserMedia()` which works in mobile browsers, but requires additional configuration for native Capacitor apps.

## 📱 iOS Configuration

When you run `npx cap add ios`, you'll need to configure permissions in the iOS project.

### 1. Info.plist Configuration

The following keys are automatically added by Capacitor, but you should verify and customize the messages:

**File:** `ios/App/App/Info.plist`

```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to record videos</string>

<key>NSMicrophoneUsageDescription</key>
<string>This app needs microphone access to record audio with videos</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>This app needs access to your photo library to select videos</string>
```

### 2. Verify WebView Permissions

The WebView should allow camera access. This is usually handled automatically, but if you have issues:

**File:** `ios/App/App/AppDelegate.swift`

Make sure WKWebView has proper configuration (Capacitor handles this by default).

## 🤖 Android Configuration

When you run `npx cap add android`, permissions are added to the manifest.

### 1. AndroidManifest.xml Configuration

**File:** `android/app/src/main/AndroidManifest.xml`

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />

<uses-feature android:name="android.hardware.camera" android:required="false" />
<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />
```

### 2. Runtime Permissions (Android 6.0+)

Capacitor handles runtime permission requests automatically when you call `getUserMedia()`.

## 🧪 Testing Permissions

### On Mobile Web Browser:
1. Open your app in Safari (iOS) or Chrome (Android)
2. Click "RECORD VIDEO"
3. Browser shows permission dialog
4. Grant permissions
5. Camera opens ✅

### On Native App (After Capacitor Build):
1. Build and install the app: `npm run build:mobile && npx cap open ios`
2. Launch the app
3. Click "RECORD VIDEO"
4. **Native permission dialog appears** (first time only)
5. Grant permissions
6. Camera opens ✅

## ⚠️ Potential Issues & Solutions

### Issue 1: Permissions Not Requesting

**Problem:** App doesn't ask for permissions, getUserMedia() fails silently

**Solutions:**
1. Check Info.plist (iOS) has correct usage descriptions
2. Verify AndroidManifest.xml has required permissions
3. Make sure you're testing on a real device, not simulator (simulator camera may not work)
4. Check app settings on device to ensure permissions aren't already denied

### Issue 2: Camera Opens but Shows Black Screen

**Problem:** Permission granted but camera feed is black

**Solutions:**
1. Restart the app
2. Check if another app is using the camera
3. Try on a different device
4. Check browser/WebView console for errors

### Issue 3: Works on iOS but not Android (or vice versa)

**Problem:** Platform-specific issues

**Solutions:**
1. iOS: Make sure you're running iOS 11+ (getUserMedia support)
2. Android: Make sure you're running Android 5.0+ with Chrome WebView 53+
3. Check WebView version: Chrome WebView should be up-to-date
4. Test on multiple devices

## 🔄 Alternative: Use Native Plugins

If `getUserMedia()` causes issues on native apps, you can switch to Capacitor plugins:

### Option 1: Capacitor Camera Plugin (Current Install)

Already installed! You can modify `useCamera.ts` to detect platform:

```typescript
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

if (Capacitor.isNativePlatform()) {
  // Use Capacitor Camera plugin
  await Camera.getPhoto({...});
} else {
  // Use web API (getUserMedia)
  await navigator.mediaDevices.getUserMedia({...});
}
```

### Option 2: Dedicated Video Plugin

For full video recording features:

```bash
npm install capacitor-video-recorder
```

## 📋 Recommended Testing Flow

1. **Phase 1: Web Testing (Current)**
   - Test in desktop browser ✅
   - Test in mobile browser (Safari/Chrome) ✅
   - Perfect for development!

2. **Phase 2: Build & Test Native**
   ```bash
   npm run build:mobile
   npx cap add ios
   npx cap open ios
   ```
   - Test on iOS Simulator (limited camera)
   - Test on real iOS device ✅

   ```bash
   npm run build:mobile
   npx cap add android
   npx cap open android
   ```
   - Test on Android Emulator (limited camera)
   - Test on real Android device ✅

3. **Phase 3: If Issues Arise**
   - Implement platform detection
   - Use native Capacitor plugins for mobile
   - Keep web API for browser testing

## ✅ Current Implementation Status

**For Web Testing (Now):**
- ✅ Desktop browsers - Works perfectly
- ✅ Mobile browsers - Works perfectly
- ✅ Permissions handled by browser

**For Native Apps (Future):**
- ⚠️ Should work with proper configuration
- ⚠️ May need native plugin fallback
- ⚠️ Requires testing on real devices

## 🎯 Recommendation

**For now:** Continue testing on web browsers (mobile + desktop). This is perfect for developing features!

**When ready to deploy:** 
1. Build native app
2. Test on real devices
3. If issues occur, implement platform detection and use native plugins

---

The current implementation is **ideal for web testing** and should work on native apps with proper permission configuration!

