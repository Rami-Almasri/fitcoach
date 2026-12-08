<?php

namespace Database\Seeders\Modules;

use App\Models\FoodCategory;
use App\Models\FoodItem;
use App\Models\Gym;
use App\Models\MealPlan;
use App\Models\MealPlanAssignment;
use App\Models\NutritionLog;
use App\Models\NutritionTarget;
use App\Models\Player;
use App\Models\ServingUnit;
use App\Models\User;
use App\Models\WaterLog;
use App\Services\Nutrition\MealPlanService;
use App\Services\Nutrition\NutritionCalculator;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Seeder;

/**
 * M09 Nutrition.
 *  - Always (platform catalogue, gym_id NULL): food categories, serving units, 90+ common foods (en + ar) with
 *    nutrient values per serving (USDA-style reference values, rounded).
 *  - Demo (non-production): targets for Alex's players, "Lean Bulk 2800 kcal" + "Fat Loss 1800 kcal" plans assigned
 *    to Jordan / Maya, and 14 days of food + water logs for Jordan. Idempotent.
 */
class M09NutritionSeeder extends Seeder
{
    private const CATEGORIES = [
        ['protein', 'Meat, Poultry & Fish', 'اللحوم والدواجن والأسماك', 'restaurant', '#e57373'],
        ['dairy', 'Dairy & Eggs', 'الألبان والبيض', 'egg', '#fff176'],
        ['grains', 'Grains, Bread & Pasta', 'الحبوب والخبز والمعكرونة', 'bakery_dining', '#ffb74d'],
        ['legumes', 'Legumes', 'البقوليات', 'grass', '#a1887f'],
        ['fruits', 'Fruits', 'الفواكه', 'nutrition', '#81c784'],
        ['vegetables', 'Vegetables', 'الخضروات', 'eco', '#4caf50'],
        ['nuts', 'Nuts & Seeds', 'المكسرات والبذور', 'spa', '#8d6e63'],
        ['fats', 'Oils & Fats', 'الزيوت والدهون', 'opacity', '#ffd54f'],
        ['supplements', 'Supplements', 'المكملات الغذائية', 'science', '#64b5f6'],
        ['beverages', 'Beverages', 'المشروبات', 'local_cafe', '#4fc3f7'],
        ['middle-eastern', 'Middle Eastern Dishes', 'أطباق شرق أوسطية', 'ramen_dining', '#ba68c8'],
        ['snacks', 'Snacks & Sweets', 'الوجبات الخفيفة والحلويات', 'cookie', '#f06292'],
    ];

    /** code, en, ar, grams equivalent (NULL = count-based / not weight-convertible) */
    private const UNITS = [
        ['g', 'gram', 'غرام', 1],
        ['ml', 'millilitre', 'مليلتر', 1],
        ['piece', 'piece', 'حبة', null],
        ['cup', 'cup', 'كوب', 240],
        ['tbsp', 'tablespoon', 'ملعقة كبيرة', 15],
        ['tsp', 'teaspoon', 'ملعقة صغيرة', 5],
        ['slice', 'slice', 'شريحة', null],
        ['scoop', 'scoop', 'مغرفة', null],
        ['serving', 'serving', 'حصة', null],
    ];

