const pool = require('../config/database');

class TeamModel {
  static async findAll() {
    const [rows] = await pool.query('SELECT * FROM team_members ORDER BY id DESC');
    return rows;
  }

  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM team_members WHERE id = ?', [id]);
    return rows[0];
  }

  static async create(data) {
    const [result] = await pool.query(
      'INSERT INTO team_members (nome, cargo, url_foto, bio_curta) VALUES (?, ?, ?, ?)',
      [data.nome, data.cargo, data.url_foto || null, data.bio_curta || null]
    );
    return result.insertId;
  }

  static async update(id, data) {
    const [result] = await pool.query(
      'UPDATE team_members SET nome = ?, cargo = ?, url_foto = ?, bio_curta = ? WHERE id = ?',
      [data.nome, data.cargo, data.url_foto || null, data.bio_curta || null, id]
    );
    return result.affectedRows;
  }

  static async delete(id) {
    const [result] = await pool.query('DELETE FROM team_members WHERE id = ?', [id]);
    return result.affectedRows;
  }
}

module.exports = TeamModel;