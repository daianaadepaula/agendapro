import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Starting database seed...');

  // --- Users ---
  const adminPass = await bcrypt.hash('admin123', 10);
  const providerPass = await bcrypt.hash('provider123', 10);
  const clientPass = await bcrypt.hash('client123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@agendapro.com' },
    update: {},
    create: { name: 'Helena Souza', email: 'admin@agendapro.com', passwordHash: adminPass, role: 'ADMIN' },
  });

  const providerUser1 = await prisma.user.upsert({
    where: { email: 'carlos@agendapro.com' },
    update: {},
    create: { name: 'Carlos Mendes', email: 'carlos@agendapro.com', passwordHash: providerPass, role: 'PROVIDER' },
  });

  const providerUser2 = await prisma.user.upsert({
    where: { email: 'beatriz@agendapro.com' },
    update: {},
    create: { name: 'Beatriz Lima', email: 'beatriz@agendapro.com', passwordHash: providerPass, role: 'PROVIDER' },
  });

  const client = await prisma.user.upsert({
    where: { email: 'ana@agendapro.com' },
    update: {},
    create: { name: 'Ana Martins', email: 'ana@agendapro.com', passwordHash: clientPass, role: 'CLIENT' },
  });

  // --- Provider profiles ---
  const provider1 = await prisma.provider.upsert({
    where: { userId: providerUser1.id },
    update: {},
    create: { userId: providerUser1.id, bio: '12 anos de experiência em cortes masculinos e barba.', rating: 4.9, reviewCount: 327 },
  });

  const provider2 = await prisma.provider.upsert({
    where: { userId: providerUser2.id },
    update: {},
    create: { userId: providerUser2.id, bio: 'Especialista em coloração e tratamentos capilares.', rating: 4.8, reviewCount: 215 },
  });

  // --- Services ---
  const haircut = await prisma.service.upsert({
    where: { name: 'Corte de Cabelo' },
    update: {},
    create: { name: 'Corte de Cabelo', description: 'Corte masculino ou feminino com finalização.', durationMinutes: 45, price: 45, category: 'Cabelo' },
  });

  const beard = await prisma.service.upsert({
    where: { name: 'Barba Completa' },
    update: {},
    create: { name: 'Barba Completa', description: 'Modelagem e acabamento de barba com toalha quente.', durationMinutes: 30, price: 30, category: 'Barba' },
  });

  const coloring = await prisma.service.upsert({
    where: { name: 'Coloração' },
    update: {},
    create: { name: 'Coloração', description: 'Tintura completa com produtos premium.', durationMinutes: 90, price: 120, category: 'Química' },
  });

  const manicure = await prisma.service.upsert({
    where: { name: 'Manicure' },
    update: {},
    create: { name: 'Manicure', description: 'Manicure completa com esmaltação.', durationMinutes: 40, price: 35, category: 'Unhas' },
  });

  // --- Provider-Service links ---
  await prisma.providerService.upsert({
    where: { providerId_serviceId: { providerId: provider1.id, serviceId: haircut.id } },
    update: {},
    create: { providerId: provider1.id, serviceId: haircut.id },
  });

  await prisma.providerService.upsert({
    where: { providerId_serviceId: { providerId: provider1.id, serviceId: beard.id } },
    update: {},
    create: { providerId: provider1.id, serviceId: beard.id },
  });

  await prisma.providerService.upsert({
    where: { providerId_serviceId: { providerId: provider2.id, serviceId: haircut.id } },
    update: {},
    create: { providerId: provider2.id, serviceId: haircut.id },
  });

  await prisma.providerService.upsert({
    where: { providerId_serviceId: { providerId: provider2.id, serviceId: coloring.id } },
    update: {},
    create: { providerId: provider2.id, serviceId: coloring.id },
  });

  // --- Availabilities (Mon–Sat working hours for provider 1) ---
  const days1 = [1, 2, 3, 4, 5, 6];
  for (const dow of days1) {
    await prisma.availability.upsert({
      where: { providerId_dayOfWeek: { providerId: provider1.id, dayOfWeek: dow } },
      update: {},
      create: { providerId: provider1.id, dayOfWeek: dow, startTime: '08:00', endTime: '18:00' },
    });
  }

  const days2 = [1, 2, 3, 4, 5, 6];
  for (const dow of days2) {
    await prisma.availability.upsert({
      where: { providerId_dayOfWeek: { providerId: provider2.id, dayOfWeek: dow } },
      update: {},
      create: { providerId: provider2.id, dayOfWeek: dow, startTime: '09:00', endTime: '19:00' },
    });
  }

  // --- Sample appointment ---
  const today = new Date().toISOString().split('T')[0];
  const existing = await prisma.appointment.findFirst({
    where: { clientId: client.id, providerId: provider1.id, date: today },
  });
  if (!existing) {
    await prisma.appointment.create({
      data: {
        clientId: client.id,
        providerId: provider1.id,
        serviceId: haircut.id,
        date: today,
        startTime: '10:00',
        endTime: '10:45',
        status: 'CONFIRMED',
      },
    });
  }

  console.log('[Seed] Database seeded successfully!');
  console.log('[Seed] Test accounts:');
  console.log('  Admin:    admin@agendapro.com / admin123');
  console.log('  Provider: carlos@agendapro.com / provider123');
  console.log('  Client:   ana@agendapro.com / client123');
}

main()
  .catch((e) => {
    console.error('[Seed] Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