    /** en, ar, category, serving size, unit, kcal, protein, carbs, fat, fiber, sugar, sodium mg */
    private const FOODS = [
        // Protein
        ['Chicken breast (cooked, skinless)', 'صدر دجاج مطبوخ بدون جلد', 'protein', 100, 'g', 165, 31, 0, 3.6, 0, 0, 74],
        ['Chicken thigh (cooked, skinless)', 'فخذ دجاج مطبوخ بدون جلد', 'protein', 100, 'g', 209, 26, 0, 10.9, 0, 0, 88],
        ['Turkey breast (roasted)', 'صدر ديك رومي مشوي', 'protein', 100, 'g', 135, 30, 0, 1, 0, 0, 52],
        ['Lean beef (95% lean, cooked)', 'لحم بقري قليل الدهن مطبوخ', 'protein', 100, 'g', 171, 26, 0, 6.5, 0, 0, 66],
        ['Beef steak, sirloin (grilled)', 'ستيك لحم بقري مشوي', 'protein', 100, 'g', 206, 29, 0, 9, 0, 0, 60],
        ['Lamb (lean, roasted)', 'لحم ضأن قليل الدهن مشوي', 'protein', 100, 'g', 206, 28, 0, 9.5, 0, 0, 72],
        ['Salmon (baked)', 'سلمون مخبوز', 'protein', 100, 'g', 206, 22, 0, 12.4, 0, 0, 61],
        ['Tuna, canned in water (drained)', 'تونة معلبة بالماء', 'protein', 100, 'g', 116, 26, 0, 0.8, 0, 0, 247],
        ['Tilapia (baked)', 'سمك بلطي مخبوز', 'protein', 100, 'g', 128, 26, 0, 2.7, 0, 0, 56],
        ['Shrimp (cooked)', 'روبيان مطبوخ', 'protein', 100, 'g', 99, 24, 0.2, 0.3, 0, 0, 111],
        ['Hammour / grouper (baked)', 'سمك هامور مخبوز', 'protein', 100, 'g', 118, 25, 0, 1.3, 0, 0, 53],
        ['Sardines, canned in oil (drained)', 'سردين معلب بالزيت', 'protein', 100, 'g', 208, 25, 0, 11.5, 0, 0, 307],
        // Dairy & eggs
        ['Egg, whole (large)', 'بيضة كاملة (كبيرة)', 'dairy', 1, 'piece', 72, 6.3, 0.4, 4.8, 0, 0.2, 71],
        ['Egg white (large)', 'بياض بيضة (كبيرة)', 'dairy', 1, 'piece', 17, 3.6, 0.2, 0.1, 0, 0.2, 55],
        ['Greek yogurt, plain non-fat', 'زبادي يوناني سادة خالي الدسم', 'dairy', 170, 'g', 100, 17, 6, 0.7, 0, 6, 61],
        ['Greek yogurt, plain 2%', 'زبادي يوناني سادة 2%', 'dairy', 170, 'g', 146, 20, 7.8, 3.8, 0, 7, 68],
        ['Labneh', 'لبنة', 'dairy', 30, 'g', 54, 2, 1.3, 4.6, 0, 1.2, 105],
        ['Milk, skim', 'حليب خالي الدسم', 'dairy', 240, 'ml', 83, 8.3, 12, 0.2, 0, 12, 103],
        ['Milk, full fat', 'حليب كامل الدسم', 'dairy', 240, 'ml', 149, 7.7, 11.7, 7.9, 0, 12, 105],
        ['Laban (buttermilk drink)', 'لبن رائب', 'dairy', 240, 'ml', 98, 8, 12, 2.2, 0, 12, 257],
        ['Cottage cheese, low fat', 'جبن قريش قليل الدسم', 'dairy', 100, 'g', 72, 12.4, 2.7, 1, 0, 2.7, 406],
        ['Feta cheese', 'جبنة فيتا', 'dairy', 30, 'g', 79, 4.3, 1.2, 6.4, 0, 1.2, 323],
        ['Halloumi (grilled)', 'جبنة حلوم مشوية', 'dairy', 30, 'g', 96, 6.6, 0.6, 7.5, 0, 0.6, 330],
        ['Mozzarella, part-skim', 'جبنة موزاريلا قليلة الدسم', 'dairy', 30, 'g', 76, 7.3, 0.8, 4.8, 0, 0.3, 186],
        ['Cheddar cheese', 'جبنة شيدر', 'dairy', 30, 'g', 121, 7.5, 0.4, 10, 0, 0.1, 196],
        // Grains
        ['White rice (cooked)', 'أرز أبيض مطبوخ', 'grains', 100, 'g', 130, 2.7, 28, 0.3, 0.4, 0.1, 1],
        ['Basmati rice (cooked)', 'أرز بسمتي مطبوخ', 'grains', 100, 'g', 121, 3.5, 25, 0.4, 0.4, 0, 1],
        ['Brown rice (cooked)', 'أرز بني مطبوخ', 'grains', 100, 'g', 123, 2.7, 25.6, 1, 1.6, 0.2, 4],
        ['Rolled oats (dry)', 'شوفان (جاف)', 'grains', 40, 'g', 152, 5.3, 27, 2.6, 4, 0.4, 2],
        ['Quinoa (cooked)', 'كينوا مطبوخة', 'grains', 100, 'g', 120, 4.4, 21.3, 1.9, 2.8, 0.9, 7],
        ['Bulgur (cooked)', 'برغل مطبوخ', 'grains', 100, 'g', 83, 3.1, 18.6, 0.2, 4.5, 0.1, 5],
        ['Freekeh (cooked)', 'فريكة مطبوخة', 'grains', 100, 'g', 130, 5, 24, 1, 4.5, 0.3, 5],
        ['Whole wheat pasta (cooked)', 'معكرونة قمح كامل مطبوخة', 'grains', 100, 'g', 149, 5.8, 30, 1.7, 3.9, 0.8, 4],
        ['Pasta (cooked)', 'معكرونة مطبوخة', 'grains', 100, 'g', 158, 5.8, 31, 0.9, 1.8, 0.6, 1],
        ['Whole wheat bread', 'خبز قمح كامل', 'grains', 1, 'slice', 81, 4, 13.8, 1.1, 1.9, 1.4, 146],
        ['White bread', 'خبز أبيض', 'grains', 1, 'slice', 75, 2.6, 14, 1, 0.7, 1.5, 142],
        ['Arabic bread / pita (white)', 'خبز عربي أبيض', 'grains', 1, 'piece', 165, 5.5, 33.4, 0.7, 1.3, 0.8, 322],
        ['Arabic bread / pita (whole wheat)', 'خبز عربي أسمر', 'grains', 1, 'piece', 170, 6.3, 35.2, 1.7, 4.7, 0.5, 340],
        ['Sweet potato (baked)', 'بطاطا حلوة مخبوزة', 'grains', 100, 'g', 90, 2, 20.7, 0.2, 3.3, 6.5, 36],
        ['Potato (boiled)', 'بطاطس مسلوقة', 'grains', 100, 'g', 87, 1.9, 20.1, 0.1, 1.8, 0.9, 4],
        ['Rice cakes (plain)', 'كعك الأرز سادة', 'grains', 1, 'piece', 35, 0.7, 7.3, 0.3, 0.4, 0.1, 29],
        // Legumes
        ['Lentils (cooked)', 'عدس مطبوخ', 'legumes', 100, 'g', 116, 9, 20.1, 0.4, 7.9, 1.8, 2],
        ['Chickpeas (cooked)', 'حمص حب مطبوخ', 'legumes', 100, 'g', 164, 8.9, 27.4, 2.6, 7.6, 4.8, 7],
        ['Fava beans / foul medames', 'فول مدمس', 'legumes', 100, 'g', 110, 7.6, 19.7, 0.4, 5.4, 1.8, 5],
        ['Black beans (cooked)', 'فاصوليا سوداء مطبوخة', 'legumes', 100, 'g', 132, 8.9, 23.7, 0.5, 8.7, 0.3, 1],
        ['Kidney beans (cooked)', 'فاصوليا حمراء مطبوخة', 'legumes', 100, 'g', 127, 8.7, 22.8, 0.5, 6.4, 0.3, 2],
        ['Edamame', 'فول الصويا الأخضر', 'legumes', 100, 'g', 121, 11.9, 8.9, 5.2, 5.2, 2.2, 6],
        // Fruits
        ['Banana', 'موز', 'fruits', 1, 'piece', 105, 1.3, 27, 0.4, 3.1, 14.4, 1],
        ['Apple', 'تفاح', 'fruits', 1, 'piece', 95, 0.5, 25, 0.3, 4.4, 18.9, 2],
        ['Orange', 'برتقال', 'fruits', 1, 'piece', 62, 1.2, 15.4, 0.2, 3.1, 12.2, 0],
        ['Dates (Medjool)', 'تمر مجدول', 'fruits', 1, 'piece', 66, 0.4, 18, 0, 1.6, 16, 0],
        ['Dates (Khalas / Sukkari)', 'تمر خلاص / سكري', 'fruits', 1, 'piece', 23, 0.2, 6.2, 0, 0.6, 5.3, 0],
        ['Strawberries', 'فراولة', 'fruits', 100, 'g', 32, 0.7, 7.7, 0.3, 2, 4.9, 1],
        ['Blueberries', 'توت أزرق', 'fruits', 100, 'g', 57, 0.7, 14.5, 0.3, 2.4, 10, 1],
        ['Grapes', 'عنب', 'fruits', 100, 'g', 69, 0.7, 18.1, 0.2, 0.9, 15.5, 2],
        ['Watermelon', 'بطيخ', 'fruits', 100, 'g', 30, 0.6, 7.6, 0.2, 0.4, 6.2, 1],
        ['Mango', 'مانجو', 'fruits', 100, 'g', 60, 0.8, 15, 0.4, 1.6, 13.7, 1],
        ['Pomegranate seeds', 'حبوب الرمان', 'fruits', 100, 'g', 83, 1.7, 18.7, 1.2, 4, 13.7, 3],
        ['Avocado', 'أفوكادو', 'fruits', 100, 'g', 160, 2, 8.5, 14.7, 6.7, 0.7, 7],
        ['Figs (fresh)', 'تين طازج', 'fruits', 1, 'piece', 37, 0.4, 9.6, 0.2, 1.5, 8.1, 1],
        // Vegetables
        ['Broccoli', 'بروكلي', 'vegetables', 100, 'g', 34, 2.8, 6.6, 0.4, 2.6, 1.7, 33],
        ['Spinach (raw)', 'سبانخ نيئة', 'vegetables', 100, 'g', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 79],
        ['Cucumber', 'خيار', 'vegetables', 100, 'g', 15, 0.7, 3.6, 0.1, 0.5, 1.7, 2],
        ['Tomato', 'طماطم', 'vegetables', 100, 'g', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 5],
        ['Carrot', 'جزر', 'vegetables', 100, 'g', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 69],
        ['Bell pepper (red)', 'فلفل رومي أحمر', 'vegetables', 100, 'g', 31, 1, 6, 0.3, 2.1, 4.2, 4],
        ['Lettuce (romaine)', 'خس روماني', 'vegetables', 100, 'g', 17, 1.2, 3.3, 0.3, 2.1, 1.2, 8],
        ['Zucchini', 'كوسا', 'vegetables', 100, 'g', 17, 1.2, 3.1, 0.3, 1, 2.5, 8],
        ['Eggplant (grilled)', 'باذنجان مشوي', 'vegetables', 100, 'g', 35, 0.8, 8.7, 0.2, 2.5, 3.2, 1],
        ['Okra (cooked)', 'بامية مطبوخة', 'vegetables', 100, 'g', 22, 1.9, 4.5, 0.2, 2.5, 2.4, 6],
        ['Mixed salad greens', 'خضار سلطة مشكلة', 'vegetables', 100, 'g', 20, 1.5, 3.5, 0.2, 2, 1, 30],
        ['Green beans (cooked)', 'فاصوليا خضراء مطبوخة', 'vegetables', 100, 'g', 35, 1.9, 7.9, 0.3, 3.2, 3.6, 1],
        // Nuts & seeds
        ['Almonds', 'لوز', 'nuts', 28, 'g', 164, 6, 6.1, 14.2, 3.5, 1.2, 0],
        ['Walnuts', 'جوز', 'nuts', 28, 'g', 185, 4.3, 3.9, 18.5, 1.9, 0.7, 1],
        ['Cashews', 'كاجو', 'nuts', 28, 'g', 157, 5.2, 8.6, 12.4, 0.9, 1.7, 3],
        ['Pistachios', 'فستق حلبي', 'nuts', 28, 'g', 159, 5.7, 7.7, 12.8, 3, 2.2, 0],
        ['Peanut butter', 'زبدة الفول السوداني', 'nuts', 1, 'tbsp', 94, 3.6, 3.1, 8, 1, 1.7, 73],
        ['Tahini', 'طحينة', 'nuts', 1, 'tbsp', 89, 2.6, 3.2, 8, 1.4, 0.1, 17],
        ['Chia seeds', 'بذور الشيا', 'nuts', 1, 'tbsp', 58, 2, 5, 3.7, 4.1, 0, 2],
        ['Flaxseeds (ground)', 'بذور الكتان المطحونة', 'nuts', 1, 'tbsp', 37, 1.3, 2, 3, 1.9, 0.1, 2],
        // Fats
        ['Olive oil', 'زيت الزيتون', 'fats', 1, 'tbsp', 119, 0, 0, 13.5, 0, 0, 0],
        ['Butter', 'زبدة', 'fats', 1, 'tbsp', 102, 0.1, 0, 11.5, 0, 0, 91],
        ['Ghee', 'سمن', 'fats', 1, 'tbsp', 112, 0, 0, 12.7, 0, 0, 0],
        ['Olives (green)', 'زيتون أخضر', 'fats', 30, 'g', 44, 0.3, 1.1, 4.6, 1, 0, 468],
        // Supplements
        ['Whey protein powder', 'بروتين مصل اللبن (واي)', 'supplements', 1, 'scoop', 120, 24, 3, 1.5, 0, 2, 50],
        ['Casein protein powder', 'بروتين الكازين', 'supplements', 1, 'scoop', 120, 24, 3, 1, 0, 1, 260],
        ['Mass gainer', 'مكمل زيادة الوزن', 'supplements', 1, 'scoop', 380, 20, 70, 3, 2, 10, 210],
        ['Protein bar', 'لوح بروتين', 'supplements', 1, 'piece', 200, 20, 22, 7, 5, 2, 200],
        // Beverages
        ['Black coffee', 'قهوة سوداء', 'beverages', 240, 'ml', 2, 0.3, 0, 0, 0, 0, 5],
        ['Arabic coffee (gahwa)', 'قهوة عربية', 'beverages', 100, 'ml', 3, 0.1, 0.5, 0, 0, 0, 2],
        ['Tea with milk and sugar', 'شاي بالحليب والسكر', 'beverages', 240, 'ml', 70, 1.7, 12.5, 1.6, 0, 12, 20],
        ['Orange juice (fresh)', 'عصير برتقال طازج', 'beverages', 240, 'ml', 112, 1.7, 25.8, 0.5, 0.5, 20.8, 2],
        ['Coconut water', 'ماء جوز الهند', 'beverages', 240, 'ml', 46, 1.7, 8.9, 0.5, 2.6, 6.3, 252],
        // Middle Eastern dishes
        ['Hummus', 'حمص بالطحينة', 'middle-eastern', 2, 'tbsp', 70, 2, 4, 5, 2, 0, 120],
        ['Falafel', 'فلافل', 'middle-eastern', 1, 'piece', 57, 2.3, 5.4, 3, 1.4, 0, 50],
        ['Tabbouleh', 'تبولة', 'middle-eastern', 100, 'g', 120, 2, 13, 7, 3, 1.5, 300],
        ['Fattoush', 'فتوش', 'middle-eastern', 100, 'g', 110, 2, 12, 6, 2.5, 3, 290],
        ['Mutabal / baba ganoush', 'متبل / بابا غنوج', 'middle-eastern', 2, 'tbsp', 50, 1, 3, 4, 1, 1, 90],
        ['Chicken shawarma (meat only)', 'شاورما دجاج (لحم فقط)', 'middle-eastern', 100, 'g', 210, 24, 3, 11, 0, 1, 520],
        ['Chicken kabsa', 'كبسة دجاج', 'middle-eastern', 1, 'cup', 350, 22, 40, 11, 2, 3, 600],
        ['Shish tawook', 'شيش طاووق', 'middle-eastern', 100, 'g', 180, 26, 2, 7.5, 0, 1, 450],
        ['Lentil soup (shorbat adas)', 'شوربة عدس', 'middle-eastern', 1, 'cup', 180, 11, 28, 3, 8, 3, 650],
        ['Mandi rice with lamb', 'مندي لحم مع الأرز', 'middle-eastern', 1, 'cup', 420, 22, 42, 18, 1, 1, 650],
        // Snacks & sweets
        ['Dark chocolate (70–85%)', 'شوكولاتة داكنة 70-85%', 'snacks', 28, 'g', 170, 2.2, 13, 12, 3.1, 6.8, 6],
        ['Honey', 'عسل', 'snacks', 1, 'tbsp', 64, 0.1, 17.3, 0, 0, 17.2, 1],
        ['Popcorn (air-popped)', 'فشار بدون زيت', 'snacks', 1, 'cup', 31, 1, 6.2, 0.4, 1.2, 0.1, 1],
        ['Granola', 'جرانولا', 'snacks', 0.5, 'cup', 300, 7, 32, 15, 4, 12, 15],
        ['Kunafa', 'كنافة', 'snacks', 100, 'g', 390, 7, 45, 20, 1, 25, 250],
    ];

