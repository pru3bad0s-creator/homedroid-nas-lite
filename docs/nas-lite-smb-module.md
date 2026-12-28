# SMB NAS module

HomeDroid NAS Lite includes the built-in `samba-nas` module. When the HomeDroid server starts, it installs Samba if needed and enables the SMB daemon for NAS deployments. It runs Samba inside the managed Alpine/PRoot environment and does not require Android root or a second APK.

- SMB 2.1 / SMB 3 only; SMB1 and NetBIOS discovery are disabled.
- TCP port 4450 is used because an unrooted Android app cannot reliably bind privileged TCP 445.
- Share: `/media/HOMEDROID_NAS`, exposed as `HOMEDROID_NAS`.
- Authentication is mandatory. A random password is generated once, persisted with restrictive permissions, and shown in the module's connection details.
- The module can use the selected USB storage through HomeDroid's storage setting.

## Deployment alternative

The Deployments subsystem is designed for HTTP application builds, health checks, web routing and optional load balancing. It does not currently model raw TCP services, SMB credential lifecycle, or a shared-storage mount. Deploying smbd as an ordinary web deployment would therefore be misleading and less reliable. The built-in module is the supported implementation; a future generic TCP-service deployment type would be needed before exposing SMB there.

## Windows 11

Use the Windows mapping procedure in [nas-lite-windows-smb.md](nas-lite-windows-smb.md). Automatic discovery in Explorer's Network view is not guaranteed on the alternate port.
