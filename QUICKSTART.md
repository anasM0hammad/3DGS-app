# Quick Start Guide

## 🚀 Get Started in 3 Steps

### Step 1: Start Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

**Note:** Camera features require a real mobile device. See "Step 2" below.

---

### Step 2: Test on Mobile Device

#### Option A: iOS (Requires macOS + Xcode)

```bash
# 1. Add iOS platform (first time only)
npx cap add ios

# 2. Sync and open in Xcode
npm run build:mobile
npm run cap:ios

# 3. In Xcode: Select a simulator/device and click Run
```

#### Option B: Android (Requires Android Studio)

```bash
# 1. Add Android platform (first time only)
npx cap add android

# 2. Sync and open in Android Studio
npm run build:mobile
npm run cap:android

# 3. In Android Studio: Select an emulator/device and click Run
```

---

### Step 3: Make Changes

1. Edit files in `src/`
2. Rebuild: `npm run build`
3. Sync to mobile: `npm run cap:sync`
4. Refresh the app on your device

Or use the combined command:
```bash
npm run build:mobile
```

---

## 📱 Current Features

- ✅ Upload video from gallery
- ✅ Take video with camera
- ✅ Beautiful, modern UI
- ✅ Ready for more screens

## 📝 Add More Screens

1. Create new file: `src/screens/YourScreen.tsx`
2. Add route in `src/App.tsx`
3. Navigate using `react-router-dom`

See `DEVELOPMENT.md` for detailed instructions.

---

## ❓ Need Help?

Check `DEVELOPMENT.md` for:
- Detailed setup instructions
- Troubleshooting tips
- Project structure explanation
- How to add new features

---

**Happy Building! 🎉**

