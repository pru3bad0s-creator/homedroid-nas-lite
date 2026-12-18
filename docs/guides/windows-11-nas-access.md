# Windows 11 access to HomeDroid NAS Lite

## Important: SMB discovery is not available in the no-root build

Windows file sharing (SMB) uses TCP 445. HomeDroid runs as an ordinary Android application UID. On standard Android kernels, an unprivileged app cannot bind ports below 1024 unless the OS grants `CAP_NET_BIND_SERVICE` or a privileged system service forwards the port. The APK cannot grant itself that capability, and Alpine/proot does not change the Android host network privileges.

Consequently, running Samba inside Alpine on TCP 1445 (or another high port) is **not** equivalent to a Windows SMB share: Windows Explorer's native `\\host\share` client connects to TCP 445 and does not let the user specify an alternate SMB port. HomeDroid must not report SMB as running or advertise an SMB share until a real TCP 445 service is available and tested from Windows.

This is a platform limitation, not a missing Samba package. Do not enable root, change Android kernel settings, or silently expose an insecure guest share as a workaround.

## Supported no-root alternative: map the existing SFTP service as a Windows drive

HomeDroid already includes an SSH/SFTP server on TCP 8022 with public-key authentication. Windows can mount that SFTP filesystem as a drive using the open-source WinFsp + SSHFS-Win client. This is a mapped filesystem in **This PC**, not native SMB discovery in the Windows **Network** browser.

### 1. Prepare HomeDroid

1. Start HomeDroid Server.
2. Ensure SSH/SFTP is enabled and listening on TCP 8022.
3. Add the Windows PC's public SSH key in HomeDroid's SSH authorized-keys settings.
4. On the Mi Box, select the USB volume for NAS storage and grant the Android storage permission requested by HomeDroid.
5. Confirm the NAS directory exists and is writable. The USB volume path is usually `/storage/<VOLUME-UUID>/HOMEDROID_NAS`; the UUID is device-specific. Do not assume the internal-storage path is the USB path.

### 2. Install the Windows client

Install WinFsp and SSHFS-Win. The SSHFS-Win project documents installation and mapping from File Explorer. With WinGet:

```powershell
winget install SSHFS-Win.SSHFS-Win
```

If WinFsp is not installed by the package, install the latest WinFsp release separately.

### 3. Configure the SSH key

SSHFS-Win uses the Windows OpenSSH key configuration. If the key is not the default key, add a host entry to `%USERPROFILE%\\.ssh\\config`:

```sshconfig
Host homedroid-nas
    HostName <IP_DE_LA_MI_BOX>
    User <USUARIO_SSH>
    Port 8022
    IdentityFile ~/.ssh/id_ed25519
    IdentitiesOnly yes
```

Use the actual SSH username shown by the successful SSH session. The username in an Android shell may look like `u0_aNN`; do not copy an example value without checking the device.

### 4. Find the USB volume path

From Windows PowerShell, use the same SSH key to inspect the available storage volume names:

```powershell
ssh homedroid-nas "ls -la /storage"
```

Identify the USB volume UUID and verify that `HOMEDROID_NAS` is present and writable. If the Android shell cannot access that path, resolve the Android storage permission/SAF issue first; do not map a different folder and call it the USB NAS.

### 5. Map the drive in Windows 11

Open File Explorer > This PC > Map network drive. Choose a drive letter and enter:

```text
\\sshfs.r\\<USUARIO_SSH>@homedroid-nas\\storage\\<VOLUME-UUID>\\HOMEDROID_NAS
```

The `sshfs.r` prefix maps an absolute path on the SSHFS host. The host alias uses the SSH config above, including port 8022 and the selected key. Save the connection if Windows offers that option.

The mapped drive appears in **This PC** as a network drive. It does **not** create an SMB share and does not guarantee automatic appearance under the **Network** discovery section.

### 6. Validate before relying on it

- Create a test folder and text file from Windows.
- Read and edit the file from Windows.
- Confirm the same file is visible in HomeDroid's file manager.
- Rename and delete the test file.
- Copy a multi-megabyte file and compare its size/checksum on both sides.
- Repeat after stopping and restarting the HomeDroid server.
- Repeat after safely ejecting and reconnecting the USB disk.
- Test with a second LAN client if simultaneous access is required.

Do not store important data on the USB disk until write access and persistence have been verified on the actual Mi Box.

## What is required for true SMB in Windows Network

One of these must be available:

1. A rooted/custom Android system or OEM service that grants a narrowly scoped privileged listener/forwarder for TCP 445; or
2. A separate LAN device (router, NAS, mini-PC) that provides SMB and mounts/synchronizes the HomeDroid storage through a supported protocol.

Without one of these, a no-root APK cannot honestly provide native Windows SMB discovery. WebDAV is not a drop-in replacement for modern Windows SMB discovery and should only be considered as a separately tested mapped-location option.
