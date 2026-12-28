# HomeDroid NAS Lite: SMB desde Windows 11

HomeDroid NAS Lite incorpora Samba como módulo integrado opcional. No requiere segunda APK ni root. El proceso se ejecuta dentro del Alpine/PRoot administrado por HomeDroid.

## Configuración
- Recurso compartido: `HOMEDROID_NAS`.
- SMB 2.1 / SMB 3; SMB1 y NetBIOS deshabilitados.
- Puerto TCP alternativo: `4450`.
- Usuario inicial: `naslite`; contraseña aleatoria persistente, visible en Connection details del módulo HomeDroid SMB NAS.
- Selecciona el disco USB como almacenamiento del módulo desde HomeDroid.
- Autenticación obligatoria; no se permite acceso guest.

## Windows 11 24H2 o posterior

Abre PowerShell como administrador:

```powershell
$ip = "IP_DE_LA_MI_BOX"
$cred = Get-Credential -UserName "naslite"
New-SmbMapping -LocalPath "Z:" -RemotePath "\\$ip\HOMEDROID_NAS" -TcpPort 4450 -Credential $cred -Persistent $true
```

Validar y desconectar:

```powershell
Test-NetConnection IP_DE_LA_MI_BOX -Port 4450
Get-SmbMapping
Remove-SmbMapping -LocalPath "Z:" -Force
```

El parámetro `-TcpPort` requiere Windows 11 24H2 o posterior. El descubrimiento automático en Network no se garantiza usando el puerto 4450; asigna la unidad por IP.

## Alternativa Deployments

Deployments administra aplicaciones HTTP, no servicios TCP/SMB. No se recomienda instalar Samba allí hasta que exista soporte explícito para servicios TCP, puertos publicados y almacenamiento persistente compartido. Built-in es la opción soportada y de menor consumo.

## Alcance de las pruebas

La compilación y los tests automatizados no demuestran conectividad física. En la Mi Box S valida TCP 4450, autenticación, lectura, escritura, renombrado, borrado y transferencias sostenidas desde Windows 11.
