# PWA Installation Guide

## Overview
CoNest is now a fully installable Progressive Web App (PWA). Users can install it on their devices and launch it like a native app.

## Requirements for Installation

### Technical Requirements (Already Met)
✅ **Web App Manifest** - `manifest.json` with all required fields  
✅ **Service Worker** - Registered and active  
✅ **HTTPS/localhost** - Required for installation  
✅ **Icons** - 192x192 and 512x512 PNG icons  
✅ **Start URL** - Defined in manifest  
✅ **Display Mode** - Set to "standalone"  

### Required Manifest Fields
- ✅ `name` or `short_name` - "CoNest"
- ✅ `icons` - 192px and 512px icons
- ✅ `start_url` - "/"
- ✅ `display` - "standalone"
- ✅ `prefer_related_applications` - false (or not present)

## Icons

✅ **Icons are already set up!** The PWA uses `home.png` as the app icon.

The required icon files (`icon-192.png` and `icon-512.png`) are copies of `home.png` and are located in `/frontend/src/static/img/`.

### If You Need to Regenerate Icons

If you want to regenerate the icons from `home.png`, you can:

**Option 1: Copy home.png directly**
```bash
cd frontend/src/static/img
cp home.png icon-192.png
cp home.png icon-512.png
```

**Option 2: Use ImageMagick (if installed)**
```bash
cd frontend/src/static/img
convert home.png -resize 192x192 icon-192.png
convert home.png -resize 512x512 icon-512.png
```

**Option 3: Use Online Tools**
1. Visit https://realfavicongenerator.net/ or https://www.pwabuilder.com/imageGenerator
2. Upload `home.png`
3. Generate 192x192 and 512x512 versions
4. Save as `icon-192.png` and `icon-512.png` in `/frontend/src/static/img/`

**Note:** Browsers will automatically resize the icons as needed, so using `home.png` directly works fine.

## Testing Installation

### 1. Verify Manifest

**Using Chrome DevTools:**
1. Open DevTools (F12) → **Application** tab
2. Click **Manifest** in the left sidebar
3. You should see:
   - ✅ Name: "CoNest"
   - ✅ Icons: 192x192 and 512x512
   - ✅ Start URL: "/"
   - ✅ Display: "standalone"
   - ✅ No errors

**Using Console:**
```javascript
// Check if manifest is loaded
fetch('/manifest.json')
  .then(r => r.json())
  .then(manifest => console.log('Manifest:', manifest));
```

### 2. Test Install Prompt

**Chrome/Edge (Desktop):**
1. Visit your app (must be on HTTPS or localhost)
2. Look for install icon in address bar (usually a "+" or download icon)
3. Click it to see install prompt
4. Click "Install" to install the app

**Chrome/Edge (Android):**
1. Visit your app
2. Browser will show "Add to Home Screen" banner
3. Or use menu → "Install app" / "Add to Home screen"

**Safari (iOS 16.4+):**
1. Visit your app in Safari
2. Tap Share button
3. Scroll down and tap "Add to Home Screen"

### 3. Test Custom Install Button

1. Visit your app
2. If installable, a custom "Install App" button should appear in bottom-left
3. Click it to trigger the install prompt
4. The button will hide after installation

### 4. Test Installed App

1. **After installation:**
   - App icon should appear on home screen/desktop
   - Clicking icon launches app in standalone mode
   - No browser UI (address bar, tabs, etc.)
   - App feels like a native app

2. **Verify standalone mode:**
   - Check console: `window.matchMedia('(display-mode: standalone)').matches`
   - Should return `true` when installed

### 5. Test App Shortcuts

1. **Right-click app icon** (desktop) or **long-press** (mobile)
2. Should show shortcuts:
   - Dashboard
   - Bills
   - Chores
3. Clicking shortcuts should navigate directly to those pages

## Installation Methods

### From Browser (Automatic)
- **Chrome/Edge**: Install icon in address bar
- **Safari (macOS)**: File → Add to Dock
- **Safari (iOS)**: Share → Add to Home Screen

