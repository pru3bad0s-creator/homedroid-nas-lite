# SMB NAS acceptance checks

## Automated checks
- [ ] `apps.json` parses and declares an `apk` update driver for Samba.
- [ ] SMB configuration disables SMB1 and guest access, requires `naslite`, and listens on TCP 4450.
- [ ] The generated password persists across restarts and is not written to logs.
- [ ] Built-in catalog exposes `samba-nas` without adding Android root requirements.

## Xiaomi Mi Box S / Windows 11 physical acceptance
- [ ] Select the USB volume as the module's storage.
- [ ] Install and start HomeDroid SMB NAS; confirm TCP 4450 is reachable.
- [ ] Map `\\IP\HOMEDROID_NAS` using the credentials shown in Connection details.
- [ ] Test read, write, rename, delete, reconnect after service restart, and a sustained transfer.
- [ ] Confirm unauthenticated access and SMB1 negotiation fail.

Automated builds cannot prove Android/PRoot socket behavior or USB filesystem permissions; those checks require the target Mi Box S and a Windows 11 client.
