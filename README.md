# DataLake 3.0 – Offline Facial Recognition System
> A secure, offline-first mobile face authentication and liveness verification system built with React Native, Google MLKit, and AWS sync capabilities.

[![React Native](https://img.shields.io/badge/React%20Native-0.73.6-61dafb?logo=react&logoColor=black)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0.4-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS-brightgreen.svg)]()

---

## 📸 Overview

**DataLake 3.0** is an offline-first facial recognition and verification system designed for secure employee authentication and check-ins. Built to work seamlessly in low-connectivity or remote environments, the application processes facial landmarks entirely on-device using Google MLKit and a local mathematical matching model. Once a network connection is established, logs and records are automatically synchronized with AWS cloud services.

```mermaid
graph TD
    A[Camera Frame] -->|Capture| B[Google MLKit SDK]
    B -->|Face Detection & Landmarks| C[Landmark Vectorizer]
    C -->|128-D Embedding| D[Cosine Similarity Engine]
    D -->|Compare| E[(Local SQLite DB)]
    E -->|Offline Check-in Log| F[Network Monitor]
    F -->|Connectivity Detected| G[AWS DynamoDB / S3 Sync]
```

---

## ✨ Key Features

*   **Offline-First Facial Matcher**: Computes 128-dimensional facial landmark vectors and uses cosine similarity matching locally. Requires no internet to authenticate.
*   **Interactive Liveness Check**: Combats spoofing attacks (such as printed photos or video playbacks) using dynamic challenge-responses (detects blinks, smiles, and head rotations).
*   **Secure SQLite Engine**: Stores local user profiles, facial templates, and historical scan logs locally with high-performance querying.
*   **Automatic AWS Sync**: Background network listener detects active network connections, batches offline records, uploads logs to AWS S3 & DynamoDB, and purges local cache to optimize device storage.
*   **Premium Haptics & UI**: Includes a responsive interface with premium design tokens, animated scanning corners, and micro-haptic feedback.

---

## 🛠️ Tech Stack

*   **Framework**: [React Native v0.73.6](https://reactnative.dev/)
*   **Language**: [TypeScript](https://www.typescriptlang.org/)
*   **Face Detection**: [Google MLKit Vision API](https://developers.google.com/ml-kit)
*   **State Management**: [Zustand](https://github.com/pmndrs/zustand)
*   **Local Databases**: [SQLite](https://github.com/andpor/react-native-sqlite-storage) (relational logs) & [MMKV](https://github.com/mrousavy/react-native-mmkv) (fast key-value config)
*   **Cloud Integration**: [AWS SDK (DynamoDB & S3)](https://aws.amazon.com/sdk-for-javascript/)
*   **Design & UI**: [React Native Reanimated](https://github.com/software-mansion/react-native-reanimated) & [Haptic Feedback](https://github.com/mkuczera/react-native-haptic-feedback)

---

## 📁 Repository Structure

```text
DataLake3/
├── App.tsx                          ← Root navigator & DB initialization
├── src/
│   ├── theme.ts                     ← Cyberpunk-inspired design tokens
│   ├── screens/
│   │   ├── LoginScreen.tsx          ← Employee entry & credential validation
│   │   ├── DashboardScreen.tsx      ← Activity tracker, quick check-in, & stats
│   │   ├── CameraScreen.tsx         ← Live viewfinder with landmark detection
│   │   ├── LivenessScreen.tsx       ← Liveness test challenge (Blink/Smile/Turn)
│   │   ├── ResultScreen.tsx         ← Face matching score & status feedback
│   │   └── SyncScreen.tsx           ← AWS sync log & database purge status
│   ├── components/
│   │   └── UIComponents.tsx         ← Custom CyberButton, Cards, and Scanners
│   ├── utils/
│   │   ├── faceRecognition.ts       ← Embedding generator & cosine math
│   │   ├── livenessDetection.ts     ← State checker for blink/smile tasks
│   │   ├── database.ts              ← SQLite operations helper
│   │   └── syncManager.ts           ← AWS S3 & DynamoDB sync coordinator
│   ├── hooks/
│   │   ├── usePermissions.ts        ← Camera & Location requester
│   │   └── useNetworkMonitor.ts     ← Background network listener
│   └── store/
│       └── appStore.ts              ← Zustand application store
└── android/                         ← Gradle, Manifest & native source files
```

---

## ⚡ Quick Start

### Prerequisites
*   **Node.js**: `v18+`
*   **Java Development Kit (JDK)**: `v21`
*   **Android SDK**: target level `34` (Android 14)
*   **Xcode**: `v14+` (for iOS builds)

### Installation
1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/datalake3-faceauth.git
    cd datalake3-faceauth
    ```

2.  **Install npm packages**:
    ```bash
    npm install
    ```

3.  **Install native iOS pods** (macOS only):
    ```bash
    cd ios && pod install && cd ..
    ```

### Running the Application

*   **Android (Windows / macOS / Linux)**:
    Ensure your emulator or physical device is connected, and run:
    ```bash
    npx react-native run-android -- --no-daemon --no-watch-fs
    ```
    *(Note: Using `--no-daemon --no-watch-fs` flags is highly recommended on Windows platforms to prevent directory lock conflicts)*

*   **iOS (macOS only)**:
    ```bash
    npx react-native run-ios
    ```

---

## 🔒 Security & Privacy

1.  **No Images in Cloud**: DataLake 3.0 only uploads metadata logs (timestamps, success/failure tags) and mathematical vector arrays to AWS. Raw facial images never leave the device, ensuring complete privacy compliance.
2.  **Liveness Verification**: Mitigates visual spoofing by analyzing dynamic feature variances (eye aspect ratios, mouth shapes, and coordinates) over sequential video frames.
3.  **Local Cache Purge**: Synced logs and local temporary files are automatically deleted after a successful sync to maintain local storage limits.

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
