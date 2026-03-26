# goRanch Mobile

App móvil React Native (Expo) para goRanch — servicio de transporte y mandados.

## Requisitos

- Node.js 18+
- Expo CLI (`npx expo`)
- Expo Go app en tu celular (Android/iOS)
- Laravel backend corriendo en tu PC

## Configuración

1. Edita `src/api/client.js` y cambia `BASE_URL` a la IP de tu computadora:
   ```js
   const BASE_URL = 'http://192.168.x.x:8000/api';
   ```
   - Usa `10.0.2.2` para emulador Android
   - Usa tu IP local (ej: `192.168.1.100`) para Expo Go en celular físico

2. Asegúrate de que Laravel esté corriendo:
   ```bash
   cd ../goRanch-proyect
   php artisan serve --host=0.0.0.0 --port=8000
   ```
   El `--host=0.0.0.0` permite conexiones desde tu celular.

## Ejecución

```bash
npm start
# o
npx expo start
```

Escanea el QR con Expo Go en tu celular.

## Estructura

```
src/
├── api/client.js          # HTTP client con Sanctum token auth
├── context/AuthContext.js  # Estado global de autenticación
├── navigation/AppNavigator.js
├── screens/
│   ├── auth/              # Login, Register, LoginConductor
│   ├── user/              # Dashboard, NuevoViaje, NuevoMandado, Tracking, Historial
│   └── conductor/         # ConductorDashboard (connect, notifications, status)
└── theme.js               # Colores
```

## API Endpoints (Laravel)

- `POST /api/auth/login` — Login usuario
- `POST /api/auth/login-conductor` — Login conductor
- `POST /api/auth/register` — Registro
- `POST /api/viaje` — Crear viaje
- `POST /api/mandado` — Crear mandado
- `GET /api/servicio/{id}/status` — Polling estatus
- `POST /api/servicio/{id}/cancelar` — Cancelar
- `GET /api/mis-servicios` — Historial
- `GET /api/conductor/dashboard` — Dashboard conductor
- `POST /api/conductor/conectar` — Conectar a punto
- `GET /api/conductor/pendientes` — Polling solicitudes
- `POST /api/conductor/servicio/{id}/aceptar` — Aceptar servicio
- `PATCH /api/conductor/servicio/{id}/estatus` — Actualizar estatus