    public function run(TenantContext $tenant, MealPlanService $plans, NutritionCalculator $calculator): void
    {
        $tenant->bypass();
        $categories = $this->categories();
        $units = $this->units();
        $foods = $this->foods($categories, $units);
        $tenant->bypass(false);

        if (app()->isProduction()) {
            return;
        }
        $gym = Gym::where('slug', 'iron-house')->first();
        if ($gym) {
            $tenant->runAs($gym->id, fn () => $this->demo($plans, $calculator, $foods, $units));
        }
    }

    private function categories(): array
    {
        $out = [];
        foreach (self::CATEGORIES as $i => [$slug, $en, $ar, $icon, $color]) {
            $c = FoodCategory::withoutGymScope()->firstOrNew(['gym_id' => null, 'slug' => $slug]);
            $c->gym_id = null;
            $c->fill(['name' => ['en' => $en, 'ar' => $ar], 'icon' => $icon, 'color' => $color, 'sort_order' => $i, 'is_active' => true])->save();
            $out[$slug] = $c;
        }

        return $out;
    }

    private function units(): array
    {
        $out = [];
        foreach (self::UNITS as $i => [$code, $en, $ar, $grams]) {
            $u = ServingUnit::withoutGymScope()->firstOrNew(['gym_id' => null, 'code' => $code]);
            $u->gym_id = null;
            $u->fill(['name' => ['en' => $en, 'ar' => $ar], 'grams_equivalent' => $grams, 'sort_order' => $i, 'is_active' => true])->save();
            $out[$code] = $u;
        }

        return $out;
    }

