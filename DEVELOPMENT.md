# Development Guide

## Current Setup

The project is now configured with:

✅ React + TypeScript + Vite  
✅ Capacitor for mobile functionality  
✅ React Router for navigation  
✅ Capacitor Camera plugin  

## Project Structure

```
gsplat/
├── src/
│   ├── screens/
│   │   └── UploadScreen.tsx    # First screen with upload/camera buttons
│   ├── components/
│   │   ├── Button.tsx          # Reusable button component
│   │   └── Button.css
│   ├── hooks/
│   │   └── useCamera.ts        # Custom hook for camera/gallery
│   ├── App.tsx                 # Main app with routing
│   └── main.tsx                # Entry point
├── capacitor.config.ts         # Capacitor configuration
└── package.json
```

## Development Workflow

### 1. Web Development (Testing in Browser)

```bash
npm run dev
```

This starts the Vite dev server at `http://localhost:5173`

**Note:** Camera functionality won't work in the browser. You need to test on a real device or simulator.

### 2. Building for Mobile

First, build the web assets:

```bash
npm run build
```

### 3. Add Mobile Platforms (One-time setup)

**For iOS:**
```bash
npx cap add ios
```

**For Android:**
```bash
npx cap add android
```

### 4. Sync Changes to Mobile

After making changes and building, sync to mobile platforms:

```bash
npx cap sync
# or use the shortcut:
npm run cap:sync
```

### 5. Open in Native IDE

**For iOS (requires macOS & Xcode):**
```bash
npx cap open ios
# or use the shortcut:
npm run cap:ios
```

**For Android (requires Android Studio):**
```bash
npx cap open android
# or use the shortcut:
npm run cap:android
```

### 6. Build & Sync in One Command

```bash
npm run build:mobile
```

## Mobile Platform Setup

### iOS Requirements

1. **macOS** with **Xcode** installed
2. Run these commands:
   ```bash
   npx cap add ios
   npx cap sync
   npx cap open ios
   ```
3. In Xcode:
   - Select a simulator or connected device
   - Click the Play button to run

### Android Requirements

1. **Android Studio** installed
2. Run these commands:
   ```bash
   npx cap add android
   npx cap sync
   npx cap open android
   ```
3. In Android Studio:
   - Select an emulator or connected device
   - Click the Run button

## Camera Permissions

The app will automatically request camera and photo library permissions when you try to use those features.

### iOS Permissions (added automatically by Capacitor)

The following keys are added to `Info.plist`:
- `NSCameraUsageDescription`
- `NSPhotoLibraryUsageDescription`

### Android Permissions (added automatically by Capacitor)

The following permissions are added to `AndroidManifest.xml`:
- `CAMERA`
- `READ_EXTERNAL_STORAGE`
- `WRITE_EXTERNAL_STORAGE`

## Features Implemented

### UploadScreen
- **Upload from Gallery Button** - Opens the device's photo gallery to select a video
- **Take Video Button** - Opens the device camera to record a video
- Modern, gradient-based UI design
- Loading states
- Preview of selected video path

## Adding New Screens

1. Create a new component in `src/screens/`
2. Add the route in `src/App.tsx`:

```typescript
<Route path="/new-screen" element={<NewScreen />} />
```

3. Navigate to it using React Router:

```typescript
import { useNavigate } from 'react-router-dom';

const navigate = useNavigate();
navigate('/new-screen');
```

## Troubleshooting

### Camera not working in browser
- Camera APIs require a real device or simulator
- Test on iOS Simulator or Android Emulator

### Build fails
- Make sure all dependencies are installed: `npm install`
- Clear cache: `rm -rf node_modules dist && npm install`

### Sync fails
- Make sure you've built first: `npm run build`
- Try: `npx cap sync --force`

### Platform not added
- Run: `npx cap add ios` or `npx cap add android`
- Then: `npx cap sync`

## Next Steps

You can now:
1. Test the app in a browser (limited functionality)
2. Add iOS/Android platforms when ready to test on devices
3. Add more screens and features
4. Customize the UI/UX

Happy coding! 🚀

