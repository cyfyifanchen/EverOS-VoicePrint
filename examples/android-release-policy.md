# Android rollout criteria

Fictional test policy · REL-04

Keep a new Android build at 10% of eligible devices until its crash rate has stayed below 0.5% for 24 consecutive hours. A reading at or above 0.5% restarts the observation window.

## Reviewing a hold

Record the current rate, affected Android version, owner and next review time in UTC. Compare clean installs with upgrades. Check the rollback build on the affected OS before increasing exposure.
