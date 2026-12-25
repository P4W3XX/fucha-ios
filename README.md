<div align="center">

<img src="assets/icon.png" width="96" alt="Grand Favor icon">

# Grand Favor for iPhone and Android

The phone app, one codebase for both systems (Expo, React Native, MapLibre, Supabase).

[Web app](https://grand-favor-web.vercel.app) · [Web code, screenshots and full description](https://github.com/P4W3XX/grand-favor-web)

</div>

## Download

- **Android:** [grand-favor.apk](https://grand-favor-web.vercel.app/grand-favor.apk)
- **iPhone:** [grand-favor.ipa](https://grand-favor-web.vercel.app/grand-favor.ipa). It is unsigned, so you have to sign it yourself. The app is not in the App Store yet.

## Run it yourself

Create `.env.local` with the address and the public key of your Supabase project:

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

```bash
npm install
npm run ios       # iPhone, needs Xcode
npm run android   # Android, needs Android Studio
npm test
```

`npm run apk` builds the signed APK. The signing key is not in this repository.
