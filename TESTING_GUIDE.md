# Testing Guide - Video Recording

## 🎥 Testing Video Recording on Web

The video recording feature is now fully functional for web testing!

### How to Test

1. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Opens at `http://localhost:5173`

2. **Test "RECORD VIDEO" Button:**
   - Click the "RECORD VIDEO" button
   - Browser will ask for camera permission (grant it)
   - You'll see a **full-screen camera preview**
   - Controls appear:
     - **START RECORDING** - Begin recording
     - **STOP** - End recording and save
     - **CANCEL** - Close without saving
   - After stopping, the video path will appear in the preview box

3. **Test "UPLOAD FROM GALLERY" Button:**
   - Click the "UPLOAD FROM GALLERY" button
   - File picker opens
   - Select any video file from your computer
   - The video path will appear in the preview box

## 📋 What to Expect

### Recording UI Features:
- ✅ Black background (matches your dark theme)
- ✅ Live camera preview with orange border
- ✅ "● RECORDING" indicator when active
- ✅ Minimalist button design matching your theme
- ✅ Start/Stop/Cancel controls

### Video Format:
- **Format:** WebM (VP9 codec)
- **Includes:** Video + Audio
- **Storage:** Blob URL (in-memory)

## 🔐 Browser Permissions

The first time you click "RECORD VIDEO", the browser will ask:
- **Camera permission** - Required
- **Microphone permission** - Required (for audio)

Make sure to **Allow** both permissions.

## 🌐 Browser Requirements

Works in modern browsers:
- ✅ Chrome/Edge (Best support)
- ✅ Firefox
- ✅ Safari (macOS/iOS 14.3+)
- ✅ Opera

**Important:** 
- HTTPS is required (or localhost for development)
- Some older browsers may not support WebM format

## 🐛 Troubleshooting

### Camera not opening?
- Check browser permissions (Settings > Privacy > Camera)
- Make sure no other app is using the camera
- Try a different browser

### Permission denied error?
- Grant camera and microphone permissions
- Refresh the page and try again

### Recording not working?
- Check if browser supports MediaRecorder API
- Try Chrome or Firefox (best support)
- Check browser console for errors

### No video after stopping?
- Make sure you clicked "START RECORDING" first
- Wait a moment after clicking "STOP"
- Check the console for any errors

## 📱 Testing on Mobile

### Mobile Web Browser:
1. Access via local network:
   - Find your computer's IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
   - Update `vite.config.ts` to allow network access
   - Visit `http://YOUR_IP:5173` on mobile

2. Camera behavior:
   - Mobile browsers may show different UI
   - Recording should work the same way
   - File picker integrates with device gallery

## 🎯 Next Steps for Testing

1. **Record a short video** - Test the recording flow
2. **Upload a video** - Test file selection
3. **Check the preview** - Verify the path displays
4. **Test on mobile browser** - Try on your phone

## 💡 Future Enhancements

Ideas to implement next:
- [ ] Video playback preview
- [ ] Duration limit controls
- [ ] File size display
- [ ] Video thumbnail generation
- [ ] Upload to server
- [ ] Delete/retake options
- [ ] Switch between front/back camera
- [ ] Pause/resume recording

---

Happy testing! 🚀

