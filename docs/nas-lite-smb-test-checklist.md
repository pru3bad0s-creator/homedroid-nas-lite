# SMB NAS acceptance checks

Test the built-in `samba-nas` module on Xiaomi Mi Box S. Confirm the USB volume is selected as module storage, SMB listens on TCP 4450, and Windows 11 24H2 maps `\\IP\HOMEDROID_NAS` using `New-SmbMapping -TcpPort 4450`. Verify credentials from the module notice and test read/write/rename/delete.
