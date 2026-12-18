# NAS Lite build scope

SMB is integrated as the optional HomeDroid Alpine module `samba`, listening on TCP 4450 with SMB2/SMB3. Windows 11 24H2+ maps it with `New-SmbMapping -TcpPort 4450`. SSH/SFTP credentials are managed in the existing SSH dashboard page. Hardware validation remains required on the Xiaomi Mi Box S.
