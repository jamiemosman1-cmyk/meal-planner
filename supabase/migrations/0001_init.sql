-- =====================================================================
-- Meal Planner — Phase 1 schema
-- Extensions, enums, tables, indexes, RLS, helper fns, provisioning
-- trigger, and global units reference data.
-- =====================================================================

-- ---------- Extensions ----------
create extension if not exists pgcrypto;   -- gen_random_uuid()
create extension if not exists pg_trgm;    -- fuzzy ingredient matching (Phase 3)

-- ---------- Enums ----------
create type meal_type as enum ('breakfast','lunch','dinner','snack');
create type effort_level as enum ('low','medium','high');
create type ingredient_category as enum
  ('produce','meat_seafood','dairy','frozen','pantry','spices','bakery','drinks','household_other');
create type unit_dimension as enum ('mass','volume','count');
create type assignment_type as enum ('individual','shared','household');
create type entry_kind as enum ('recipe','text');
create type text_category as enum
  ('leftovers','eating_out','family_dinner','takeaway','freezer_meal','other');
create type grocery_source as enum ('generated','manual');
create type member_role as enum ('owner','member');

-- ---------- Households, profiles, membership ----------
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  colour text,
  created_at timestamptz not null default now()
);

create table household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role member_role not null default 'member',
  created_at timestamptz not null default now(),
  unique (household_id, user_id)
);

-- ---------- Units (global reference, NOT household-scoped) ----------
create table units (
  code text primary key,
  label text not null,
  dimension unit_dimension not null,
  to_base_factor numeric not null
);

-- ---------- Recipes & classification ----------
create table recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  description text,
  photo_url text,                       -- nullable; reserved for V1.1
  meal_type meal_type,
  servings integer not null default 1 check (servings > 0),
  prep_time integer,                    -- minutes
  cook_time integer,                    -- minutes
  effort_level effort_level,
  main_protein text,
  instructions text,
  notes text,
  calories_per_serve numeric,
  protein_per_serve numeric,
  carbs_per_serve numeric,
  fat_per_serve numeric,
  created_by_user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz                -- soft delete protects plan history
);

create table tags (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  colour text,
  unique (household_id, name)
);

create table recipe_tags (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  unique (recipe_id, tag_id)
);

-- ---------- Ingredients (structured) ----------
create table ingredients (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  standardised_name text,
  default_category ingredient_category,
  is_pantry_staple boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table ingredient_aliases (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  alias text not null,
  unique (ingredient_id, alias)
);

create table recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id) on delete restrict,
  amount numeric,
  unit_code text references units(code),
  notes text,
  is_optional boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Weekly plan ----------
create table plan_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  week_start_date date not null,                                  -- always a Monday
  day_of_week smallint not null check (day_of_week between 1 and 7), -- 1=Mon..7=Sun
  meal_type meal_type not null,
  assignment_type assignment_type not null,
  assigned_to_user_id uuid references profiles(id) on delete set null,
  entry_kind entry_kind not null,
  recipe_id uuid references recipes(id) on delete restrict,
  text_category text_category,
  title text,
  notes text,
  planned_servings numeric not null default 1 check (planned_servings > 0),
  created_by_user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recipe_entry_has_recipe check (entry_kind <> 'recipe' or recipe_id is not null),
  constraint text_entry_has_title   check (entry_kind <> 'text'   or title is not null),
  constraint individual_has_user    check (assignment_type <> 'individual' or assigned_to_user_id is not null)
);

-- ---------- Saved templates ----------
create table saved_weekly_plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  notes text,
  created_by_user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table saved_weekly_plan_items (
  id uuid primary key default gen_random_uuid(),
  saved_weekly_plan_id uuid not null references saved_weekly_plans(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 1 and 7),
  meal_type meal_type not null,
  assignment_type assignment_type not null,
  assigned_to_user_id uuid references profiles(id) on delete set null,
  entry_kind entry_kind not null,
  recipe_id uuid references recipes(id) on delete restrict,
  text_category text_category,
  title text,
  notes text,
  planned_servings numeric not null default 1 check (planned_servings > 0)
);

-- ---------- Grocery list (hybrid: generated then persisted) ----------
create table grocery_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  week_start_date date not null,
  ingredient_id uuid references ingredients(id) on delete set null,
  name text not null,
  amount numeric,
  unit_code text references units(code),
  category ingredient_category,
  source grocery_source not null default 'generated',
  checked boolean not null default false,
  manually_added boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Personal layer ----------
create table recipe_ratings (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  notes text,
  would_make_again boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);

create table user_recipe_favourites (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (recipe_id, user_id)
);

-- ---------- Indexes ----------
create index idx_household_members_user on household_members(user_id);
create index idx_household_members_household on household_members(household_id);
create index idx_recipes_household on recipes(household_id);
create index idx_recipes_active on recipes(household_id) where deleted_at is null;
create index idx_tags_household on tags(household_id);
create index idx_ingredients_household on ingredients(household_id);
create index idx_recipe_tags_recipe on recipe_tags(recipe_id);
create index idx_recipe_ingredients_recipe on recipe_ingredients(recipe_id);
create index idx_recipe_ingredients_ingredient on recipe_ingredients(ingredient_id);
create index idx_plan_items_week on plan_items(household_id, week_start_date);
create index idx_grocery_items_week on grocery_items(household_id, week_start_date);
create index idx_recipe_ratings_recipe on recipe_ratings(recipe_id);
create index idx_recipe_ratings_user on recipe_ratings(user_id);
create index idx_ingredients_name_trgm on ingredients using gin (name gin_trgm_ops);

