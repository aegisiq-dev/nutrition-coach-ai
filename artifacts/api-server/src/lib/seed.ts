import { db } from "@workspace/db";
import { foodsTable, citiesTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const foods = [
  // Rice dishes
  { nameEn: "Chicken Biryani", nameUr: "مرغی بریانی", nameRomanUr: "Murgh Biryani", category: "rice", caloriesPer100g: 185, proteinPer100g: 11, carbsPer100g: 22, fatPer100g: 5.5, typicalServingG: 350, cities: ["karachi", "lahore", "islamabad", "general"], tags: ["popular", "main_course"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },
  { nameEn: "Beef Biryani", nameUr: "گائے کا گوشت بریانی", nameRomanUr: "Gosht Biryani", category: "rice", caloriesPer100g: 195, proteinPer100g: 12, carbsPer100g: 22, fatPer100g: 6.5, typicalServingG: 350, cities: ["karachi", "lahore", "islamabad", "general"], tags: ["popular", "main_course"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },
  { nameEn: "White Rice", nameUr: "سادہ چاول", nameRomanUr: "Sada Chawal", category: "rice", caloriesPer100g: 130, proteinPer100g: 2.7, carbsPer100g: 28, fatPer100g: 0.3, typicalServingG: 200, cities: ["general"], tags: ["staple"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Pulao", nameUr: "پلاؤ", nameRomanUr: "Pulao", category: "rice", caloriesPer100g: 160, proteinPer100g: 6, carbsPer100g: 26, fatPer100g: 4, typicalServingG: 300, cities: ["islamabad", "lahore", "general"], tags: ["festive"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },

  // Breads
  { nameEn: "Roti", nameUr: "روٹی", nameRomanUr: "Roti", category: "bread", caloriesPer100g: 264, proteinPer100g: 8.7, carbsPer100g: 54, fatPer100g: 2.7, typicalServingG: 60, cities: ["general"], tags: ["staple", "everyday"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Naan", nameUr: "نان", nameRomanUr: "Naan", category: "bread", caloriesPer100g: 310, proteinPer100g: 9, carbsPer100g: 58, fatPer100g: 6, typicalServingG: 90, cities: ["lahore", "islamabad", "general"], tags: ["restaurant"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Paratha", nameUr: "پراٹھہ", nameRomanUr: "Paratha", category: "bread", caloriesPer100g: 326, proteinPer100g: 7, carbsPer100g: 46, fatPer100g: 13, typicalServingG: 80, cities: ["lahore", "general"], tags: ["breakfast", "popular"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },
  { nameEn: "Aloo Paratha", nameUr: "آلو پراٹھہ", nameRomanUr: "Aloo Paratha", category: "bread", caloriesPer100g: 285, proteinPer100g: 6.5, carbsPer100g: 41, fatPer100g: 11, typicalServingG: 120, cities: ["lahore", "general"], tags: ["breakfast", "popular"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },
  { nameEn: "Chapati (Whole Wheat)", nameUr: "چپاتی", nameRomanUr: "Chapati", category: "bread", caloriesPer100g: 238, proteinPer100g: 8, carbsPer100g: 48, fatPer100g: 2, typicalServingG: 60, cities: ["general"], tags: ["healthy", "staple"], isDiabetesFriendly: true, isHighProtein: false, isFried: false },

  // Curries
  { nameEn: "Chicken Karahi", nameUr: "مرغی کڑاہی", nameRomanUr: "Murgh Karahi", category: "curry", caloriesPer100g: 195, proteinPer100g: 18, carbsPer100g: 5, fatPer100g: 12, typicalServingG: 250, cities: ["karachi", "lahore", "islamabad", "general"], tags: ["popular", "main_course"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Mutton Karahi", nameUr: "مٹن کڑاہی", nameRomanUr: "Mutton Karahi", category: "curry", caloriesPer100g: 220, proteinPer100g: 19, carbsPer100g: 4, fatPer100g: 15, typicalServingG: 250, cities: ["islamabad", "lahore", "general"], tags: ["popular", "main_course"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Daal Mash", nameUr: "دال ماش", nameRomanUr: "Daal Mash", category: "lentil", caloriesPer100g: 100, proteinPer100g: 8, carbsPer100g: 15, fatPer100g: 2, typicalServingG: 200, cities: ["general"], tags: ["healthy", "everyday"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Daal Chana", nameUr: "دال چنا", nameRomanUr: "Daal Chana", category: "lentil", caloriesPer100g: 110, proteinPer100g: 8.5, carbsPer100g: 18, fatPer100g: 1.5, typicalServingG: 200, cities: ["general"], tags: ["healthy", "everyday"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Nihari", nameUr: "نہاری", nameRomanUr: "Nihari", category: "curry", caloriesPer100g: 155, proteinPer100g: 14, carbsPer100g: 6, fatPer100g: 9, typicalServingG: 300, cities: ["karachi", "lahore", "general"], tags: ["breakfast", "festive"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },
  { nameEn: "Haleem", nameUr: "حلیم", nameRomanUr: "Haleem", category: "stew", caloriesPer100g: 135, proteinPer100g: 10, carbsPer100g: 14, fatPer100g: 5, typicalServingG: 300, cities: ["karachi", "lahore", "general"], tags: ["popular", "street_food"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },
  { nameEn: "Paya (Trotters)", nameUr: "پائے", nameRomanUr: "Paye", category: "curry", caloriesPer100g: 130, proteinPer100g: 14, carbsPer100g: 2, fatPer100g: 8, typicalServingG: 250, cities: ["lahore", "general"], tags: ["breakfast"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Chicken Tikka", nameUr: "مرغی ٹکہ", nameRomanUr: "Chicken Tikka", category: "grilled", caloriesPer100g: 165, proteinPer100g: 25, carbsPer100g: 2, fatPer100g: 7, typicalServingG: 200, cities: ["general"], tags: ["high_protein", "grilled"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Seekh Kabab", nameUr: "سیخ کباب", nameRomanUr: "Seekh Kabab", category: "grilled", caloriesPer100g: 200, proteinPer100g: 22, carbsPer100g: 5, fatPer100g: 11, typicalServingG: 100, cities: ["general"], tags: ["popular", "street_food"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Aloo Gosht", nameUr: "آلو گوشت", nameRomanUr: "Aloo Gosht", category: "curry", caloriesPer100g: 150, proteinPer100g: 12, carbsPer100g: 10, fatPer100g: 8, typicalServingG: 250, cities: ["general"], tags: ["everyday", "main_course"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },
  { nameEn: "Palak Gosht", nameUr: "پالک گوشت", nameRomanUr: "Palak Gosht", category: "curry", caloriesPer100g: 130, proteinPer100g: 12, carbsPer100g: 6, fatPer100g: 7, typicalServingG: 250, cities: ["general"], tags: ["healthy", "main_course"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },

  // Snacks & Street food
  { nameEn: "Samosa", nameUr: "سموسہ", nameRomanUr: "Samosa", category: "snack", caloriesPer100g: 262, proteinPer100g: 5, carbsPer100g: 30, fatPer100g: 14, typicalServingG: 60, cities: ["general"], tags: ["street_food", "snack"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },
  { nameEn: "Pakora", nameUr: "پکوڑہ", nameRomanUr: "Pakora", category: "snack", caloriesPer100g: 290, proteinPer100g: 6, carbsPer100g: 28, fatPer100g: 18, typicalServingG: 50, cities: ["general"], tags: ["street_food", "iftar"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },
  { nameEn: "Chana Chaat", nameUr: "چنے چاٹ", nameRomanUr: "Chana Chaat", category: "snack", caloriesPer100g: 140, proteinPer100g: 7, carbsPer100g: 22, fatPer100g: 3, typicalServingG: 200, cities: ["karachi", "lahore", "general"], tags: ["street_food", "healthy"], isDiabetesFriendly: true, isHighProtein: false, isFried: false },
  { nameEn: "Gol Gappa (Pani Puri)", nameUr: "گول گپے", nameRomanUr: "Gol Gappay", category: "snack", caloriesPer100g: 150, proteinPer100g: 3, carbsPer100g: 25, fatPer100g: 5, typicalServingG: 100, cities: ["karachi", "lahore", "general"], tags: ["street_food"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },
  { nameEn: "Dahi Bhalla", nameUr: "دہی بھلہ", nameRomanUr: "Dahi Bhalla", category: "snack", caloriesPer100g: 135, proteinPer100g: 5, carbsPer100g: 20, fatPer100g: 4, typicalServingG: 150, cities: ["karachi", "lahore", "general"], tags: ["street_food", "iftar"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },

  // Breakfast items
  { nameEn: "Anda (Egg) Fried", nameUr: "انڈہ تلا", nameRomanUr: "Anda Fry", category: "breakfast", caloriesPer100g: 185, proteinPer100g: 13, carbsPer100g: 1, fatPer100g: 14, typicalServingG: 50, cities: ["general"], tags: ["breakfast", "high_protein"], isDiabetesFriendly: true, isHighProtein: true, isFried: true },
  { nameEn: "Anda (Egg) Boiled", nameUr: "ابلا انڈہ", nameRomanUr: "Ubla Anda", category: "breakfast", caloriesPer100g: 155, proteinPer100g: 13, carbsPer100g: 1.1, fatPer100g: 11, typicalServingG: 50, cities: ["general"], tags: ["breakfast", "healthy", "high_protein"], isDiabetesFriendly: true, isHighProtein: true, isFried: false },
  { nameEn: "Chai (Milk Tea)", nameUr: "چائے", nameRomanUr: "Chai", category: "beverage", caloriesPer100g: 40, proteinPer100g: 1.5, carbsPer100g: 5, fatPer100g: 1.5, typicalServingG: 200, cities: ["general"], tags: ["beverage", "everyday"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Lassi (Sweet)", nameUr: "میٹھی لسی", nameRomanUr: "Meethi Lassi", category: "beverage", caloriesPer100g: 65, proteinPer100g: 3, carbsPer100g: 8, fatPer100g: 2.5, typicalServingG: 300, cities: ["lahore", "general"], tags: ["beverage", "popular"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Lassi (Salted)", nameUr: "نمکین لسی", nameRomanUr: "Namkeen Lassi", category: "beverage", caloriesPer100g: 55, proteinPer100g: 3, carbsPer100g: 5, fatPer100g: 2.5, typicalServingG: 300, cities: ["lahore", "general"], tags: ["beverage", "healthy"], isDiabetesFriendly: true, isHighProtein: false, isFried: false },

  // Sweets
  { nameEn: "Gulab Jamun", nameUr: "گلاب جامن", nameRomanUr: "Gulab Jamun", category: "sweet", caloriesPer100g: 387, proteinPer100g: 7, carbsPer100g: 60, fatPer100g: 13, typicalServingG: 50, cities: ["general"], tags: ["dessert", "festive"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },
  { nameEn: "Kheer", nameUr: "کھیر", nameRomanUr: "Kheer", category: "sweet", caloriesPer100g: 150, proteinPer100g: 4, carbsPer100g: 23, fatPer100g: 5, typicalServingG: 200, cities: ["general"], tags: ["dessert", "festive"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Jalebi", nameUr: "جلیبی", nameRomanUr: "Jalebi", category: "sweet", caloriesPer100g: 400, proteinPer100g: 2, carbsPer100g: 65, fatPer100g: 15, typicalServingG: 60, cities: ["general"], tags: ["street_food", "breakfast"], isDiabetesFriendly: false, isHighProtein: false, isFried: true },

  // Karachi specialties
  { nameEn: "Burns Road Biryani", nameUr: "برنس روڈ بریانی", nameRomanUr: "Burns Road Biryani", category: "rice", caloriesPer100g: 200, proteinPer100g: 12, carbsPer100g: 24, fatPer100g: 6.5, typicalServingG: 400, cities: ["karachi"], tags: ["karachi_special", "popular"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },
  { nameEn: "Bun Kabab", nameUr: "بن کباب", nameRomanUr: "Bun Kabab", category: "snack", caloriesPer100g: 230, proteinPer100g: 12, carbsPer100g: 28, fatPer100g: 8, typicalServingG: 150, cities: ["karachi", "general"], tags: ["street_food", "fast_food"], isDiabetesFriendly: false, isHighProtein: true, isFried: false },

  // Vegetables
  { nameEn: "Bhindi (Okra)", nameUr: "بھنڈی", nameRomanUr: "Bhindi", category: "vegetable", caloriesPer100g: 55, proteinPer100g: 1.9, carbsPer100g: 10, fatPer100g: 0.2, typicalServingG: 150, cities: ["general"], tags: ["vegetable", "healthy"], isDiabetesFriendly: true, isHighProtein: false, isFried: false },
  { nameEn: "Aloo Matar", nameUr: "آلو مٹر", nameRomanUr: "Aloo Matar", category: "vegetable", caloriesPer100g: 90, proteinPer100g: 3, carbsPer100g: 16, fatPer100g: 2, typicalServingG: 200, cities: ["general"], tags: ["vegetable", "everyday"], isDiabetesFriendly: false, isHighProtein: false, isFried: false },
  { nameEn: "Mixed Salad", nameUr: "سبزی سلاد", nameRomanUr: "Salad", category: "vegetable", caloriesPer100g: 20, proteinPer100g: 1, carbsPer100g: 4, fatPer100g: 0.2, typicalServingG: 100, cities: ["general"], tags: ["healthy", "low_calorie"], isDiabetesFriendly: true, isHighProtein: false, isFried: false },
  { nameEn: "Raita", nameUr: "رائتہ", nameRomanUr: "Raita", category: "side", caloriesPer100g: 50, proteinPer100g: 2.5, carbsPer100g: 5, fatPer100g: 2, typicalServingG: 100, cities: ["general"], tags: ["side_dish", "healthy"], isDiabetesFriendly: true, isHighProtein: false, isFried: false },
];

const cities = [
  {
    name: "Karachi",
    nameUr: "کراچی",
    region: "Sindh",
    localFoods: ["Burns Road Biryani", "Bun Kabab", "Haleem", "Nihari"],
    healthTips: [
      "Karachi's coastal climate means fresh fish is available — try grilled machli for lean protein",
      "Avoid heavy oily foods in humid weather — they can make you sluggish",
      "Biryani portions at Burns Road are large — share with someone",
      "Street chaat can be high in calories — limit to once a week",
    ],
    popularDishes: ["Chicken Biryani", "Haleem", "Bun Kabab", "Nihari", "Chicken Karahi"],
  },
  {
    name: "Lahore",
    nameUr: "لاہور",
    region: "Punjab",
    localFoods: ["Aloo Paratha", "Lassi", "Seekh Kabab", "Paye", "Sarson da Saag"],
    healthTips: [
      "Lahori breakfasts are heavy — if you eat paratha + nihari, skip heavy lunch",
      "Lassi is high in calories — choose salted lassi over sweet for fewer calories",
      "Buffalo milk used in Lahori food is higher in fat than cow milk",
      "The famous Lahori butter chicken is rich — eat smaller portions",
    ],
    popularDishes: ["Aloo Paratha", "Mutton Karahi", "Lassi", "Seekh Kabab", "Paye"],
  },
  {
    name: "Islamabad",
    nameUr: "اسلام آباد",
    region: "Capital Territory",
    localFoods: ["Peshawari Karahi", "Pulao", "Chapli Kabab"],
    healthTips: [
      "Islamabad has many healthy café options — take advantage of fresh salads",
      "The cool climate makes it easier to stay active — walk in Margalla Hills",
      "F-7 and F-10 markets have fresh fruits and vegetables — cook at home more",
      "Restaurant portions in Islamabad are large — take half home",
    ],
    popularDishes: ["Mutton Karahi", "Pulao", "Chicken Tikka", "Nihari", "Daal Chana"],
  },
  {
    name: "General",
    nameUr: "عمومی",
    region: "Pakistan",
    localFoods: ["Roti", "Daal", "Sabzi"],
    healthTips: [
      "Eat roti instead of naan — it has fewer calories",
      "Daal is an excellent source of protein and fiber",
      "Drink water before meals to eat less",
      "Avoid late-night heavy meals",
    ],
    popularDishes: ["Chicken Karahi", "Daal Mash", "Roti", "Chicken Biryani", "Raita"],
  },
];

export async function seed() {
  console.log("Seeding Pakistani food database...");

  // Check if already seeded
  const existing = await db.select({ count: sql<number>`count(*)` }).from(foodsTable);
  if (Number(existing[0]?.count ?? 0) > 0) {
    console.log("Database already seeded, skipping...");
    return;
  }

  // Seed foods
  for (const food of foods) {
    await db.insert(foodsTable).values(food).onConflictDoNothing();
  }
  console.log(`Seeded ${foods.length} Pakistani foods`);

  // Seed cities
  for (const city of cities) {
    await db.insert(citiesTable).values(city).onConflictDoNothing();
  }
  console.log(`Seeded ${cities.length} city profiles`);

  console.log("Seeding complete!");
}
