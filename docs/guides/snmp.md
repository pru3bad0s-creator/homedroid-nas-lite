# SNMP support status

**Status: not implemented in HomeDroid NAS Lite.**

The Deployments page now states this limitation explicitly. HomeDroid currently has no built-in SNMP agent and does not publish Android device or NAS host metrics through SNMP. A deployment created in that page is an application process managed by the Alpine/proot deployment runtime; it is not an SNMP feature and must not be presented as one.

## Non-root constraints

- Android applications run under an unprivileged app UID. Binding the standard SNMP UDP port 161 is not available to the app without elevated privileges/capabilities.
- A future non-root implementation must use an unprivileged UDP port (for example UDP 1161) and show the actual port in the UI. Monitoring clients must be configured to query that port explicitly.
- The agent must run under the Android app lifecycle, be stopped cleanly, and avoid requiring root, su, kernel changes, or a privileged container.
- Host metrics must come from Android APIs or files readable by the app UID. Metrics that Android does not expose to an ordinary app must be marked unavailable; container/proot statistics must not be labelled as physical-device metrics.

## Security requirements for a future implementation

Prefer SNMPv3 with authentication and privacy. If SNMPv2c is ever offered, it must be read-only, disabled by default, restricted to explicitly allowed LAN clients where feasible, and clearly warn that community strings are transmitted without encryption. Do not expose SNMP to the public internet.

## Validation required before marking it available

1. Build and install the APK on the target Android TV device without root.
2. Start and stop the agent from HomeDroid and verify that it survives normal screen/app transitions as designed.
3. Query the configured UDP port from a second LAN device using an SNMP manager.
4. Verify supported system OIDs and confirm that reported values describe the Android host, not only the Alpine/proot environment.
5. Verify rejected credentials, unauthorized sources, malformed packets, port conflicts, app shutdown, and device restart.
6. Measure idle CPU and memory use on the Xiaomi Mi Box S (first generation).

Until those checks pass, the Deployments page must continue to show SNMP as unavailable.