### Custom Install Button
- App provides its own "Install App" button
- Appears when app is installable
- Triggers native install prompt

### From App Store (Future)
- Can package PWA for Google Play Store
- Can package for Microsoft Store
- Use PWABuilder tool for packaging

## Manifest Features

### Display Modes
- **standalone**: App looks like native app (no browser UI)
- **minimal-ui**: Minimal browser UI
- **browser**: Opens in browser tab (fallback)

### App Shortcuts
Quick access to:
- Dashboard
- Bills
- Chores

### Theme Colors
- **Theme Color**: Black (#000000) - Used for browser chrome
- **Background Color**: White (#ffffff) - Used for splash screen

## Troubleshooting

### Install Prompt Not Appearing

**Check:**
1. ✅ Manifest is valid (no errors in DevTools)
2. ✅ Icons exist and are correct size (192x192 and 512x512)
3. ✅ App is served over HTTPS or localhost
4. ✅ Service worker is registered
5. ✅ Browser supports PWA installation

**Common Issues:**
- **Icons missing**: Icons should already exist (copies of `home.png`). If missing, copy `home.png` to `icon-192.png` and `icon-512.png` in `/frontend/src/static/img/`
- **Not HTTPS**: Use HTTPS or localhost for testing
- **Already installed**: Uninstall first, then reinstall
- **Browser doesn't support**: Use Chrome, Edge, or Safari

### Icons Not Showing

1. **Check file paths**: Icons should be in `/frontend/src/static/img/`
2. **Check file names**: Must be exactly `icon-192.png` and `icon-512.png`
3. **Check if files exist**: Run `ls frontend/src/static/img/icon-*.png` to verify
4. **If missing**: Copy `home.png` to create the icon files:
   ```bash
   cd frontend/src/static/img
   cp home.png icon-192.png
   cp home.png icon-512.png
   ```
5. **Clear cache**: Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
6. **Note**: Browsers will resize icons automatically, so exact pixel dimensions aren't critical

### Manifest Errors

**Check DevTools → Application → Manifest:**
- Red errors indicate problems
- Common issues:
  - Missing required fields
  - Invalid icon paths
  - Invalid JSON syntax

### Install Button Not Showing

1. **Check console**: Look for `[Install]` logs
2. **Check if already installed**: Button hides after installation
3. **Check browser support**: Not supported on all browsers
4. **Check beforeinstallprompt event**: Should fire when app is installable

## Browser Support

### Desktop
- ✅ **Chrome/Edge**: Full support
- ✅ **Safari (macOS Sonoma+)**: Add to Dock support
- ❌ **Firefox**: No manifest-based installation

### Mobile
- ✅ **Android (Chrome/Edge/Opera)**: Full support
- ✅ **iOS 16.4+ (Safari/Chrome/Edge/Firefox)**: Share menu installation
- ⚠️ **iOS 16.3 and earlier**: Safari only

## Testing Checklist

- [ ] Manifest loads without errors
- [ ] Icons (`icon-192.png` and `icon-512.png`) exist in `/frontend/src/static/img/`
- [ ] Icons display correctly in DevTools → Application → Manifest
- [ ] Install prompt appears in supported browsers
- [ ] Custom install button works (appears when app is installable)
- [ ] App installs successfully
- [ ] Installed app launches in standalone mode (no browser UI)
- [ ] App shortcuts work (right-click/long-press app icon)
- [ ] Theme colors apply correctly (black theme, white background)
- [ ] Splash screen shows (on mobile)
- [ ] App icon appears on home screen/desktop

## Production Checklist

Before deploying:
- [x] Icons are set up (using `home.png` as base)
- [ ] Test on multiple browsers (Chrome, Edge, Safari)
- [ ] Test on mobile devices (Android and iOS)
- [ ] Verify HTTPS is enabled (required for installation)
- [ ] Test installation flow on each platform
- [ ] Verify app works in standalone mode
- [ ] Test app shortcuts (Dashboard, Bills, Chores)
- [ ] Verify theme colors match branding (currently black/white)
- [ ] Test offline functionality after installation
- [ ] Verify service worker is active

