import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database from JSON data...");

  const dataPath = path.join(__dirname, "seed_data.json");
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Seed data file not found at: ${dataPath}`);
  }

  const { categories, sections } = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  // Upsert Categories
  for (const cat of categories) {
    console.log(`Upserting Category: ${cat.name}`);
    await prisma.category.upsert({
      where: { id: cat.id },
      update: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        icon: cat.icon,
        image: cat.image,
        color: cat.color,
        coverImage: cat.coverImage,
        sortOrder: cat.sortOrder,
        status: cat.status,
        seoTitle: cat.seoTitle,
        seoDescription: cat.seoDescription,
      },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        icon: cat.icon,
        image: cat.image,
        color: cat.color,
        coverImage: cat.coverImage,
        sortOrder: cat.sortOrder,
        status: cat.status,
        seoTitle: cat.seoTitle,
        seoDescription: cat.seoDescription,
      },
    });
  }

  // Upsert Sections
  for (const sec of sections) {
    console.log(`Upserting Section: ${sec.name}`);
    await prisma.section.upsert({
      where: { id: sec.id },
      update: {
        name: sec.name,
        slug: sec.slug,
        description: sec.description,
        longDescription: sec.longDescription,
        blockHandle: sec.blockHandle,
        previewImage: sec.previewImage,
        thumbnail: sec.thumbnail,
        previewVideo: sec.previewVideo,
        previewGif: sec.previewGif,
        demoUrl: sec.demoUrl,
        screenshots: sec.screenshots,
        isPremium: sec.isPremium,
        price: sec.price,
        isLimitedTime: sec.isLimitedTime,
        liquidCode: sec.liquidCode,
        cssCode: sec.cssCode,
        jsCode: sec.jsCode,
        version: sec.version,
        status: sec.status,
        isFeatured: sec.isFeatured,
        isNew: sec.isNew,
        features: sec.features,
        changelog: sec.changelog,
        compatibility: sec.compatibility,
        installGuide: sec.installGuide,
        relatedSlugs: sec.relatedSlugs,
        seoTitle: sec.seoTitle,
        seoDescription: sec.seoDescription,
        sortOrder: sec.sortOrder,
        categoryId: sec.categoryId,
      },
      create: {
        id: sec.id,
        name: sec.name,
        slug: sec.slug,
        description: sec.description,
        longDescription: sec.longDescription,
        blockHandle: sec.blockHandle,
        previewImage: sec.previewImage,
        thumbnail: sec.thumbnail,
        previewVideo: sec.previewVideo,
        previewGif: sec.previewGif,
        demoUrl: sec.demoUrl,
        screenshots: sec.screenshots,
        isPremium: sec.isPremium,
        price: sec.price,
        isLimitedTime: sec.isLimitedTime,
        liquidCode: sec.liquidCode,
        cssCode: sec.cssCode,
        jsCode: sec.jsCode,
        version: sec.version,
        status: sec.status,
        isFeatured: sec.isFeatured,
        isNew: sec.isNew,
        features: sec.features,
        changelog: sec.changelog,
        compatibility: sec.compatibility,
        installGuide: sec.installGuide,
        relatedSlugs: sec.relatedSlugs,
        seoTitle: sec.seoTitle,
        seoDescription: sec.seoDescription,
        sortOrder: sec.sortOrder,
        categoryId: sec.categoryId,
      },
    });

    // Seed/Ensure Section Version
    const existingVersion = await prisma.sectionVersion.findFirst({
      where: { sectionId: sec.id, version: sec.version },
    });
    if (!existingVersion) {
      await prisma.sectionVersion.create({
        data: {
          sectionId: sec.id,
          version: sec.version,
          changelog: sec.changelog || "Initial Release",
          liquidCode: sec.liquidCode,
          cssCode: sec.cssCode,
          jsCode: sec.jsCode,
        },
      });
    }
  }

  // Ensure default Global Settings
  const settings = [
    { key: "supportEmail", value: "support@sectioncraft.com" },
    { key: "demoUrl", value: "https://demo.sectioncraft.com" },
    { key: "billingTestMode", value: "false" }, // Production defaults to real billing (change on Vercel if needed)
  ];

  for (const setting of settings) {
    await prisma.globalSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: { key: setting.key, value: setting.value },
    });
  }

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
