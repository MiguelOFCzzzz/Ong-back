const { z } = require('zod');

const teamMemberSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  cargo: z.string().min(3, 'Cargo deve ter no mínimo 3 caracteres'),
  url_foto: z.string().url('URL inválida').optional().or(z.literal('')),
  bio_curta: z.string().optional()
});

module.exports = { teamMemberSchema };