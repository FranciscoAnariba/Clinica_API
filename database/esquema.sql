DROP DATABASE IF EXISTS clinica_api;
CREATE DATABASE clinica_api CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE clinica_api;

-- Usuarios del sistema
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    hash CHAR(60) NOT NULL,
    rol ENUM('admin', 'operador') NOT NULL DEFAULT 'operador',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Especialidades
CREATE TABLE especialidades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

-- Pacientes (con campo único DNI/identificacion)
CREATE TABLE pacientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    identificacion VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(50) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    correo VARCHAR(120) NOT NULL,
    telefono VARCHAR(15) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pacientes_nombre (nombre, apellido)
) ENGINE=InnoDB;

-- Servicios médicos (para el detalle de la cita)
CREATE TABLE servicios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    precio DECIMAL(10, 2) NOT NULL CHECK (precio >= 0)
) ENGINE=InnoDB;

-- Médicos (con estado activo/inactivo)
CREATE TABLE medicos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    especialidad_id INT NOT NULL,
    nombre VARCHAR(50) NOT NULL,
    apellido VARCHAR(50) NOT NULL,
    numero_colegiado VARCHAR(30) NOT NULL UNIQUE,
    correo VARCHAR(120) NOT NULL UNIQUE,
    telefono VARCHAR(15) NOT NULL,
    estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_medicos_especialidad FOREIGN KEY (especialidad_id)
        REFERENCES especialidades(id) ON DELETE RESTRICT,
    INDEX idx_medicos_filtro (especialidad_id, estado)
) ENGINE=InnoDB;

-- Citas (vinculada al usuario que la registró)
CREATE TABLE citas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paciente_id INT NOT NULL,
    medico_id INT NOT NULL,
    usuario_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    estado ENUM('pendiente', 'confirmada', 'completada', 'cancelada') NOT NULL DEFAULT 'pendiente',
    observaciones VARCHAR(255) NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_citas_paciente FOREIGN KEY (paciente_id)
        REFERENCES pacientes(id) ON DELETE RESTRICT,
    CONSTRAINT fk_citas_medico FOREIGN KEY (medico_id)
        REFERENCES medicos(id) ON DELETE RESTRICT,
    CONSTRAINT fk_citas_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id) ON DELETE RESTRICT,
    INDEX idx_citas_horario (medico_id, fecha, hora, estado)
) ENGINE=InnoDB;

-- Servicios realizados en cada cita
CREATE TABLE cita_servicios (
    cita_id INT NOT NULL,
    servicio_id INT NOT NULL,
    precio_cobrado DECIMAL(10, 2) NOT NULL,
    notas VARCHAR(150) NULL,
    PRIMARY KEY (cita_id, servicio_id),
    CONSTRAINT fk_cs_cita FOREIGN KEY (cita_id)
        REFERENCES citas(id) ON DELETE CASCADE,
    CONSTRAINT fk_cs_servicio FOREIGN KEY (servicio_id)
        REFERENCES servicios(id) ON DELETE RESTRICT
) ENGINE=InnoDB;