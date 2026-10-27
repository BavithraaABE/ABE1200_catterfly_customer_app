# Catterfly – Customer App

A React Native (Expo) mobile app for Catterfly tailor shop customers. This guide explains how to run the project on your phone.

---

## Prerequisites

- A Windows PC with an internet connection
- [Node.js](https://nodejs.org/) (LTS version) installed
- [Visual Studio Code](https://code.visualstudio.com/) installed
- A smartphone (Android or iOS) on the **same Wi-Fi network** as your PC

---

## Setup Steps

### 1. Download the project

1. Download the project from GitHub (**Code → Download ZIP**).
2. Unzip (extract) the downloaded folder.

### 2. Open the project in VS Code

1. Open **Visual Studio Code**.
2. Go to **File → Open Folder** and select the unzipped project folder (`catterfly`).
3. Open the terminal in VS Code: **Terminal → New Terminal**.

### 3. Run the commands one by one

Run each command separately and wait for it to finish before running the next one.

```powershell
cd C:\Users\HP\Downloads\ABE1200_catterfly_customer_app\catterfly
```

> Change this path to wherever you unzipped the project on your PC.

```powershell
npm install expo
```

```powershell
npx expo install expo@^58.0.0 --fix
```

```powershell
npx expo start -c
```

A QR code will appear in the terminal once the server has started.

### 4. Install the Expo Go app on your phone

Do this while the commands above are running.

| Platform | Link |
| -------- | ---- |
| Android (Play Store) | [Download Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) |
| iPhone (App Store) | [Download Expo Go](https://apps.apple.com/us/app/expo-go/id982107779) |

### 5. Open the app

- **Android:** Open **Expo Go** and tap **Scan QR code**, then scan the QR code shown in the VS Code terminal.
- **iPhone:** Open the **Camera** app and scan the QR code, then tap the link to open it in Expo Go.

### 6. Log in

After the app finishes loading, the login page will appear. You can log in in one of two ways:

#### Option 1: Name and phone number (OTP)

1. Enter your **name** and **phone number**.
2. An **OTP** will appear in the **VS Code terminal**.
3. Enter the OTP in the app to log in.

#### Option 2: Google account

Tap **Continue with Google** and choose your Google account.

---

## Troubleshooting

| Problem | Solution |
| ------- | -------- |
| App won't load on the phone | Make sure the phone and PC are on the same Wi-Fi. Or run `npx expo start --tunnel`. |
| "Project is incompatible with this version of Expo Go" | Update Expo Go to the latest version from the Play Store or App Store. |
| Strange errors or old content showing | Run `npx expo start -c` to clear the cache. |
| `npm` or `npx` not recognized | Install Node.js and restart VS Code. |
| OTP not received | The OTP is shown in the VS Code terminal, not sent by SMS. Check the terminal where the server is running. |
| App can't reach the server | Check that the backend API is running and that the app uses your PC's IP address instead of `localhost`. |

---

## Tech Stack

- React Native
- Expo (SDK 58)
- Expo Go (for testing)

---

## Notes

- Do not commit `.env` files or API keys to this repository.
- `node_modules` is not included in the repository. It is created when you run `npm install`.
- The OTP is shown in the terminal for testing only. A real SMS service is needed for production.
