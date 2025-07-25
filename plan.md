# plan.md

## 1. Objective
Build the MVP (Phase 1) of Mobetas Hang Timer 2.0 - a PWA for climbers to perform algorithmically-driven fingerboard workouts with three-component exponential decay timing, comprehensive tracking, and offline support.

## 2. Background
From docs/spec.md:
- Core feature is a timer using 3-term exponential decay model: factor_i = a·e^(-b·i) + c·e^(-d·i) + f·e^(-g·i)
- Stack: React 18 + Vite + TypeScript frontend, Firebase backend (Firestore, Functions, Auth)
- Must support offline-first with PWA capabilities
- Key metrics: power, anaerobic, endurance scores with success tracking
- Recommendation engine based on similarity search of past workouts

## 3. Proposed Steps
- [x] 1. Initialize project structure with Vite + React + TypeScript
- [x] 2. Setup Firebase project and emulators (Firestore, Auth, Functions)
- [x] 3. Configure build tooling (ESLint, Prettier, Vitest)
- [x] 4. Create base PWA configuration with service worker
- [x] 5. Implement core mathematical model (coefficient derivation, workout stats)
- [x] 6. Build authentication flow (signup/login with Firebase Auth)
- [x] 7. Create data models and Firestore schema
- [x] 8. Implement timer UI with hang/rest countdown
- [x] 9. Build workout recording and state management (Zustand)
- [x] 10. Add session history and basic analytics views
- [x] 11. Implement power curve analytics (exponential-linear model fitting)
- [x] 12. Create synthetic data generation for testing
- [x] 13. Add CSV export functionality
- [x] 14. Create Profile view with settings and data export
- [x] 15. Implement data migration from localStorage to Firestore
- [x] 16. Add grip management system (add/edit/delete custom grips)
- [x] 17. Create manual data entry view
- [x] 18. Implement session deletion and data management
- [x] 19. Add 1RM trend analysis
- [x] 20. Create workout curve visualization
- [ ] 21. Implement full offline support with IndexedDB
- [ ] 22. Create recommendation engine
- [ ] 23. Setup CI/CD with Google Cloud Build
- [ ] 24. Deploy to Firebase Hosting (staging)
- [ ] 25. Add social features (share workouts, leaderboards)

## 4. Files to Touch/Create
```
/apps/web/
  package.json ✓
  vite.config.ts ✓
  tsconfig.json ✓
  index.html ✓
  /src/
    main.tsx ✓
    App.tsx ✓
    App.css ✓
    /models/
      workout.ts ✓
      user.ts ✓
    /algorithms/
      coefficients.ts ✓
      workoutStats.ts ✓
      powerCurve.ts ✓ (NEW)
      nlsPowerCurve.ts ✓ (NEW)
      recommendations.ts
    /components/
      Calendar.tsx ✓ (NEW)
      GripSelector.tsx ✓ (NEW)
      Login.tsx ✓ (NEW)
      Navigation.tsx ✓ (NEW)
      NumberInput.tsx ✓ (NEW)
      ParameterSlider.tsx ✓ (NEW)
      Timer.tsx ✓
      WorkoutCurve.tsx ✓ (NEW)
      WorkoutEditor.tsx ✓ (NEW)
      /analytics/
        PowerCurveChart.tsx ✓ (NEW)
    /contexts/
      AuthContext.tsx ✓ (NEW)
    /views/
      TimerView.tsx ✓
      HistoryView.tsx ✓
      AnalyticsView.tsx ✓
      ManualEntryView.tsx ✓ (NEW)
      ProfileView.tsx ✓ (NEW)
    /hooks/
      useTimer.ts ✓
      useWorkout.ts ✓
    /store/
      sessionStore.ts ✓
      gripStore.ts ✓
      settingsStore.ts ✓
      workoutStore.ts ✓
    /services/
      firebase.ts ✓
      firestore.ts ✓ (NEW)
      powerCurve.ts ✓ (NEW)
      sessionGenerator.ts ✓ (NEW)
      dataAnalysis.ts ✓ (NEW)
      offline.ts
    /config/
      firebase.ts ✓ (NEW)
    /styles/
      global.css ✓

/functions/
  package.json
  tsconfig.json
  /src/
    index.ts
    sessions.ts
    analytics.ts
    recommendations.ts

/infra/
  firebase.json ✓
  .firebaserc ✓
  cloudbuild.yaml

/docs/
  spec.md ✓
  power-curve.md ✓ (NEW)
  power-curve-implementation.md ✓ (NEW)
```

## 5. Risks / Open Questions
- ✓ Complexity of 3-term exponential model implementation and real-time calculations (SOLVED)
- ✓ Ensuring smooth timer performance with 16ms frame budget (WORKING WELL)
- Offline sync conflicts when multiple devices are used
- ✓ Firebase emulator setup for local development (WORKING)
- ✓ PWA installation and update flow on various mobile browsers (CONFIGURED)
- Testing strategy for timer accuracy and mathematical correctness
- Power curve fitting performance with 1000+ sessions (needs optimization)
- Real-world data noise and outlier handling

## 6. Current Status Summary

### ✅ Completed Features:
1. **Core Timer**: Full 3-term exponential decay model with real-time calculations
2. **Authentication**: Firebase Auth with email/password
3. **Data Persistence**: Full Firestore integration with session storage
4. **PWA**: Manifest, service worker, offline caching configured
5. **Grip Management**: Add/edit/delete custom grips with Firestore sync
6. **Session History**: View, delete, and analyze past sessions
7. **Analytics**: 
   - Basic metrics (volume, success rates)
   - Power curve with advanced NLS fitting
   - 1RM trend analysis
   - Success rate vs parameters charts
8. **Data Export**: JSON and CSV export functionality
9. **Manual Entry**: Add historical data and generate synthetic data
10. **Profile/Settings**: 
    - Adjustable countdown timer
    - Power curve settings
    - Session data management
11. **Workout Visualization**: Real-time curve display during workout
12. **Migration**: Automatic localStorage to Firestore migration

### 🚧 In Progress:
- Offline support (partial - caching works but no IndexedDB sync)
- Recommendation engine (algorithm exists but not integrated)

### ❌ Not Started:
- Cloud Functions for server-side analytics
- CI/CD pipeline
- Production deployment
- Social features
- Advanced offline sync with conflict resolution

## 7. Approval Status
approved - significantly expanded from original plan