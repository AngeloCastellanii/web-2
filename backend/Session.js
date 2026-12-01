const Session = class {
  // Activa express-session en la app con la config global
  constructor(ssn, app) {
    app.use(ssn(config.session));
  }

  // True si el request ya tiene sesión de usuario
  sessionExist(req) {
    if (req.session.sessionObj) return true;
    return false;
  }

  // Guarda en la sesión los datos del usuario autenticado
  createSession(req, r) {
    req.session.sessionObj = {
      user_na: r[0].email,
      user_id: r[0].user_id,
      profile_id: r[0].profile_id,
      profile_name: r[0].profile_name,
      person_id: r[0].person_id,
      first_name: r[0].first_name,
      last_name: r[0].last_name
    };
  }

  // Destruye la cookie/sesión actual
  logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        res.status(500).send(JSON.stringify({ msg: 'Error al cerrar sesión' }));
        return;
      }
      res.send(JSON.stringify({ msg: 'Sesión finalizada' }));
    });
  }

  // Login: valida body -> autentica -> crea sesión -> responde usuario + permisos
  login(req, res) {
    if (req.body.user && req.body.pw) {
      this.authenticate(req, (r) => {
        if (r && r.length > 0) {
          this.createSession(req, r);
          const permissions =
            typeof sec !== 'undefined' && sec.listMethodsForProfile
              ? sec.listMethodsForProfile(r[0].profile_id)
              : [];
          res.end(
            JSON.stringify({
              msg: `Sesión creada para ${r[0].email}`,
              user: {
                user_id: r[0].user_id,
                email: r[0].email,
                profile_id: r[0].profile_id,
                profile_name: r[0].profile_name,
                first_name: r[0].first_name,
                last_name: r[0].last_name,
                permissions
              }
            })
          );
        } else {
          res.end(JSON.stringify({ msg: 'Usuario o contraseña incorrectos' }));
        }
      });
    } else {
      res.end(JSON.stringify({ msg: 'Datos de inicio de sesión inválidos' }));
    }
  }

  // Devuelve el usuario de la sesión + permisos actuales, o 401
  me(req, res) {
    if (this.sessionExist(req)) {
      const sessionUser = req.session.sessionObj;
      const permissions =
        typeof sec !== 'undefined' && sec.listMethodsForProfile
          ? sec.listMethodsForProfile(sessionUser.profile_id)
          : [];
      res.send(
        JSON.stringify({
          user: {
            ...sessionUser,
            permissions
          }
        })
      );
    } else {
      res.status(401).send(JSON.stringify({ msg: 'No hay sesión activa' }));
    }
  }

  // Consulta BD (Querys.Session.authenticate) con email y password
  authenticate(req, callback) {
    const user = req.body.user;
    const pw = req.body.pw;
    db.query(query.Session.authenticate, [user, pw]).then((r) => {
      if (r && r.length > 0) callback(r);
      else callback(false);
    });
  }
};

module.exports = Session;
