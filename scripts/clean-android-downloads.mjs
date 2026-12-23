import { rm } from 'node:fs/promises'
for (const file of ['Aether-Android.apk', 'Aether-Windows-Setup.exe']) {
  await rm(`android/app/src/main/assets/public/downloads/${file}`, { force: true })
}