    private function foods(array $categories, array $units): array
    {
        $existing = FoodItem::withoutGymScope()->withTrashed()->whereNull('gym_id')->get()
            ->keyBy(fn ($f) => $f->getTranslation('name', 'en', false));
        $out = [];
        foreach (self::FOODS as [$en, $ar, $cat, $size, $unit, $kcal, $p, $c, $f, $fiber, $sugar, $sodium]) {
            $food = $existing->get($en) ?? new FoodItem;
            $food->gym_id = null;
            $food->fill([
                'name' => ['en' => $en, 'ar' => $ar],
                'category_id' => $categories[$cat]->id,
                'serving_size' => $size,
                'serving_unit_id' => $units[$unit]->id,
                'calories' => $kcal, 'protein_g' => $p, 'carbs_g' => $c, 'fat_g' => $f,
                'fiber_g' => $fiber, 'sugar_g' => $sugar, 'sodium_mg' => $sodium,
                'is_active' => true,
            ]);
            $food->save();
            $out[$en] = $food;
        }

        return $out;
    }

    private function demo(MealPlanService $plans, NutritionCalculator $calculator, array $foods, array $units): void
    {
        $alex = User::where('email', 'coach@ironhouse.test')->with('coach')->first();
        if (! $alex?->coach) {
            return;
        }
        $players = Player::where('coach_id', $alex->coach->id)->with('user:id,email')->get()->keyBy(fn ($p) => $p->user?->email);
        $jordan = $players->get('player@ironhouse.test');
        $maya = $players->get('maya@ironhouse.test');
        $start = now()->subDays(14)->toDateString();

        $targets = [
            'player@ironhouse.test' => [2800, 180, 330, 80, 3500],
            'maya@ironhouse.test' => [1800, 130, 170, 60, 2500],
            'ethan@ironhouse.test' => [2400, 160, 270, 75, 3000],
            'noor@ironhouse.test' => [1900, 120, 210, 60, 2500],
        ];
        foreach ($targets as $email => [$kcal, $p, $c, $f, $water]) {
            if ($player = $players->get($email)) {
                NutritionTarget::updateOrCreate(['player_id' => $player->id, 'effective_from' => $start], [
                    'calories' => $kcal, 'protein_g' => $p, 'carbs_g' => $c, 'fat_g' => $f, 'water_ml' => $water, 'set_by' => $alex->id,
                ]);
            }
        }

        $g = $units['g']->id;
        $item = fn (string $food, float $qty, ?string $unit = null) => [
            'food_item_id' => $foods[$food]->id, 'quantity' => $qty, 'serving_unit_id' => $unit ? $units[$unit]->id : null,
        ];

        $bulk = MealPlan::firstOrNew(['name' => 'Lean Bulk 2800 kcal']);
        $bulk = $plans->save($bulk->exists ? $bulk : null, [
            'name' => 'Lean Bulk 2800 kcal', 'goal' => 'muscle_gain', 'is_template' => true, 'status' => 'active',
            'description' => 'High-protein lean bulk with Middle Eastern staples. ~2,800 kcal, ~180 g protein.',
            'meals' => [
                ['name' => 'Breakfast', 'time_of_day' => '07:00', 'items' => [
                    $item('Rolled oats (dry)', 80, 'g'), $item('Whey protein powder', 1), $item('Banana', 1), $item('Peanut butter', 1),
                ]],
                ['name' => 'Lunch', 'time_of_day' => '13:00', 'items' => [
                    $item('Chicken breast (cooked, skinless)', 200, 'g'), $item('Basmati rice (cooked)', 250, 'g'),
                    $item('Mixed salad greens', 100, 'g'), $item('Olive oil', 1),
                ]],
                ['name' => 'Pre-workout', 'time_of_day' => '16:30', 'items' => [
                    $item('Dates (Medjool)', 3), $item('Labneh', 60, 'g'), $item('Arabic bread / pita (whole wheat)', 1),
                ]],
                ['name' => 'Dinner', 'time_of_day' => '20:00', 'items' => [
                    $item('Salmon (baked)', 180, 'g'), $item('Sweet potato (baked)', 250, 'g'), $item('Broccoli', 150, 'g'),
                ]],
                ['name' => 'Evening snack', 'time_of_day' => '22:00', 'items' => [
                    $item('Greek yogurt, plain 2%', 1), $item('Almonds', 28, 'g'),
                ]],
            ],
        ], $alex);

        $cut = MealPlan::firstOrNew(['name' => 'Fat Loss 1800 kcal']);
        $cut = $plans->save($cut->exists ? $cut : null, [
            'name' => 'Fat Loss 1800 kcal', 'goal' => 'fat_loss', 'is_template' => true, 'status' => 'active',
            'description' => 'Moderate deficit, high protein and fibre to stay full. ~1,800 kcal.',
            'meals' => [
                ['name' => 'Breakfast', 'time_of_day' => '07:30', 'items' => [
                    $item('Egg, whole (large)', 2), $item('Egg white (large)', 3), $item('Whole wheat bread', 1), $item('Tomato', 100, 'g'),
                ]],
                ['name' => 'Lunch', 'time_of_day' => '13:00', 'items' => [
                    $item('Shish tawook', 150, 'g'), $item('Tabbouleh', 150, 'g'), $item('Hummus', 2),
                ]],
                ['name' => 'Snack', 'time_of_day' => '16:00', 'items' => [
                    $item('Greek yogurt, plain non-fat', 1), $item('Strawberries', 150, 'g'), $item('Almonds', 28, 'g'),
                ]],
                ['name' => 'Dinner', 'time_of_day' => '19:30', 'items' => [
                    $item('Tilapia (baked)', 180, 'g'), $item('Quinoa (cooked)', 200, 'g'), $item('Zucchini', 200, 'g'), $item('Olive oil', 1),
                ]],
            ],
        ], $alex);

        foreach ([[$jordan, $bulk], [$maya, $cut]] as [$player, $plan]) {
            if ($player && ! MealPlanAssignment::where('player_id', $player->id)->where('meal_plan_id', $plan->id)->where('active', true)->exists()) {
                $plans->assign($plan, collect([$player]), $start, null, $alex);
            }
        }

        if (! $jordan || NutritionLog::where('player_id', $jordan->id)->exists()) {
            return;
        }
        // 14 days of logs for Jordan: mostly the plan with realistic variation.
        $days = [
            ['breakfast' => [['Rolled oats (dry)', 80, 'g'], ['Whey protein powder', 1, null], ['Banana', 1, null]],
                'lunch' => [['Chicken breast (cooked, skinless)', 200, 'g'], ['Basmati rice (cooked)', 300, 'g'], ['Olive oil', 1, null]],
                'snack' => [['Dates (Medjool)', 3, null], ['Labneh', 60, 'g']],
                'dinner' => [['Salmon (baked)', 180, 'g'], ['Sweet potato (baked)', 250, 'g'], ['Broccoli', 150, 'g']]],
            ['breakfast' => [['Egg, whole (large)', 4, null], ['Arabic bread / pita (whole wheat)', 1, null], ['Feta cheese', 30, 'g']],
                'lunch' => [['Chicken kabsa', 2, 'cup'], ['Laban (buttermilk drink)', 240, 'ml']],
                'snack' => [['Greek yogurt, plain 2%', 1, null], ['Almonds', 28, 'g']],
                'dinner' => [['Lean beef (95% lean, cooked)', 200, 'g'], ['Pasta (cooked)', 250, 'g'], ['Mixed salad greens', 100, 'g']]],
            ['breakfast' => [['Rolled oats (dry)', 60, 'g'], ['Milk, full fat', 240, 'ml'], ['Peanut butter', 2, null]],
                'lunch' => [['Shish tawook', 200, 'g'], ['Basmati rice (cooked)', 250, 'g'], ['Hummus', 4, null]],
                'snack' => [['Protein bar', 1, null], ['Apple', 1, null]],
                'dinner' => [['Tuna, canned in water (drained)', 150, 'g'], ['Potato (boiled)', 300, 'g'], ['Olive oil', 1, null]]],
        ];
        $variation = [1.0, 0.95, 1.08, 0.9, 1.02, 1.12, 0.97];
        for ($d = 13; $d >= 0; $d--) {
            if ($d === 9) {
                continue; // a missed logging day
            }
            $date = now()->subDays($d)->toDateString();
            $template = $days[$d % count($days)];
            $factor = $variation[$d % count($variation)];
            foreach ($template as $slot => $entries) {
                foreach ($entries as [$name, $qty, $unit]) {
                    $food = $foods[$name];
                    $u = $unit ? $units[$unit] : null;
                    $q = $unit === 'g' || $unit === 'ml' ? round($qty * $factor) : $qty;
                    NutritionLog::create(['player_id' => $jordan->id, 'log_date' => $date, 'meal_slot' => $slot,
                        'food_item_id' => $food->id, 'quantity' => $q, 'serving_unit_id' => $u?->id,
                    ] + $calculator->macros($food->loadMissing('servingUnit'), (float) $q, $u));
                }
            }
            foreach ([500, 750, 500, 600, 400 + ($d % 3) * 250] as $i => $ml) {
                WaterLog::create(['player_id' => $jordan->id, 'log_date' => $date, 'amount_ml' => $ml,
                    'logged_at' => now()->subDays($d)->startOfDay()->addHours(8 + $i * 3)]);
            }
        }
    }
}
