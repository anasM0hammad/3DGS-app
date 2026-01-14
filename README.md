# GSplat Mobile App

A React + Capacitor mobile application for video capture and upload.

## Features

- Upload videos from gallery
- Capture videos with camera
- Modern, responsive UI
- Cross-platform support (iOS & Android)

## Tech Stack

- **React** with TypeScript
- **Vite** for fast development
- **Capacitor** for native mobile functionality
- **React Router** for navigation

## Getting Started

### Prerequisites

- Node.js (v20+)
- npm or yarn
- For iOS development: macOS with Xcode
- For Android development: Android Studio

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

### Building for Mobile

1. Build the web assets:
```bash
npm run build
```

2. Add iOS platform:
```bash
npx cap add ios
```

3. Add Android platform:
```bash
npx cap add android
```

4. Sync the project:
```bash
npx cap sync
```

5. Open in native IDE:
```bash
# For iOS
npx cap open ios

# For Android
npx cap open android
```

## Project Structure

```
src/
├── screens/        # Screen components
│   └── UploadScreen.tsx
├── components/     # Reusable UI components
│   └── Button.tsx
├── hooks/         # Custom React hooks
│   └── useCamera.ts
└── utils/         # Utility functions
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## License

MIT
