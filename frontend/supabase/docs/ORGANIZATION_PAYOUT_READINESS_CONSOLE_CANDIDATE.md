# Organization payout Console readiness candidate

Retains the approved Demo workflow untouched in isolated sessions. The real
organization-admin scope must receive a fresh exact actor/org/live readiness
receipt from the existing create-payout Edge action before exposing Withdraw.
The actual action repeats readiness and verifies the actor in the Edge
request. Confirm withdrawal requests real money movement; no bank success is
inferred from submission. A scoped local request ID is persisted before the
write, survives navigation/reload, and is used for a user-directed retry or
status read. A pending draft exposes Check withdrawal even when readiness is
revoked; this does not permit a new withdrawal. The canonical receipt RPC must
match exact request ID, amount, currency and known state. No competing wallet
authority, new DB, config or provider credentials. Hosted read-only readiness
per organization and coordinated App Edge promotion precede UI deployment.
Mocked tests cover revoked readiness, test mode, stale and wrong scope, exact
retry ID, confirmation and pending status. No live withdrawal was tested.
