-- =====================================================================
-- Meal Planner — Phase 1 seed (run AFTER 0001_init.sql).
-- Profiles/membership are created automatically when Jamie & Jack sign up.
-- =====================================================================

insert into households (id, name)
values ('00000000-0000-0000-0000-000000000001', 'Jamie & Jack')
on conflict (id) do nothing;

do $$
declare
  hh constant uuid := '00000000-0000-0000-0000-000000000001';
  ing_chicken uuid; ing_beef uuid; ing_rice uuid;
  ing_capsicum uuid; ing_red_capsicum uuid; ing_olive_oil uuid;
  ing_salt uuid; ing_soy uuid; ing_onion uuid; ing_garlic uuid;
  r_bowl uuid; r_stir uuid;
begin
  -- Tags
  insert into tags (household_id, name, colour) values
    (hh,'high protein','#ef4444'),
    (hh,'cheap','#22c55e'),
    (hh,'low effort','#3b82f6'),
    (hh,'meal prep','#a855f7'),
    (hh,'freezer-friendly','#06b6d4'),
    (hh,'good work lunch','#f59e0b'),
    (hh,'easy when tired','#8b5cf6'),
    (hh,'comfort meal','#ec4899')
  on conflict (household_id, name) do nothing;

  -- Ingredients (note: capsicum + red capsicum is a deliberate near-duplicate
  -- pair for the Phase 3 "did you mean…" test; rice/olive oil/salt are pantry staples)
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Chicken breast','chicken breast','meat_seafood',false) returning id into ing_chicken;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Beef strips','beef strips','meat_seafood',false) returning id into ing_beef;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Rice','rice','pantry',true) returning id into ing_rice;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Capsicum','capsicum','produce',false) returning id into ing_capsicum;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Red capsicum','red capsicum','produce',false) returning id into ing_red_capsicum;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Olive oil','olive oil','pantry',true) returning id into ing_olive_oil;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Salt','salt','spices',true) returning id into ing_salt;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Soy sauce','soy sauce','pantry',false) returning id into ing_soy;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Onion','onion','produce',false) returning id into ing_onion;
  insert into ingredients (household_id, name, standardised_name, default_category, is_pantry_staple)
    values (hh,'Garlic','garlic','produce',false) returning id into ing_garlic;

  insert into ingredient_aliases (ingredient_id, alias)
    values (ing_capsicum,'bell pepper') on conflict do nothing;

  -- Sample recipe 1
  insert into recipes (household_id, name, description, meal_type, servings, prep_time, cook_time,
                       effort_level, main_protein, instructions, notes,
                       calories_per_serve, protein_per_serve, carbs_per_serve, fat_per_serve)
  values (hh,'Chicken & Rice Bowl','Simple high-protein bowl.','dinner',2,10,20,'low','chicken',
          E'1. Cook rice.\n2. Pan-fry chicken with oil and salt.\n3. Slice capsicum and combine.',
          'Great for meal prep.', 520,42,55,14)
  returning id into r_bowl;
  insert into recipe_ingredients (recipe_id, ingredient_id, amount, unit_code) values
    (r_bowl, ing_chicken, 400, 'g'),
    (r_bowl, ing_rice, 200, 'g'),
    (r_bowl, ing_capsicum, 1, 'each'),
    (r_bowl, ing_olive_oil, 1, 'tbsp'),
    (r_bowl, ing_salt, 1, 'tsp');

  -- Sample recipe 2 (shares rice; uses the near-duplicate "red capsicum")
  insert into recipes (household_id, name, description, meal_type, servings, prep_time, cook_time,
                       effort_level, main_protein, instructions, notes,
                       calories_per_serve, protein_per_serve, carbs_per_serve, fat_per_serve)
  values (hh,'Beef Stir Fry','Quick weeknight stir fry.','dinner',2,15,15,'medium','beef',
          E'1. Cook rice.\n2. Stir-fry beef with garlic and onion.\n3. Add red capsicum and soy.',
          'Note: shares rice with the chicken bowl.', 610,38,60,22)
  returning id into r_stir;
  insert into recipe_ingredients (recipe_id, ingredient_id, amount, unit_code) values
    (r_stir, ing_beef, 400, 'g'),
    (r_stir, ing_rice, 200, 'g'),
    (r_stir, ing_red_capsicum, 1, 'each'),
    (r_stir, ing_onion, 1, 'each'),
    (r_stir, ing_garlic, 2, 'each'),
    (r_stir, ing_olive_oil, 1, 'tbsp'),
    (r_stir, ing_soy, 2, 'tbsp');
end $$;