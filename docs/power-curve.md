Power Curve Analytics – Feature Specification

1. Purpose

Provide climbers with an automatically‑generated power curve (hang‑time vs. weight) that helps them visualise current power‑endurance capacity and track progress over time.

2. Scope
	•	Platforms: iOS, Android, Web (analytics tab)
	•	Users affected: All athletes who log weighted‑hang sessions.
	•	Deployment target: v2.4 (September 2025 release train).

3. Functional Requirements

ID	Requirement	Priority
F‑1	System fits a continuous exponential→linear model whenever ≥ 4 distinct weight data‑points are available in the selected session window.	Must
F‑2	Default window = 30 most‑recent sessions; user‑adjustable in Settings ▸ Analytics ▸ Power Curve ▸ Sessions Used (range 5–200).	Must
F‑3	For each session, only the maximum hold‑time per weight enters the data set (minimises fatigue bias).	Must
F‑4	If < 4 eligible points after filtering, hide curve and show “Not enough data yet” placeholder.	Must
F‑5	Display scatter of used data points and overlay fitted curve.	Must
F‑6	Display regression diagnostics: R², exponential parameters A, B, linear slope m, breakpoint weight τ.	Should
F‑7	Setting toggle to disable power‑curve computation entirely.	Should

4. Data Pipeline
	1.	Session ingest ⟶ write raw attempts.
	2.	Aggregation job (analytics-worker):
	1.	Filter to last N sessions (default 30; overridable).
	2.	Group by (session_id, weight) → keep row with max hold_time.
	3.	Require ≥ 4 distinct weights → else abort.
	3.	Model‑fit micro‑service (powercurve-fit):
	1.	Receive (weight[], hold_time[]) JSON.
	2.	Run fit_exp_linear algorithm (see Appendix A).
	3.	Persist parameters + diagnostics in analytics.power_curve_fits table keyed by user_id.
	4.	API: GET /v1/analytics/power_curve returns

{
  "points": [{"w":10,"t":15.4}, …],
  "model": {
    "A": 23.1,
    "B": 0.047,
    "m": -0.18,
    "tau": 16.0,
    "r2": 0.92,
    "fitted_at": "2025-07-15T13:22:00Z"
  }
}

5. Algorithm Details
	•	Model form
	•	Exponential for weights ≤ τ:  t = A e^(−B w)
	•	Linear for weights > τ:       t = m w + c with c = A e^(−B τ) − m τ to enforce continuity.
	•	Estimation – grid‑plus‑fit:
	1.	Candidate τ = each internal unique weight.
	2.	For each τ: OLS in log‑space for left segment → A,B; OLS for right segment → m.
	3.	Select τ with minimum RSS; compute R².
	•	Fallback: if left or right segment has < 2 points, skip that τ.
	•	Re‑fit cadence: trigger after every session save or when the user changes session‑window setting.

6. Settings

Setting	Path	Type	Default	Notes
Enable Power Curve	Settings ▸ Analytics	toggle	On	Disables F‑1 – F‑6 when Off.
Sessions Used	Settings ▸ Analytics ▸ Power Curve	integer (5‑200)	30	Value > available sessions is clipped.

7. UI/UX
	•	Analytics Tab → new Power Curve card.
	•	Graph: scatter (points), fitted curve (smooth line), breakpoint marker.
	•	Stats drawer beneath chart listing: R², A, B, m, τ (rounded 3 sig‑figs).
	•	Empty‑state: icon + message “Complete a few more weighted‑hang sessions to unlock your power curve.”
	•	User setting accessible via hamburger ▸ Settings ▸ Analytics.

8. Non‑Functional Requirements
	•	p95 model‑fit latency < 150 ms for 1 k points.
	•	Unit & integration tests covering: data filtering, edge cases, parameter accuracy ±2 %.
	•	Privacy: operates on user‑owned data only; conforms to GDPR export/erase flows.

⸻

Appendix A – Reference Pseudocode (Python‑like)

A,B,m,tau = fit_exp_linear(weights, hold_times)
R2       = 1 - rss / np.var(hold_times, ddof=1)

See RFC‑127‑PowerCurveModeling for full implementation notes.

⸻

Last updated: 2025‑07‑15 by ChatGPT drafting for @blue