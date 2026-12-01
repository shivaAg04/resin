-- Parent categories: a parent groups other categories (it has a name, image
-- and description, but isn't tagged on products). A category can sit under
-- one parent. Plus an admin-controlled list of what the homepage
-- "Shop by Category" section shows, in order — parents and categories alike.
alter table categories add column if not exists is_parent boolean not null default false;
alter table categories add column if not exists parent_id uuid references categories (id) on delete set null;
alter table categories add column if not exists in_shop_grid boolean not null default false;
alter table categories add column if not exists shop_grid_position integer not null default 0;

alter table categories drop constraint if exists categories_parent_not_self;
alter table categories add constraint categories_parent_not_self check (parent_id is null or parent_id <> id);

create index if not exists categories_parent_id_idx on categories (parent_id);

-- Keep today's homepage section as it is: every active category tagged on
-- at least one active product, A to Z.
update categories c
set in_shop_grid = true, shop_grid_position = ranked.pos
from (
  select c2.id, (row_number() over (order by c2.name) - 1)::integer as pos
  from categories c2
  where c2.is_active
    and exists (
      select 1 from product_categories pc
      join products p on p.id = pc.product_id
      where pc.category_id = c2.id and p.is_active
    )
) ranked
where ranked.id = c.id;
