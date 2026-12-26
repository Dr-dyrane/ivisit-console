# Quick Actions source audit — V290
Baseline c56cdc2f. Static source inventory, not a rendered pass. Existing role-specific actions and unavailable constraints must be preserved. Migrate each with its page review; Support deferred.

| Panel | Grouped | Canonical heading | Tap primitive | Tile grid present | Legacy hover present |
|---|---|---|---|---|---|
| AmbulancesPanel.jsx | False | False | False | True | True |
| AnalyticsPanel.jsx | False | False | False | False | False |
| DashboardPanel.jsx | True | True | True | False | False |
| DoctorsPanel.jsx | False | False | False | True | False |
| EmergencyPanel.jsx | True | True | True | False | False |
| HealthNewsPanel.jsx | False | False | False | True | False |
| HospitalsPanel.jsx | True | True | True | False | False |
| InsurancePanel.jsx | False | False | False | True | False |
| MapPanel.jsx | False | False | False | True | True |
| OrganizationsPanel.jsx | False | False | False | True | False |
| PricingContextPanel.jsx | True | True | True | False | False |
| SettingsPanel.jsx | True | True | True | True | False |
| SubscriptionsPanel.jsx | False | False | False | True | False |
| SupportTicketsPanel.jsx | False | False | False | True | True |
| UsersPanel.jsx | False | False | False | True | False |
| VerificationPanel.jsx | False | False | False | True | False |
| VisitsPanel.jsx | False | False | False | True | True |
| WalletPanel.jsx | False | False | False | True | True |

Reference: Dashboard, Hospitals, Requests, Pricing and Settings action groups use shared grouped action primitives. Settings still has non-action account overview tiles. Ambulances, Map, Support, Visits, Wallet include legacy hover patterns; Doctors, Health News, Insurance, Organizations, Subscriptions, Users, Verification have older tile patterns. Analytics needs separate context review, not automatic conversion. Confirm each in real rendered view; do not claim this source scan proves interaction or material parity.
