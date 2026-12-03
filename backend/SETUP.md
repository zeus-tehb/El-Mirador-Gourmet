# API Laravel

La API de Laravel usa la base SQLite conservada en `database/database.sqlite`.
Las migraciones agregan las tablas y columnas que requiere la API; no uses
`migrate:fresh`, porque ese comando elimina las tablas existentes.

Desde una terminal, inicia el backend:

```powershell
Set-Location 'D:\idat clases\desarrollo de interfaces 2\El-Mirador-Gourmet\backend'
C:\xampp\php\php.exe artisan migrate --seed
C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000
```

En otra terminal, inicia React desde la carpeta raíz:

```powershell
Set-Location 'D:\idat clases\desarrollo de interfaces 2\El-Mirador-Gourmet'
npm start
```

La ruta `http://127.0.0.1:8000/api/mesas` devuelve las mesas en JSON. Las APIs de
clientes, reservas y tarjetas requieren una sesión iniciada desde React.
`ApiClientes.jsx`, `ApiMesas.jsx`, `ApiReservas.jsx` y `ApiTarjetas.jsx` contienen
las llamadas de React a sus respectivas rutas Laravel.

Para crear el primer administrador, configura `ADMIN_EMAIL` y `ADMIN_PASSWORD` en
`backend/.env` antes de ejecutar `php artisan migrate --seed`. Usa una contraseña
única de al menos 12 caracteres. El seeder no crea cuentas de cliente de prueba;
las cuentas de cliente se registran desde la página. No compartas ni subas el
archivo `.env` al repositorio.
