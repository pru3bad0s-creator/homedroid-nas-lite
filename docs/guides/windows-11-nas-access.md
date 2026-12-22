# Windows 11 access to HomeDroid NAS Lite

## SMB option without root: anSMBserver companion

The best of the two evaluated projects for a no-root Android SMB 2/3 server is [anSMBserver](https://github.com/mycccc/anSMBserver). It is a separate Android application, not code embedded into HomeDroid. This release package therefore provides two APKs: HomeDroid NAS Lite and the anSMBserver companion.

- SMB dialect: up to SMB 3.0.
- Android: API 23+; ARM64 and x86_64.
- Root: not required.
- Default port: TCP 4450 (unprivileged).
- Authentication: username/password; change the default credentials immediately.
- Default share: `Internal`, rooted at `/storage/emulated/0/`.
- Important: upstream 1.0 documents that reading file contents back from the share was not verified; writing and directory enumeration were verified. It also has no USB-volume picker/multiple-share UI and no network discovery/broadcast.

### Windows 11 limitation

Windows Explorer's built-in SMB client uses TCP 445 and does not provide a setting for an alternate SMB port. Therefore `\\IP\Internal` will not connect directly to an SMB server listening on 4450, and the device will not automatically appear under Windows Network. anSMBserver is useful with an SMB client that explicitly supports custom ports, but it does not by itself meet the exact Windows Explorer discovery objective.

Do not install SimbaDroid for this no-root use case: its upstream project requires root for full functionality, is limited to SMB1, and documents unauthenticated shares. SMB1 is unsuitable for a modern Windows 11 file-sharing setup.

### Install and test anSMBserver

1. Install `anSMBserver-1.0-release.apk` from the companion APK in this build.
2. Open it on the Mi Box and grant its requested all-files storage permission.
3. Change the default username/password before starting the server.
4. Start the server and note its LAN IP and TCP port (default 4450).
5. Confirm that the client is on the same LAN.
6. Use a Windows SMB client that explicitly supports a custom TCP port, and connect to the displayed SMB address.
7. Test listing, creating, writing, reading, renaming and deleting disposable files. Upstream 1.0 did not verify read-back of file contents, so treat this as an explicit device/client acceptance test.
8. Confirm which storage root is exposed. Upstream 1.0 defaults to internal shared storage; do not assume the USB disk is shared. If the app cannot select the USB volume, this companion build does not expose the NAS USB directory through SMB.

### HomeDroid services remain available

HomeDroid continues to provide SSH/SFTP on TCP 8022, aria2 RPC on TCP 6800 and its web panel. These are separate services and do not make SMB appear in Windows Network.

## SimbaDroid evaluation

[SimbaDroid](https://github.com/buttercookie42/SimbaDroid) is not selected: upstream states it needs root for full port-445 functionality, uses SMB1 only, and exposes shares without authentication/configurable credentials. It is not an appropriate fit for this no-root Windows 11 target.

## Supported HomeDroid no-root file access: SFTP mapped drive

HomeDroid includes SSH/SFTP on TCP 8022. Windows can map it as a drive using WinFsp + SSHFS-Win. This is a mapped filesystem in This PC, not native SMB discovery in the Windows Network browser.

1. Start HomeDroid Server and enable SSH/SFTP on TCP 8022.
2. Add the Windows PC's public SSH key in HomeDroid.
3. Select the USB volume for NAS storage and grant Android storage access.
4. Inspect `/storage` over SSH to identify the USB volume UUID and verify `HOMEDROID_NAS` exists.
5. Install WinFsp and SSHFS-Win on Windows 11.
6. Map the SFTP path using the SSH host, username, port 8022 and key.
7. Test create/read/edit/rename/delete and compare a copied file's checksum.
8. Repeat after restarting HomeDroid and reconnecting the USB disk.

SFTP is the reliable no-root fallback if the SMB companion cannot access the external USB volume or if the Windows SMB client cannot use port 4450.

## Acceptance criteria

Do not claim that the Mi Box is visible as a native Windows SMB device until the actual Windows 11 client has connected successfully and completed read/write tests. anSMBserver on port 4450 is a useful no-root SMB experiment, but is not equivalent to a TCP 445 share or Windows Network discovery.
