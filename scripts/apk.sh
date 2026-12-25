#!/bin/sh
# npm run apk: plik do instalacji na telefonach z Androidem, zapisany obok folderu projektu.
# Folder klucz/ jest poza gitem i trzeba mieć jego kopię: telefon przyjmie nową wersję tylko podpisaną tym samym kluczem.
set -e
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
if [ ! -f klucz/grandfavor.jks ]; then
  mkdir -p klucz && chmod 700 klucz
  (umask 077 && openssl rand -hex 24 > klucz/haslo.key)
  keytool -genkeypair -keystore klucz/grandfavor.jks -storetype PKCS12 -storepass:file klucz/haslo.key -alias grandfavor -keyalg RSA -keysize 4096 -validity 10950 -dname "CN=Grand Favor"
fi
CI=1 npx expo prebuild -p android --clean --no-install
HASLO=$(cat klucz/haslo.key)
# ARM to wszystkie prawdziwe telefony; x86 mają tylko emulatory i powiększałby plik
# useLegacyPackaging kompresuje biblioteki: plik do pobrania jest o połowę mniejszy i mieści się na Vercelu
(cd android && ./gradlew app:assembleRelease --console=plain -PreactNativeArchitectures=arm64-v8a,armeabi-v7a -Pexpo.useLegacyPackaging=true \
  -Pandroid.injected.signing.store.file="$PWD/../klucz/grandfavor.jks" -Pandroid.injected.signing.store.password="$HASLO" \
  -Pandroid.injected.signing.key.alias=grandfavor -Pandroid.injected.signing.key.password="$HASLO")
cp android/app/build/outputs/apk/release/app-release.apk ../grand-favor.apk
ls -lh ../grand-favor.apk