-- ---------- Helper functions (security definer → no RLS recursion) ----------
create or replace function public.is_household_member(hid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from household_members
    where household_id = hid and user_id = auth.uid()
  );
$$;

create or replace function public.shares_household_with(other_user uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from household_members me
    join household_members them on me.household_id = them.household_id
    where me.user_id = auth.uid() and them.user_id = other_user
  );
$$;

-- ---------- Enable RLS everywhere ----------
alter table households              enable row level security;
alter table profiles                enable row level security;
alter table household_members       enable row level security;
alter table units                   enable row level security;
alter table recipes                 enable row level security;
alter table tags                    enable row level security;
alter table recipe_tags             enable row level security;
alter table ingredients             enable row level security;
alter table ingredient_aliases      enable row level security;
alter table recipe_ingredients      enable row level security;
alter table plan_items              enable row level security;
alter table saved_weekly_plans      enable row level security;
alter table saved_weekly_plan_items enable row level security;
alter table grocery_items           enable row level security;
alter table recipe_ratings          enable row level security;
alter table user_recipe_favourites  enable row level security;

-- ---------- Policies ----------
create policy units_select on units for select using (auth.uid() is not null);

create policy households_select on households for select using (is_household_member(id));
create policy household_members_select on household_members for select using (is_household_member(household_id));

create policy profiles_select on profiles
  for select using (id = auth.uid() or shares_household_with(id));
create policy profiles_update on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Household-scoped tables: full CRUD for members
create policy recipes_all on recipes for all
  using (is_household_member(household_id)) with check (is_household_member(household_id));
create policy tags_all on tags for all
  using (is_household_member(household_id)) with check (is_household_member(household_id));
create policy ingredients_all on ingredients for all
  using (is_household_member(household_id)) with check (is_household_member(household_id));
create policy plan_items_all on plan_items for all
  using (is_household_member(household_id)) with check (is_household_member(household_id));
create policy saved_weekly_plans_all on saved_weekly_plans for all
  using (is_household_member(household_id)) with check (is_household_member(household_id));
create policy grocery_items_all on grocery_items for all
  using (is_household_member(household_id)) with check (is_household_member(household_id));

-- Child tables scoped via parent's household
create policy recipe_tags_all on recipe_tags for all
  using (is_household_member((select household_id from recipes where id = recipe_id)))
  with check (is_household_member((select household_id from recipes where id = recipe_id)));
create policy recipe_ingredients_all on recipe_ingredients for all
  using (is_household_member((select household_id from recipes where id = recipe_id)))
  with check (is_household_member((select household_id from recipes where id = recipe_id)));
create policy ingredient_aliases_all on ingredient_aliases for all
  using (is_household_member((select household_id from ingredients where id = ingredient_id)))
  with check (is_household_member((select household_id from ingredients where id = ingredient_id)));
create policy saved_weekly_plan_items_all on saved_weekly_plan_items for all
  using (is_household_member((select household_id from saved_weekly_plans where id = saved_weekly_plan_id)))
  with check (is_household_member((select household_id from saved_weekly_plans where id = saved_weekly_plan_id)));

-- Ratings: whole household can read; you can only write your own
create policy recipe_ratings_select on recipe_ratings for select
  using (is_household_member((select household_id from recipes where id = recipe_id)));
create policy recipe_ratings_modify on recipe_ratings for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid()
              and is_household_member((select household_id from recipes where id = recipe_id)));

-- Favourites: your own rows only
create policy favourites_all on user_recipe_favourites for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid()
              and is_household_member((select household_id from recipes where id = recipe_id)));

-- ---------- New-user provisioning trigger ----------
-- Creates a profile for every signup, and links the two known emails to the
-- bootstrap household with their colour. The UUID matches seed.sql.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_household constant uuid := '00000000-0000-0000-0000-000000000001';
  v_jamie constant text := 'jamiemosman1@gmail.com'; 
  v_jack  constant text := 'owens.james.jack@gmail.com'; 
  v_colour text;
begin
  v_colour := case new.email
                when v_jamie then '#14b8a6'   -- teal
                when v_jack  then '#f59e0b'   -- amber
                else '#64748b'                -- slate (fallback)
              end;

  insert into public.profiles (id, email, display_name, colour)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'display_name', initcap(split_part(new.email,'@',1))),
    v_colour
  )
  on conflict (id) do nothing;

  if new.email in (v_jamie, v_jack) then
    insert into public.household_members (household_id, user_id, role)
    values (v_household, new.id, 'member')
    on conflict (household_id, user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Units reference data ----------
insert into units (code, label, dimension, to_base_factor) values
  ('g',     'grams',        'mass',   1),
  ('kg',    'kilograms',    'mass',   1000),
  ('oz',    'ounces',       'mass',   28.3495),
  ('lb',    'pounds',       'mass',   453.592),
  ('ml',    'millilitres',  'volume', 1),
  ('l',     'litres',       'volume', 1000),
  ('tsp',   'teaspoons',    'volume', 4.92892),
  ('tbsp',  'tablespoons',  'volume', 14.7868),
  ('cup',   'cups',         'volume', 236.588),
  ('fl_oz', 'fluid ounces', 'volume', 29.5735),
  ('each',  'whole items',  'count',  1);