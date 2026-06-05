# DataLake 3.0 – Offline Facial Recognition System
## Setup & Integration Guide

---

## 📁 Project Structure

```
DataLake3/
├── App.tsx                          ← Root navigator + DB init
├── index.js                         ← RN entry point
├── app.json
├── package.json
├── babel.config.js
├── metro.config.js
├── tsconfig.json
│
├── src/
│   ├── theme.ts                     ← Design tokens (colors, typography)
│   ├── screens/
│   │   ├── LoginScreen.tsx          ← Employee ID login + face login entry
│   │   ├── DashboardScreen.tsx      ← Stats, quick actions, recent activity
│   │   ├── CameraScreen.tsx         ← Live camera + face quality detection
│   │   ├── LivenessScreen.tsx       ← Challenge-response liveness check
│   │   ├── ResultScreen.tsx         ← Auth result + score breakdown
│   │   └── SyncScreen.tsx           ← AWS sync + purge with progress log
│   ├── components/
│   │   └── UIComponents.tsx         ← CyberButton, Card, ScanCorners, etc.
│   ├── utils/
│   │   ├── faceRecognition.ts       ← Embedding engine + cosine matching
│   │   ├── livenessDetection.ts     ← Blink/smile/head-turn challenges
│   │   ├── database.ts              ← SQLite: users, records, templates
│   │   └── syncManager.ts           ← AWS DynamoDB batch upload + purge
│   ├── hooks/
│   │   ├── usePermissions.ts        ← Camera + location permission flow
│   │   └── useNetworkMonitor.ts     ← Connectivity watch + auto-sync trigger
│   └── store/
│       └── appStore.ts              ← Zustand global state
│
├── android/
│   └── app/
│       ├── build.gradle             ← MLKit, ProGuard, ABI splits
│       ├── proguard-rules.pro
│       └── src/main/
│           └── AndroidManifest.xml  ← Camera, location, network permissions
│
└── ios/
    ├── Podfile                      ← MLKit FaceDetector, MMKV, SQLite pods
    └── DataLake3FaceAuth/
        └── Info.plist               ← Camera/location usage descriptions
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- React Native CLI (not Expo)
- Android Studio (for Android) with SDK 26+
- Xcode 14+ (for iOS)
- Ruby 2.7+ with CocoaPods

### 1. Install dependencies

```bash
cd DataLake3
npm install

# iOS only
cd ios && pod install && cd ..
```

### 2. Run on Android

```bash
npx react-native run-android
```

### 3. Run on iOS

```bash
npx react-native run-ios --device
```

---

## 🧠 Architecture Overview

### Face Recognition Pipeline

```
Camera Frame
    │
    ▼
react-native-camera (MLKit/Vision)
    │  ← Face detection, bounding box, landmarks
    ▼
faceRecognition.ts :: extractEmbedding()
    │  ← 128-dim float vector from landmark geometry
    │  ← (Production: replace with TFLite CNN inference)
    ▼
l2Normalize(vector)
    │
    ▼
findMatch() → cosineSimilarity() vs stored embeddings in SQLite
    │
    ▼
MatchResult { matched, confidence, userId, processingTimeMs }
```

### Liveness Detection Pipeline

```
Camera Stream (continuous frames)
    │
    ▼
livenessDetector.processFrame(FaceFrameData)
    │
    ├── Challenge: BLINK   → check eyeOpenProbability drop + reopen
    ├── Challenge: SMILE   → check smilingProbability > 0.75
    ├── Challenge: TURN    → check yawAngle delta > 20°
    └── Challenge: NOD     → check pitchAngle delta > 15°
    │
    ▼
passiveAntiSpoofScore() → heuristic real-face score 0–1
    │
    ▼
onComplete(passed: boolean, score: number)
```

### Offline Storage (SQLite)

```
users               → enrolled face embeddings
attendance_records  → every auth attempt (synced flag)
face_templates      → per-user embedding versions
```

### Sync & Purge Flow

```
[Device goes online]
    │
    ▼
getUnSyncedRecords() from SQLite
    │
    ▼
uploadBatch() → AWS DynamoDB BatchWriteItem (25/batch)
    │
    ▼
markAsSynced(ids[]) → SQLite UPDATE
    │
    ▼
purgeSyncedRecords() → DELETE WHERE synced = 1
```

---

## 🔧 Integrating into Existing Datalake 3.0 App

### Step 1 – Copy source files

Copy the entire `src/` directory into your existing project. If you already have a `src/` structure, merge selectively:

| What to copy | Where |
|---|---|
| `src/utils/faceRecognition.ts` | Your utils folder |
| `src/utils/livenessDetection.ts` | Your utils folder |
| `src/utils/database.ts` | Your utils folder |
| `src/utils/syncManager.ts` | Your utils folder |
| `src/screens/CameraScreen.tsx` | Your screens folder |
| `src/screens/LivenessScreen.tsx` | Your screens folder |
| `src/screens/ResultScreen.tsx` | Your screens folder |
| `src/screens/SyncScreen.tsx` | Your screens folder |
| `src/store/appStore.ts` | Merge with your store |
| `src/theme.ts` | Merge with your theme |

### Step 2 – Add navigation routes

In your existing navigator, add these routes to `RootStackParamList`:

```typescript
Camera: { mode: 'register' | 'authenticate' };
Liveness: { capturedImagePath: string; userId: string };
Result: { success: boolean; userId: string; message: string; timestamp: number };
Sync: undefined;
```

### Step 3 – Install new native dependencies

```bash
npm install react-native-camera react-native-sqlite-storage \
  react-native-mmkv @react-native-async-storage/async-storage \
  react-native-fs react-native-permissions zustand

