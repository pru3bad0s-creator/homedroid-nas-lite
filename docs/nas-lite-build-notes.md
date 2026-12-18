# NAS Lite build scope

SMB is integrated as the optional HomeDroid Alpine module `samba`, listening on TCP 4450 with SMB2/SMB3. Windows 11 24H2+ maps it with `New-SmbMapping -TcpPort 4450`. SSH/SFTP credentials are managed in the existing SSH dashboard page. Hardware validation remains required on the Xiaomi Mi Box S.

## Lightweight LAN services

The Lite catalog also exposes two existing, optional Alpine services:

- **Lighttpd**: read-only/simple web publishing from the USB `Web` folder on TCP 8088. It uses the existing Alpine package and does not need a separate container image.
- **Rsync Read-only Share**: backup pulls from the USB media folder on TCP 8873. The standard rsync daemon port 873 is privileged on Android, so this module deliberately uses 8873; it is read-only and caps concurrent clients at two.

Neither service is installed by default. Enable only the services needed. Both ports are above 1024 and therefore do not require Android root.
