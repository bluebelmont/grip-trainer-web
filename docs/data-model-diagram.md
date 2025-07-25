# Data Model Hierarchy Visualization

```
┌─────────────────────────────────────────────────────────────────┐
│                           SESSION                                │
│  • User ID, Date, Environmental Context                          │
│  • Total Metrics: Volume, Work Time, 1RM                        │
│  • Quality Flags & User Feedback                                │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                          SET                                │  │
│  │  • Grip Type, Hand, Hold Depth                            │  │
│  │  • Algorithm Parameters (frozen)                          │  │
│  │  • Aggregate Metrics & Success Rates                      │  │
│  │                                                           │  │
│  │  ┌─────────────────────────────────────────────────────┐ │  │
│  │  │                      REP                             │ │  │
│  │  │  • Target vs Actual Duration                        │ │  │
│  │  │  • Success/Failure Details                          │ │  │
│  │  │  • RPE & Physiological Data                         │ │  │
│  │  │  • Rest Period Info                                 │ │  │
│  │  └─────────────────────────────────────────────────────┘ │  │
│  │                         ...                               │  │
│  └───────────────────────────────────────────────────────────┘  │
│                              ...                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Timer Mode (Full Fidelity)
```
User Action → Rep Recording → Set Aggregation → Session Summary
     ↓              ↓                ↓                 ↓
  Precise      Success/Fail    Component Rates    Global Stats
  Timing        Tracking         Analysis         & Trends
```

### 2. Manual Entry (Bootstrap)
```
Quick Entry → Minimal Session → Parameter Estimation → Recommendations
     ↓              ↓                    ↓                    ↓
  Max Hang     Basic Record      Zone Analysis        Initial Curves
```

### 3. Import Flow
```
External Data → Format Conversion → Session Creation → Integration
      ↓                ↓                  ↓                ↓
  CSV/JSON      Standardize         Fill Gaps        Merge History
```

## Key Metrics Tracked

### Rep Level
- **Timing**: Target, Actual, Start, End
- **Performance**: Success, Failure Point/Type
- **Physiology**: RPE, Heart Rate
- **Context**: Rest Duration, Skip Status

### Set Level
- **Config**: Grip Type, Hand, Depth
- **Params**: Power, Anaerobic, Endurance
- **Metrics**: Volume, Max Hang, Success Rates
- **Analysis**: Component-specific performance

### Session Level
- **Meta**: User, Date, Source, Environment
- **Totals**: Sets, Reps, Volume, Work Time
- **Derived**: 1RM, Intensity %, RPE
- **Quality**: Completeness, Data Score

## Privacy & Portability

```
User Data
    ↓
┌─────────┐     ┌──────────┐     ┌─────────┐
│ Export  │ ←→  │ Firebase │ ←→  │ Import  │
│ CSV/JSON│     │ Firestore│     │ External│
└─────────┘     └──────────┘     └─────────┘
    ↓                                  ↑
Local First                    Bootstrap Data
```

## Statistical Outputs

### User Profile
- **Baselines**: 1RM by grip type
- **Optimal Params**: From successful sessions
- **Progress Tracking**: Trends over time
- **Pattern Analysis**: Time of day, rest, etc.

### Recommendations
- **Parameter Tuning**: Based on success rates
- **Volume Guidance**: From historical data
- **Recovery Insights**: Rest day optimization
- **Environmental Factors**: Temperature, readiness correlations