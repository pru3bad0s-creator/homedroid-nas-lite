# HomeDroid NAS Lite: SMB desde Windows 11

HomeDroid NAS Lite incorpora Samba como módulo integrado opcional. No requiere segunda APK ni root. El proceso se ejecuta dentro del Alpine administrado por HomeDroid.

## Configuración
- Recurso: `HOMEDROID_NAS`.
- SMB 2.1 / SMB 3; SMB1 deshabilitado.
- Puerto TCP alternativo: `4450`.
- Usuario inicial: `naslite`; contraseña aleatoria generada y mostrada en Connection details del módulo HomeDroid SMB NAS.
- Selecciona el disco USB como almacenamiento del módulo desde HomeDroid.
- Se crean Shared/Documents, Shared/Pictures, Shared/Videos, Downloads/Active, Downloads/Completed, Downloads/Temporary, Private y Backups.
- Autenticación obligatoria; acceso limitado a rangos IPv4 privados.

El descubrimiento automático en Network de Windows no se garantiza usando un puerto SMB alternativo. El método soportado es asignar una unidad.

## Windows 11 24H2 o posterior
Abre PowerShell como administrador:

```powershell
$ip = "IP_DE_LA_MI_BOX"
$cred = Get-Credential -UserName "naslite"
New-SmbMapping -LocalPath "Z:" -RemotePath "\\$ip\HOMEDROID_NAS" -TcpPort 4450 -Credential $cred -Persistent $true
```

La unidad Z: aparecerá en Explorador > Este equipo. Validar y desconectar:

```powershell
Test-NetConnection IP_DE_LA_MI_BOX -Port 4450
Get-SmbMapping
Remove-SmbMapping -LocalPath "Z:" -Force
```

El parámetro `-TcpPort` requiere Windows 11 24H2 o posterior y permisos administrativos. En versiones anteriores usa FileX/WebDAV o SSH/SFTP.

## Gestor SSH / SFTP
HomeDroid ya incluye la administración en la sección SSH del panel: configurar/cambiar usuario y contraseña, desactivar acceso por contraseña, gestionar claves públicas y consultar sesiones e historial. El puerto NAS Lite se mantiene en 8022.

```powershell
ssh -p 8022 USUARIO@IP_DE_LA_MI_BOX
sftp -P 8022 USUARIO@IP_DE_LA_MI_BOX
```

## Pruebas en Mi Box S
La compilación y los tests no demuestran conectividad física. En la Mi Box S: instalar SMB NAS, seleccionar el USB como almacenamiento del módulo, iniciar el servicio y validar TCP 4450, autenticación, lectura, escritura, renombrado, borrado y transferencias sostenidas desde Windows 11 24H2. No se garantiza descubrimiento automático en Network con el puerto 4450.