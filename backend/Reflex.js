const fs = require('fs');
const path = require('path');

const Reflex = class {
  // Crea el Map de clases y carga todos los BO al instanciar
  constructor() {
    this.classMap = new Map();
    this.loadClasses();
  }

  // Escanea backend/BO/*.js, hace require y registra nombre -> clase
  loadClasses() {
    const boDir = path.join(__dirname, 'BO');
    if (!fs.existsSync(boDir)) {
      log.warn('Carpeta BO no encontrada');
      return;
    }
    fs.readdirSync(boDir)
      .filter((file) => file.endsWith('.js'))
      .forEach((file) => {
        // Employee.js => clave "Employee"
        const className = path.basename(file, '.js');
        try {
          const ClassRef = require(path.join(boDir, file));
          this.classMap.set(className, ClassRef);
          log.info(`BO registrado: ${className}`);
        } catch (ex) {
          log.error(`No se pudo cargar BO ${className}`, ex.message || ex);
        }
      });
  }

  // Devuelve la clase BO por nombre (object_de) o undefined
  getClass(className) {
    return this.classMap.get(className);
  }
};

module.exports = Reflex;
