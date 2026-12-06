// Cria um segundo aluno (isolamento entre perfis). Executar a partir da pasta da API.
const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');
(async () => {
  const prisma = new PrismaClient();
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'STUDENT' } });
  const passwordHash = await argon2.hash('Senha@123');
  await prisma.user.upsert({ where: { email: 'aluno2@faeterj-petropolis.edu.br' }, update: {}, create: {
    email: 'aluno2@faeterj-petropolis.edu.br', passwordHash, roles: { create: { roleId: role.id } },
    student: { create: { enrollment: '2023100202', name: 'Segundo Aluno de Teste', email: 'aluno2@faeterj-petropolis.edu.br', phone: '24988888888' } } } });
  await prisma.$disconnect();
  console.log('aluno2 criado');
})();
