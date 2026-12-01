const Security = class {
  // Map en memoria: "Objeto_metodo_perfil" -> true
  constructor() {
    this.permissionMethod = new Map();
  }

  // Carga permisos desde BD al Map (se llama al arrancar el server)
  async loadPermission() {
    const r = await db.query(query.Security.loadPermissions, null);
    if (!r) {
      log.error('No se pudieron cargar los permisos');
      return;
    }
    this.permissionMethod.clear();
    r.forEach((element) => {
      const key = element.object_de + '_' + element.method_de + '_' + element.profile_id;
      this.permissionMethod.set(key, true);
    });
    log.info(`Permisos cargados en Map: ${this.permissionMethod.size}`);
  }

  // Lista claves "Objeto_metodo" permitidas para un profile_id (desde el Map en memoria)
  listMethodsForProfile(profileId) {
    const suffix = '_' + String(profileId);
    const methods = [];
    for (const key of this.permissionMethod.keys()) {
      if (!key.endsWith(suffix)) continue;
      methods.push(key.slice(0, -suffix.length));
    }
    return methods;
  }

  // Consulta rápida: ¿este perfil puede este objeto+método?
  getPermission(objPermission) {
    const key =
      objPermission.object_de + '_' + objPermission.method_de + '_' + objPermission.profile_id;
    return this.permissionMethod.has(key) ? this.permissionMethod.get(key) : false;
  }

  // Pipeline: permiso -> validar -> Reflex -> instanciar BO -> ejecutar método
  async exeMethod(obj) {
    // 1) Autorización
    if (!this.getPermission(obj)) {
      obj.res.json({ msg: 'Acceso denegado' });
      return;
    }

    // 2) Validación de parámetros
    const check = valid.validate(obj.object_de, obj.method_de, obj.params || []);
    if (!check.ok) {
      obj.res.json({ msg: check.msg, err: 'validation' });
      return;
    }

    // 3) Resolver clase BO por object_de
    const ClassRef = reflex.getClass(obj.object_de);
    if (!ClassRef) {
      obj.res.json({ msg: 'Objeto no registrado', err: obj.object_de });
      return;
    }

    // 4) Instanciar BO (inyecta sec para recargar permisos sin global) y localizar método
    const instance = new ClassRef({ db: obj.db, query: obj.query, sec: this });
    const method = instance[obj.method_de];
    if (typeof method !== 'function') {
      obj.res.json({ msg: 'Método no encontrado', err: obj.method_de });
      return;
    }

    // 5) Ejecutar método con params y responder
    try {
      const result = await method.apply(instance, obj.params || []);
      obj.res.json(result);
    } catch (ex) {
      log.error(ex.message || ex);
      obj.res
        .status(500)
        .json({ msg: 'Error de ejecución', err: String(ex.message || ex) });
    }
  }
};

module.exports = Security;
