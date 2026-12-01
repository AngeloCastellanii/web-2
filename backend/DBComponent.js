const { Pool } = require('pg');

const DBComponent = class {
  constructor() {
    this.pool = new Pool(config.db);
  }

  async query(sentence, params) {
    try {
      const resultSet = await this.pool.query(sentence, params);
      return resultSet.rows;
    } catch (ex) {
      if (typeof log !== 'undefined') log.error(ex.message || ex);
      return false;
    }
  }

  async withTransaction(fn) {
    const client = await this.pool.connect();
    const q = async (sentence, params) => {
      const resultSet = await client.query(sentence, params);
      return resultSet.rows;
    };
    try {
      await client.query('BEGIN');
      const result = await fn(q);
      await client.query('COMMIT');
      return result;
    } catch (ex) {
      try {
        await client.query('ROLLBACK');
      } catch (_) {
        /* ignore rollback errors */
      }
      if (typeof log !== 'undefined') log.error(ex.message || ex);
      throw ex;
    } finally {
      client.release();
    }
  }
};

module.exports = DBComponent;