# iOS
cd ios && pod install
```

### Step 4 – Android: update build.gradle

Add to `android/app/build.gradle`:

```groovy
defaultConfig {
    missingDimensionStrategy "react-native-camera", "mlkit"
}

dependencies {
    implementation 'com.google.mlkit:face-detection:16.1.5'
}
```

### Step 5 – Configure AWS endpoints

In `src/utils/syncManager.ts`, set your values:

```typescript
const AWS_CONFIG = {
  region: 'ap-south-1',
  dynamoEndpoint: 'https://YOUR_API_GATEWAY_URL.execute-api.ap-south-1.amazonaws.com/prod',
  s3Bucket: 'your-datalake3-bucket',
  apiKey: 'your-api-gateway-key',
};
```

For production, use AWS Cognito Identity Pools instead of a plain API key:

```typescript
import { fromCognitoIdentityPool } from "@aws-sdk/credential-providers";
const credentials = fromCognitoIdentityPool({
  clientConfig: { region: "ap-south-1" },
  identityPoolId: "ap-south-1:YOUR_POOL_ID",
});
```

### Step 6 – Replace demo embedding with TFLite (Production)

In `src/utils/faceRecognition.ts`, replace the `landmarkGeometryDescriptor` block:

```typescript
// 1. Install: npm install @tensorflow/tfjs-react-native @tensorflow/tfjs
// 2. Add model to android/app/src/main/assets/face_descriptor_v2_int8.tflite
//    and ios/DataLake3FaceAuth/face_descriptor_v2_int8.tflite

import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import { bundleResourceIO } from '@tensorflow/tfjs-react-native';

const modelJson = require('../assets/models/face_descriptor_v2_int8.json');
const modelWeights = require('../assets/models/face_descriptor_v2_int8.bin');

// In initialize():
await tf.ready();
this.tfliteModule = await tf.loadGraphModel(bundleResourceIO(modelJson, modelWeights));

// In extractEmbedding():
const cropTensor = await cropAndNormalizeFace(imagePath, faceData.bounds);
const output = this.tfliteModule.predict(cropTensor) as tf.Tensor;
const embedding = await output.data() as Float32Array;
return { vector: l2Normalize(new Float32Array(embedding)), norm: 1.0 };
```

**Recommended open-source models (all <10MB):**
- `MobileFaceNet` (3.8MB, INT8 quantized) — best for Indian demographics
- `MobileNetV2-FaceNet` (4.1MB) — high accuracy, fast
- `ArcFace-MobileNetV2` (5.2MB) — best accuracy for diverse demographics

---

## 📊 Performance Benchmarks (Target)

| Metric | Target | Architecture |
|---|---|---|
| Face detection latency | < 200ms | MLKit on-device |
| Embedding extraction | < 300ms | TFLite INT8 |
| 1:N matching (100 faces) | < 100ms | Cosine similarity |
| **Total auth time** | **< 600ms** | **End-to-end** |
| Face recognition accuracy | > 95% | MobileFaceNet |
| Liveness false-accept rate | < 1% | Active challenges |
| Model size (TFLite) | ~4–6MB | INT8 quantized |
| SQLite DB size (1000 users) | ~12MB | Embedded only |
| **Total app size impact** | **< 20MB** | **Per spec** |

---

## 🔐 Security Notes

1. **Embeddings are stored as float vectors**, not raw images — biometric data cannot be reconstructed
2. **Cosine similarity threshold (0.72)** tuned for balance between FAR and FRR
3. **Liveness challenges are randomized** per session to prevent replay attacks
4. **Anti-spoof passive score** detects flat photo attacks via facial geometry heuristics
5. **Local DB encryption**: use `react-native-sqlite-storage` with SQLCipher for AES-256 at rest
6. **Network sync uses HTTPS only** — `NSAllowsArbitraryLoads` is `false` in Info.plist

---

## 🌍 Indian Demographics Optimization

The MobileFaceNet model should be fine-tuned on:
- **Dataset**: MS-Celeb + VGGFace2 + supplemented with diverse Indian face dataset
- **Lighting**: augment with high-contrast sunlight, low-light, and shadow conditions
- **Skin tone distribution**: ensure training set covers full Fitzpatrick scale I–VI
- **Accessories**: training with glasses, headwear, and partial occlusion

Open-source Indian face datasets:
- IIIT-CFW (Indian faces)
- SCface (surveillance)
- DFW (disguised faces)

---

## 🚀 Release Checklist

- [ ] Replace landmark geometry with TFLite CNN embeddings
- [ ] Configure AWS DynamoDB table and API Gateway endpoint
- [ ] Set up Cognito Identity Pool for secure credential management
- [ ] Enable SQLCipher encryption for local DB
- [ ] Run performance benchmarks on Redmi Note 11 / Samsung M-series (target mid-range)
- [ ] Test offline mode by disabling WiFi and mobile data
- [ ] Test sync & purge with 200+ pending records
- [ ] Submit to Google Play Internal Testing + Apple TestFlight
