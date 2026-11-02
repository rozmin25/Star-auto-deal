import { PrismaClient, Availability } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { passwordProblem } from "../src/lib/auth/password-policy";

const db = new PrismaClient();

const demoCars = [
  { make: "DemoMake", model: "Alpha SUV", variant: "Sample 2.0", year: 2022, price: 1850000, mileage: 24000, fuelType: "Diesel", transmission: "Automatic", bodyType: "SUV", featured: true, features: ["Sunroof", "Rear camera"] },
  { make: "DemoMake", model: "Beta Sedan", variant: "Sample 1.5", year: 2021, price: 1100000, mileage: 38000, fuelType: "Petrol", transmission: "Manual", bodyType: "Sedan", featured: true, features: ["Cruise control"] },
  { make: "SampleMotors", model: "City Hatch", variant: "Sample 1.2", year: 2020, price: 520000, mileage: 52000, fuelType: "Petrol", transmission: "Manual", bodyType: "Hatchback", featured: false, features: ["Touchscreen"] },
  { make: "SampleMotors", model: "Prime Luxury", variant: "Sample 3.0", year: 2023, price: 4900000, mileage: 9000, fuelType: "Petrol", transmission: "Automatic", bodyType: "Luxury", featured: true, features: ["Leather seats", "Panoramic roof"], availability: Availability.SOLD },
];

async function main() {
  await db.businessSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      businessName: "Star Auto Deal",
      phone: "+00 00000 00000 (placeholder)",
      whatsapp: "000000000000",
      email: "placeholder@example.com",
      address: "Placeholder address - update in admin",
      mapsUrl: null,
      instagramUrl: "https://www.instagram.com/star.autodeal/",
      openingHours: [{ label: "", value: "Placeholder hours - update in admin" }],
    },
  });

  // Demo inventory is opt-in. This prevents fictional vehicles from appearing on a live site
  // when the seed command is run without an explicit environment setting.
  const withDemo = process.env.SEED_DEMO_CARS === "true";
  for (const { features, availability, ...c } of withDemo ? demoCars : []) {
    const slug = `demo-${c.year}-${c.make}-${c.model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await db.car.upsert({
      where: { slug },
      update: {},
      create: {
        ...c, slug, isDemo: true, availability: availability ?? Availability.AVAILABLE,
        description: "DEMO / SAMPLE VEHICLE - not real Star Auto Deal inventory.",
        features: { create: features.map((feature) => ({ feature })) },
      },
    });
  }

  // Sample FAQs, only when the table is empty. They describe how the website works and make no promises about
  // services, warranties or finance, so they are safe defaults. The owner edits or replaces them in Admin > FAQs.
  if ((await db.faq.count()) === 0) {
    const faqs: [string, string][] = [
      ["How do I know if a car is still available?", "Every car page shows its current status: Available, Reserved or Sold. If you are unsure, tap Enquire Now, call or WhatsApp us and we will confirm."],
      ["What does Reserved mean?", "Reserved means a customer has asked us to hold the car. It can become available again, so you are welcome to enquire."],
      ["Is the price shown the final price?", "The price on each car page is the asking price we have listed. Contact us to confirm the price and anything that is included."],
      ["Can I ask for more photos or details about a car?", "Yes. Use Enquire Now on the car page, or message us on WhatsApp, and tell us what you would like to know."],
      ["How can I visit or see a car in person?", "Send an enquiry or call us with the car you are interested in. Our address and opening hours are on the Contact page."],
      ["What happens after I send an enquiry or callback request?", "Your message goes straight to our team, and we will contact you using the phone number or method you gave us."],
    ];
    await db.faq.createMany({ data: faqs.map(([question, answer], i) => ({ question, answer, sortOrder: i })) });
    console.log("Sample FAQs created (review them in Admin > FAQs).");
  }

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME || "Admin";
  if (email && password) {
    // Same rules as the Change Password page: 12+ characters, nothing common or guessable.
    const problem = passwordProblem(password, { email, name });
    if (problem) throw new Error(`SEED_ADMIN_PASSWORD rejected: ${problem}.`);
    await db.user.upsert({
      where: { email: email.toLowerCase() },
      update: {},
      create: { email: email.toLowerCase(), name, passwordHash: await hash(password), role: "ADMIN" },
    });
    console.log("Admin user ready:", email, "(change the password after first sign-in if it was shared)");
  } else {
    console.log("Skipped admin creation (set ADMIN_EMAIL and SEED_ADMIN_PASSWORD).");
  }
  console.log(withDemo ? "Demo cars created (remove them in Admin > All cars before launch)." : "Demo cars skipped (set SEED_DEMO_CARS=true to add local sample vehicles).");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
