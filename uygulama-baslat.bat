@echo off
chcp 65001 >nul
rem HadiBakima isletme uygulamasi: Expo gelistirme sunucusunu baslatir.
rem Telefonda uygulamayi ac (ayni Wi-Fi), emulatorde "a" tusuna bas.
cd /d "%~dp0"
if not exist node_modules (
  echo Paketler kuruluyor, ilk sefer biraz surer...
  call npm install
)
npx expo start
pause
