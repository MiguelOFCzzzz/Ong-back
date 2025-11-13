const TeamModel = require('../models/teamModel');

class TeamController {
  static async getAll(req, res) {
    try {
      const members = await TeamModel.findAll();
      res.json(members);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar membros' });
    }
  }

  static async getById(req, res) {
    try {
      const member = await TeamModel.findById(req.params.id);
      if (!member) {
        return res.status(404).json({ error: 'Membro não encontrado' });
      }
      res.json(member);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar membro' });
    }
  }

  static async create(req, res) {
    try {
      const id = await TeamModel.create(req.body);
      const newMember = await TeamModel.findById(id);
      res.status(201).json(newMember);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao criar membro' });
    }
  }

  static async update(req, res) {
    try {
      const affected = await TeamModel.update(req.params.id, req.body);
      if (affected === 0) {
        return res.status(404).json({ error: 'Membro não encontrado' });
      }
      const updated = await TeamModel.findById(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao atualizar membro' });
    }
  }

  static async delete(req, res) {
    try {
      const affected = await TeamModel.delete(req.params.id);
      if (affected === 0) {
        return res.status(404).json({ error: 'Membro não encontrado' });
      }
      res.json({ message: 'Membro removido com sucesso' });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao remover membro' });
    }
  }
}

module.exports = TeamController;