# API REST - Clinica "Los Dolores" (Gestion de Citas Medicas)

Proyecto Final - Programación Aplicada (DIA-117)
* **Caso Elegido:** "Citas de una Clinica"
* **Integrantes:**
    1. Katerin Jazmín Rodríguez Hernandez 20212530053
    2. Francisco Javier Anariba Ortega 20211031055
    3. Rocío Danely Lagos Luque 20201003291
       
## 1. Requisitos Previos:
* Node.js v20 o Superior
* MYSQL 8.0 o Superior
* Postman

## 2. Instalacion y Ejecucion:
1. Clonar el repositorio:
```bash
    git clone https://github.com/FranciscoAnariba/Clinica_API.git
    cd Clinica_API
```
2. Instalar dependencias:
```bash
   npm install
```
3. Copiar .env.example a .env y configurar credenciales MYSQL
```bash
    cp .env.example .env
```
4. Crear la base de datos y cargar los datos:
```bash
    npm run db
    npm run semilla
```
5. Iniciar el servidor
```bash
    npm start
```
## 3. Variables de Entorno
| Variable | Descripción | Ejemplo |
| :--- | :--- | :--- |
| `PORT` | Puerto donde escucha el servidor Express | `3000` |
| `DB_HOST` | Host del servidor MySQL | `localhost` |
| `DB_PORT` | Puerto de MySQL | `3306` |
| `DB_USER` | Usuario de base de datos | `root` |
| `DB_PASSWORD` | Contraseña de MySQL | `secret` |
| `DB_NAME` | Nombre de la base de datos | `clinica_api` |
| `JWT_SECRET` | Llave secreta para firmar tokens JWT (mín. 32 caracteres) | `476e595835b2f3c3a39328a7ce559574...` |
| `JWT_EXPIRA` | Tiempo de expiración del token | `2h` |
| `CORS_ORIGEN` | Origen permitido para peticiones CORS | `http://localhost:5500` |

## 4. Tabla de Endpoints

### Salud y Autenticación
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/salud` | Público | Verifica estado de la API y conexión a MySQL |
| `POST` | `/api/auth/login` | Público | Inicia sesión y devuelve token JWT válido por 2h |
| `POST` | `/api/auth/registro` | Admin | Registra un nuevo usuario operador en el sistema |
| `GET` | `/api/auth/perfil` | Autenticado | Devuelve los datos del usuario autenticado |

### Catálogo 1: Especialidades
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/especialidades` | Autenticado | Lista especialidades con paginación y ordenamiento |
| `GET` | `/api/especialidades/:id` | Autenticado | Obtiene una especialidad por ID |
| `POST` | `/api/especialidades` | Admin | Crea una nueva especialidad |
| `PUT` | `/api/especialidades/:id` | Admin | Actualiza una especialidad existente |
| `DELETE` | `/api/especialidades/:id` | Admin | Elimina una especialidad sin médicos asociados |

### Catálogo 2: Pacientes
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pacientes` | Autenticado | Lista pacientes (filtros por nombre/DNI y paginación) |
| `GET` | `/api/pacientes/:id` | Autenticado | Obtiene un paciente por ID |
| `POST` | `/api/pacientes` | Autenticado | Registra un nuevo paciente |
| `PUT` | `/api/pacientes/:id` | Autenticado | Actualiza los datos de un paciente |
| `DELETE` | `/api/pacientes/:id` | Admin | Elimina un paciente sin historial de citas |

### Catálogo 3: Servicios Médicos
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/servicios` | Autenticado | Lista los servicios médicos y sus tarifas |
| `GET` | `/api/servicios/:id` | Autenticado | Obtiene el detalle de un servicio |
| `POST` | `/api/servicios` | Admin | Crea un nuevo servicio médico |
| `PUT` | `/api/servicios/:id` | Admin | Modifica un servicio médico |
| `DELETE` | `/api/servicios/:id` | Admin | Elimina un servicio sin citas asociadas |

### Entidad Principal: Médicos
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/medicos` | Autenticado | Lista médicos con filtros (`especialidad_id`, `estado`), búsqueda y ordenamiento |
| `GET` | `/api/medicos/:id` | Autenticado | Obtiene el perfil de un médico |
| `POST` | `/api/medicos` | Admin | Registra un médico (inicia en estado `activo`) |
| `PUT` | `/api/medicos/:id` | Admin | Actualiza datos de un médico |
| `PATCH` | `/api/medicos/:id/estado` | Admin | Cambia estado del médico entre `activo` e `inactivo` |
| `DELETE` | `/api/medicos/:id` | Admin | Elimina un médico sin citas registradas |

### Transacción: Citas Médicas
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/citas` | Autenticado | Lista citas con filtros (`estado`, `medico_id`, `paciente_id`, fechas) |
| `GET` | `/api/citas/:id` | Autenticado | Muestra cita completa con paciente, médico, usuario y servicios (`JOIN`) |
| `POST` | `/api/citas` | Autenticado | Agenda una cita con sus servicios en transacción SQL (valida no traslape) |
| `PATCH` | `/api/citas/:id/completar` | Autenticado | Marca una cita pendiente/confirmada como `completada` |
| `PATCH` | `/api/citas/:id/cancelar` | Autenticado | Cancela una cita pendiente/confirmada |

### Reportes
| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reportes/citas-pendientes` | Autenticado | Lista citas programadas pendientes o vencidas |
| `GET` | `/api/reportes/medicos-mas-solicitados` | Admin | Top 5 médicos con más citas en un rango de fechas (`GROUP BY`) |
