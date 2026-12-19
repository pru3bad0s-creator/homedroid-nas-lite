# Windows SMB alternate-port connection

Use Windows 11 24H2 or newer and an elevated PowerShell session. Assign TCP 4450 with `New-SmbMapping -LocalPath Z: -RemotePath \\IP\HOMEDROID_NAS -TcpPort 4450`. The drive is visible in This PC; automatic Network discovery is not promised for the alternate port.
