-- Tabla de bloqueos para edición concurrente (un registro = un usuario a la vez)
CREATE TABLE IF NOT EXISTS bloqueos (
    entidad VARCHAR(50) NOT NULL,
    id_registro INT NOT NULL,
    id_usuario INT NOT NULL,
    nombre_usuario VARCHAR(100) NOT NULL,
    bloqueado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (entidad, id_registro)
) ENGINE=InnoDB;
