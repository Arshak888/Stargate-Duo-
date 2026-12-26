import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const games = [
  { slug: "quick-draw", name: "Quick Draw", description: "A fast-paced drawing and guessing party game.", minPlayers: 2, maxPlayers: 8 },
  { slug: "word-clash", name: "Word Clash", description: "A friendly word challenge for quick thinkers.", minPlayers: 2, maxPlayers: 6 },
  { slug: "mini-golf", name: "Mini Golf", description: "A casual mini golf room for friends.", minPlayers: 2, maxPlayers: 4 }
];

async function main() {
  for (const game of games) {
    await prisma.game.upsert({
      where: { slug: game.slug },
      create: { ...game, isActive: true },
      update: { name: game.name, description: game.description, minPlayers: game.minPlayers, maxPlayers: game.maxPlayers, isActive: true }
    });
  }
  console.log(`Seeded ${games.length} game catalog entries.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
