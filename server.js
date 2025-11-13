// server.js
const express = require('express');
const mysql = require('mysql2/promise');
const { z } = require('zod');
require('dotenv').config({ path: './.env' });
console.log("✅ Variáveis carregadas:", process.env.DB_PORT);


const app = express();
app.use(express.json());

// Configuração do banco de dados
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3307, // <--- adiciona esta linha
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'semeando_futuros'
};


let pool;

// Inicializar conexão com o banco
async function initDatabase() {
  try {
    pool = mysql.createPool(dbConfig);
    console.log('✓ Conectado ao MySQL');
    
    // Criar tabelas se não existirem
    await createTables();
  } catch (error) {
    console.error('Erro ao conectar ao banco:', error);
    process.exit(1);
  }
}

// Criar tabelas
async function createTables() {
  const connection = await pool.getConnection();
  
  try {
    // Tabela de Membros da Equipe
    await connection.query(`
      CREATE TABLE IF NOT EXISTS team_members (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        cargo VARCHAR(255) NOT NULL,
        url_foto TEXT,
        bio_curta TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Tabela de Métricas
    await connection.query(`
      CREATE TABLE IF NOT EXISTS metrics (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        valor VARCHAR(100) NOT NULL,
        icone_svg VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Tabela de Depoimentos
    await connection.query(`
      CREATE TABLE IF NOT EXISTS testimonials (
        id INT AUTO_INCREMENT PRIMARY KEY,
        autor VARCHAR(255) NOT NULL,
        relacao VARCHAR(255) NOT NULL,
        texto TEXT NOT NULL,
        status ENUM('pendente', 'aprovado') DEFAULT 'pendente',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('✓ Tabelas criadas/verificadas');
  } finally {
    connection.release();
  }
}

// ============= VALIDAÇÕES COM ZOD =============
const teamMemberSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  cargo: z.string().min(3, 'Cargo deve ter no mínimo 3 caracteres'),
  url_foto: z.string().url('URL da foto inválida').optional().or(z.literal('')),
  bio_curta: z.string().optional()
});

const metricSchema = z.object({
  titulo: z.string().min(3, 'Título deve ter no mínimo 3 caracteres'),
  valor: z.string().min(1, 'Valor é obrigatório'),
  icone_svg: z.string().optional()
});

const testimonialSchema = z.object({
  autor: z.string().min(3, 'Nome do autor deve ter no mínimo 3 caracteres'),
  relacao: z.string().min(3, 'Relação deve ter no mínimo 3 caracteres'),
  texto: z.string().min(10, 'Depoimento deve ter no mínimo 10 caracteres')
});

// Middleware de validação
function validate(schema) {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      return res.status(400).json({
        error: 'Dados inválidos',
        details: error.errors
      });
    }
  };
}

// ============= ROTAS: MEMBROS DA EQUIPE =============

// GET /api/team - Listar todos os membros
app.get('/api/team', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM team_members ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar membros da equipe' });
  }
});

// GET /api/team/:id - Buscar membro específico
app.get('/api/team/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM team_members WHERE id = ?', [req.params.id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar membro' });
  }
});

// POST /api/team - Criar novo membro
app.post('/api/team', validate(teamMemberSchema), async (req, res) => {
  try {
    const { nome, cargo, url_foto, bio_curta } = req.body;
    
    const [result] = await pool.query(
      'INSERT INTO team_members (nome, cargo, url_foto, bio_curta) VALUES (?, ?, ?, ?)',
      [nome, cargo, url_foto || null, bio_curta || null]
    );
    
    const [newMember] = await pool.query('SELECT * FROM team_members WHERE id = ?', [result.insertId]);
    
    res.status(201).json(newMember[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar membro' });
  }
});

// PUT /api/team/:id - Atualizar membro
app.put('/api/team/:id', validate(teamMemberSchema), async (req, res) => {
  try {
    const { nome, cargo, url_foto, bio_curta } = req.body;
    
    const [result] = await pool.query(
      'UPDATE team_members SET nome = ?, cargo = ?, url_foto = ?, bio_curta = ? WHERE id = ?',
      [nome, cargo, url_foto || null, bio_curta || null, req.params.id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }
    
    const [updated] = await pool.query('SELECT * FROM team_members WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar membro' });
  }
});

// DELETE /api/team/:id - Remover membro
app.delete('/api/team/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM team_members WHERE id = ?', [req.params.id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Membro não encontrado' });
    }
    
    res.json({ message: 'Membro removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover membro' });
  }
});

// ============= ROTAS: MÉTRICAS =============

// GET /api/metrics - Listar todas as métricas
app.get('/api/metrics', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM metrics ORDER BY id DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar métricas' });
  }
});

// POST /api/metrics - Criar nova métrica
app.post('/api/metrics', validate(metricSchema), async (req, res) => {
  try {
    const { titulo, valor, icone_svg } = req.body;
    
    const [result] = await pool.query(
      'INSERT INTO metrics (titulo, valor, icone_svg) VALUES (?, ?, ?)',
      [titulo, valor, icone_svg || null]
    );
    
    const [newMetric] = await pool.query('SELECT * FROM metrics WHERE id = ?', [result.insertId]);
    
    res.status(201).json(newMetric[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar métrica' });
  }
});

// PUT /api/metrics/:id - Atualizar métrica
app.put('/api/metrics/:id', validate(metricSchema), async (req, res) => {
  try {
    const { titulo, valor, icone_svg } = req.body;
    
    const [result] = await pool.query(
      'UPDATE metrics SET titulo = ?, valor = ?, icone_svg = ? WHERE id = ?',
      [titulo, valor, icone_svg || null, req.params.id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Métrica não encontrada' });
    }
    
    const [updated] = await pool.query('SELECT * FROM metrics WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar métrica' });
  }
});

// ============= ROTAS: DEPOIMENTOS =============

// GET /api/testimonials/public - Listar depoimentos aprovados
app.get('/api/testimonials/public', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM testimonials WHERE status = ? ORDER BY created_at DESC',
      ['aprovado']
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar depoimentos' });
  }
});

// GET /api/testimonials/admin - Listar todos os depoimentos
app.get('/api/testimonials/admin', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM testimonials ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar depoimentos' });
  }
});

// POST /api/testimonials - Criar novo depoimento
app.post('/api/testimonials', validate(testimonialSchema), async (req, res) => {
  try {
    const { autor, relacao, texto } = req.body;
    
    const [result] = await pool.query(
      'INSERT INTO testimonials (autor, relacao, texto, status) VALUES (?, ?, ?, ?)',
      [autor, relacao, texto, 'pendente']
    );
    
    const [newTestimonial] = await pool.query('SELECT * FROM testimonials WHERE id = ?', [result.insertId]);
    
    res.status(201).json(newTestimonial[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar depoimento' });
  }
});

// PATCH /api/testimonials/:id/approve - Aprovar depoimento
app.patch('/api/testimonials/:id/approve', async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE testimonials SET status = ? WHERE id = ?',
      ['aprovado', req.params.id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Depoimento não encontrado' });
    }
    
    const [updated] = await pool.query('SELECT * FROM testimonials WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao aprovar depoimento' });
  }
});

// DELETE /api/testimonials/:id - Deletar depoimento
app.delete('/api/testimonials/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM testimonials WHERE id = ?', [req.params.id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Depoimento não encontrado' });
    }
    
    res.json({ message: 'Depoimento removido com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao remover depoimento' });
  }
});

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    message: 'API Semeando Futuros',
    version: '1.0.0',
    endpoints: {
      team: '/api/team',
      metrics: '/api/metrics',
      testimonials: '/api/testimonials'
    }
  });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;

initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
  });
});