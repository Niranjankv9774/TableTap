create table public.categories (
  id bigint not null,
  name text not null,
  display_order integer not null default 0,
  created_at timestamp without time zone not null default now()
);
 
create table public.item_option_choices (
  id uuid not null default gen_random_uuid(),
  option_group_id uuid not null,
  choice_name text not null,
  additional_price numeric(10,2) not null default 0,
  created_at timestamp with time zone not null default now()
);
 
create table public.item_option_groups (
  id uuid not null default gen_random_uuid(),
  menu_item_id uuid not null,
  name text not null,
  selection_type text not null,
  is_required boolean not null default false,
  display_order integer not null default 0,
  created_at timestamp with time zone not null default now()
);
 
create table public.menu_items (
  id uuid not null default gen_random_uuid(),
  category_id bigint not null,
  name text not null,
  description text,
  price numeric(10,2) not null,
  image_url text,
  is_vegetarian boolean not null default true,
  is_available boolean not null default true,
  is_bestseller boolean not null default false,
  created_at timestamp without time zone not null default now(),
  updated_at timestamp without time zone not null default now()
);
 
create table public.order_items (
  id uuid not null default gen_random_uuid(),
  order_id uuid not null,
  menu_item_id uuid,
  item_name text not null,
  unit_price numeric(10,2) not null,
  quantity integer not null,
  selected_options jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamp with time zone not null default now()
);
 
create table public.orders (
  id uuid not null default gen_random_uuid(),
  table_number integer not null,
  status text not null default 'received'::text,
  total_amount numeric(10,2) not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  tracking_token uuid not null default gen_random_uuid(),
  client_order_id uuid
);
 
create table public.profiles (
  id uuid not null,
  full_name text not null,
  role text not null default 'staff'::text,
  created_at timestamp with time zone not null default now()
);
 
create table public.restaurant_tables (
  table_number integer not null,
  created_at timestamp with time zone not null default now()
);
 
create table public.service_requests (
  id uuid not null default gen_random_uuid(),
  table_number integer not null,
  request_type text not null,
  status text not null default 'pending'::text,
  created_at timestamp with time zone not null default now()
);
 
alter table categories add constraint categories_name_key UNIQUE (name);
 
alter table categories add constraint categories_pkey PRIMARY KEY (id);
 
alter table item_option_choices add constraint item_option_choices_additional_price_check CHECK ((additional_price >= (0)::numeric));
 
alter table item_option_choices add constraint item_option_choices_option_group_id_fkey FOREIGN KEY (option_group_id) REFERENCES item_option_groups(id) ON DELETE CASCADE;
 
alter table item_option_choices add constraint item_option_choices_pkey PRIMARY KEY (id);
 
alter table item_option_groups add constraint item_option_groups_menu_item_id_fkey FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE;
 
alter table item_option_groups add constraint item_option_groups_pkey PRIMARY KEY (id);
 
alter table item_option_groups add constraint item_option_groups_selection_type_check CHECK ((selection_type = ANY (ARRAY['single'::text, 'multiple'::text])));
 
alter table menu_items add constraint menu_items_category_id_fkey FOREIGN KEY (category_id) REFERENCES categories(id);
 
alter table menu_items add constraint menu_items_pkey PRIMARY KEY (id);
 
alter table menu_items add constraint menu_items_price_positive CHECK ((price > (0)::numeric));
 
alter table order_items add constraint order_items_menu_item_id_fkey FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL;
 
alter table order_items add constraint order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
 
alter table order_items add constraint order_items_pkey PRIMARY KEY (id);
 
alter table order_items add constraint order_items_quantity_check CHECK ((quantity > 0));
 
alter table order_items add constraint order_items_unit_price_check CHECK ((unit_price >= (0)::numeric));
 
alter table orders add constraint orders_pkey PRIMARY KEY (id);
 
alter table orders add constraint orders_status_check CHECK ((status = ANY (ARRAY['received'::text, 'preparing'::text, 'ready'::text, 'completed'::text])));
 
alter table orders add constraint orders_table_number_positive CHECK ((table_number >= 1));
 
alter table orders add constraint orders_total_amount_check CHECK ((total_amount >= (0)::numeric));
 
alter table orders add constraint orders_tracking_token_unique UNIQUE (tracking_token);
 
alter table profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
 
alter table profiles add constraint profiles_pkey PRIMARY KEY (id);
 
alter table profiles add constraint profiles_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'staff'::text])));
 
alter table restaurant_tables add constraint restaurant_tables_pkey PRIMARY KEY (table_number);
 
alter table restaurant_tables add constraint restaurant_tables_table_number_check CHECK ((table_number > 0));
 
alter table service_requests add constraint service_requests_pkey PRIMARY KEY (id);
 
alter table service_requests add constraint service_requests_request_type_check CHECK ((request_type = ANY (ARRAY['call_waiter'::text, 'request_bill'::text])));
 
alter table service_requests add constraint service_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text])));
 
alter table service_requests add constraint service_requests_table_number_positive CHECK ((table_number >= 1));
 
CREATE UNIQUE INDEX orders_client_order_id_key ON public.orders USING btree (client_order_id) WHERE (client_order_id IS NOT NULL);
 
CREATE UNIQUE INDEX unique_pending_service_request ON public.service_requests USING btree (table_number, request_type) WHERE (status = 'pending'::text);
 
alter table public.categories enable row level security;
 
alter table public.item_option_choices enable row level security;
 
alter table public.item_option_groups enable row level security;
 
alter table public.menu_items enable row level security;
 
alter table public.order_items enable row level security;
 
alter table public.orders enable row level security;
 
alter table public.profiles enable row level security;
 
alter table public.restaurant_tables enable row level security;
 
alter table public.service_requests enable row level security;
 
CREATE OR REPLACE FUNCTION public.create_customer_order(p_table_number integer, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_order_id UUID;
    v_tracking_token UUID;
    v_total NUMERIC(10,2) := 0;
 
    v_item JSONB;
    v_choice_ids JSONB;
 
    v_menu_item_id UUID;
    v_item_name TEXT;
    v_base_price NUMERIC(10,2);
    v_extra_price NUMERIC(10,2);
    v_quantity INTEGER;
    v_notes TEXT;
    v_selected_options JSONB;
    v_item_total NUMERIC(10,2);
 
    v_choice_count INTEGER;
    v_valid_choice_count INTEGER;
BEGIN
    -- Validate table number
    IF NOT EXISTS (SELECT 1 FROM public.restaurant_tables t WHERE t.table_number = p_table_number) THEN
        RAISE EXCEPTION 'Invalid table number';
    END IF;
 
    -- Validate cart
    IF p_items IS NULL
       OR jsonb_typeof(p_items) <> 'array'
       OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Order must contain at least one item';
    END IF;
 
    -- Create the order
    INSERT INTO public.orders (table_number)
    VALUES (p_table_number)
    RETURNING id, tracking_token
    INTO v_order_id, v_tracking_token;
 
    -- Process each cart item
    FOR v_item IN
        SELECT value
        FROM jsonb_array_elements(p_items)
    LOOP
        v_menu_item_id := (v_item->>'menu_item_id')::UUID;
        v_quantity := (v_item->>'quantity')::INTEGER;
        v_choice_ids := COALESCE(
            v_item->'choice_ids',
            '[]'::JSONB
        );
        v_notes := NULLIF(v_item->>'notes', '');
 
        IF v_quantity IS NULL OR v_quantity NOT BETWEEN 1 AND 50 THEN
            RAISE EXCEPTION 'Invalid item quantity';
        END IF;
 
        IF jsonb_typeof(v_choice_ids) <> 'array' THEN
            RAISE EXCEPTION 'Invalid option selections';
        END IF;
 
        IF v_notes IS NOT NULL AND length(v_notes) > 500 THEN
            RAISE EXCEPTION 'Order notes are too long';
        END IF;
 
        -- Retrieve the actual menu price
        SELECT name, price
        INTO v_item_name, v_base_price
        FROM public.menu_items
        WHERE id = v_menu_item_id
          AND is_available = TRUE;
 
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Menu item does not exist or is unavailable';
        END IF;
 
        -- Check for duplicate option choices
        SELECT COUNT(*), COUNT(DISTINCT choice_id)
        INTO v_choice_count, v_valid_choice_count
        FROM (
            SELECT value::UUID AS choice_id
            FROM jsonb_array_elements_text(v_choice_ids)
        ) AS submitted;
 
        IF v_choice_count <> v_valid_choice_count THEN
            RAISE EXCEPTION 'Duplicate option choices are not allowed';
        END IF;
 
        -- Ensure every selected choice belongs to this menu item
        SELECT COUNT(*)
        INTO v_valid_choice_count
        FROM public.item_option_choices c
        JOIN public.item_option_groups g
          ON g.id = c.option_group_id
        WHERE c.id IN (
            SELECT value::UUID
            FROM jsonb_array_elements_text(v_choice_ids)
        )
        AND g.menu_item_id = v_menu_item_id;
 
        IF v_valid_choice_count <> v_choice_count THEN
            RAISE EXCEPTION 'Invalid option choice for menu item';
        END IF;
 
        -- Enforce single-selection groups
        IF EXISTS (
            SELECT 1
            FROM public.item_option_groups g
            WHERE g.menu_item_id = v_menu_item_id
              AND g.selection_type = 'single'
              AND (
                  SELECT COUNT(*)
                  FROM public.item_option_choices c
                  WHERE c.option_group_id = g.id
                    AND c.id IN (
                        SELECT value::UUID
                        FROM jsonb_array_elements_text(v_choice_ids)
                    )
              ) > 1
        ) THEN
            RAISE EXCEPTION 'Only one choice is allowed in this group';
        END IF;
 
        -- Enforce required option groups
        IF EXISTS (
            SELECT 1
            FROM public.item_option_groups g
            WHERE g.menu_item_id = v_menu_item_id
              AND g.is_required = TRUE
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.item_option_choices c
                  WHERE c.option_group_id = g.id
                    AND c.id IN (
                        SELECT value::UUID
                        FROM jsonb_array_elements_text(v_choice_ids)
                    )
              )
        ) THEN
            RAISE EXCEPTION 'A required option has not been selected';
        END IF;
 
        -- Calculate option prices
        SELECT COALESCE(SUM(c.additional_price), 0)
        INTO v_extra_price
        FROM public.item_option_choices c
        JOIN public.item_option_groups g
          ON g.id = c.option_group_id
        WHERE g.menu_item_id = v_menu_item_id
          AND c.id IN (
              SELECT value::UUID
              FROM jsonb_array_elements_text(v_choice_ids)
          );
 
        -- Preserve selected option details
        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'group', g.name,
                    'choice', c.choice_name,
                    'additional_price', c.additional_price
                )
            ),
            '[]'::JSONB
        )
        INTO v_selected_options
        FROM public.item_option_choices c
        JOIN public.item_option_groups g
          ON g.id = c.option_group_id
        WHERE g.menu_item_id = v_menu_item_id
          AND c.id IN (
              SELECT value::UUID
              FROM jsonb_array_elements_text(v_choice_ids)
          );
 
        -- Calculate this item's total
        v_item_total := (v_base_price + v_extra_price) * v_quantity;
 
        -- Save the item and its price snapshot
        INSERT INTO public.order_items (
            order_id,
            menu_item_id,
            item_name,
            unit_price,
            quantity,
            selected_options,
            notes
        )
        VALUES (
            v_order_id,
            v_menu_item_id,
            v_item_name,
            v_base_price,
            v_quantity,
            v_selected_options,
            v_notes
        );
 
        v_total := v_total + v_item_total;
    END LOOP;
 
    -- Update the final order total
    UPDATE public.orders
    SET total_amount = v_total,
        updated_at = NOW()
    WHERE id = v_order_id;
 
    -- Return order confirmation
    RETURN jsonb_build_object(
        'order_id', v_order_id,
        'tracking_token', v_tracking_token,
        'total_amount', v_total,
        'status', 'received'
    );
END;
$function$
;
 
CREATE OR REPLACE FUNCTION public.create_customer_order_idempotent(p_table_number integer, p_items jsonb, p_client_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_existing record;
  v_result jsonb;
begin
  if p_client_order_id is null then
    raise exception 'client_order_id is required';
  end if;
 
  -- Serialize simultaneous retries that carry the same ID
  perform pg_advisory_xact_lock(hashtext(p_client_order_id::text)::bigint);
 
  -- Seen before? Return the original order instead of creating another
  select id, tracking_token, total_amount, status
  into v_existing
  from public.orders
  where client_order_id = p_client_order_id;
 
  if found then
    return jsonb_build_object(
      'order_id', v_existing.id,
      'tracking_token', v_existing.tracking_token,
      'total_amount', v_existing.total_amount,
      'status', v_existing.status
    );
  end if;
 
  -- New: run the existing, already-tested order function
  v_result := public.create_customer_order(p_table_number, p_items);
 
  update public.orders
  set client_order_id = p_client_order_id
  where id = (v_result->>'order_id')::uuid;
 
  return v_result;
end;
$function$
;
 
CREATE OR REPLACE FUNCTION public.create_service_request(p_table_number integer, p_request_type text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_request_id UUID;
    v_status TEXT;
    v_created BOOLEAN := TRUE;
BEGIN
    -- Validate table number
    IF p_table_number IS NULL
       OR NOT EXISTS (SELECT 1 FROM public.restaurant_tables t WHERE t.table_number = p_table_number) THEN
        RAISE EXCEPTION 'Invalid table number';
    END IF;
 
    -- Validate request type
    IF p_request_type IS NULL
       OR p_request_type NOT IN ('call_waiter', 'request_bill') THEN
        RAISE EXCEPTION 'Invalid service request type';
    END IF;
 
    -- Create a request unless one is already pending
    INSERT INTO public.service_requests (
        table_number,
        request_type
    )
    VALUES (
        p_table_number,
        p_request_type
    )
    ON CONFLICT (table_number, request_type)
        WHERE status = 'pending'
    DO NOTHING
    RETURNING id INTO v_request_id;
 
    -- If a pending request already exists, retrieve it
    IF v_request_id IS NULL THEN
        v_created := FALSE;
 
        SELECT id, status
        INTO v_request_id, v_status
        FROM public.service_requests
        WHERE table_number = p_table_number
          AND request_type = p_request_type
          AND status = 'pending';
    ELSE
        v_status := 'pending';
    END IF;
 
    RETURN jsonb_build_object(
        'request_id', v_request_id,
        'table_number', p_table_number,
        'request_type', p_request_type,
        'status', v_status,
        'created', v_created
    );
END;
$function$
;
 
CREATE OR REPLACE FUNCTION public.get_customer_order_status(p_tracking_token uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT jsonb_build_object(
        'order_id', o.id,
        'table_number', o.table_number,
        'status', o.status,
        'total_amount', o.total_amount,
        'created_at', o.created_at,
        'items', (
            SELECT COALESCE(
                jsonb_agg(
                    jsonb_build_object(
                        'item_name', oi.item_name,
                        'unit_price', oi.unit_price,
                        'quantity', oi.quantity,
                        'selected_options', oi.selected_options,
                        'notes', oi.notes
                    )
                ),
                '[]'::JSONB
            )
            FROM public.order_items oi
            WHERE oi.order_id = o.id
        )
    )
    FROM public.orders o
    WHERE o.tracking_token = p_tracking_token;
$function$
;
 
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = (SELECT auth.uid())
          AND role = 'admin'
    );
$function$
;
 
CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = (SELECT auth.uid())
          AND role IN ('staff', 'admin')
    );
$function$
;
 
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;
 
CREATE OR REPLACE FUNCTION public.set_item_availability(p_item_id uuid, p_available boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (select public.is_staff_or_admin()) then
    raise exception 'Only staff can change availability';
  end if;
 
  update public.menu_items
  set is_available = p_available
  where id = p_item_id;
 
  if not found then
    raise exception 'Menu item not found';
  end if;
end;
$function$
;
 
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  new.updated_at := now();
  return new;
end;
$function$
;
 
CREATE TRIGGER set_menu_items_updated_at BEFORE UPDATE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
 
CREATE TRIGGER set_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
 
create policy "Admins can manage categories" on public.categories as PERMISSIVE for ALL to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
 
create policy "Public can read categories" on public.categories as PERMISSIVE for SELECT to anon, authenticated using (true);
 
create policy "Admins can manage option choices" on public.item_option_choices as PERMISSIVE for ALL to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
 
create policy "Public can read option choices" on public.item_option_choices as PERMISSIVE for SELECT to anon, authenticated using (true);
 
create policy "Admins can manage option groups" on public.item_option_groups as PERMISSIVE for ALL to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
 
create policy "Public can read option groups" on public.item_option_groups as PERMISSIVE for SELECT to anon, authenticated using (true);
 
create policy "Admins can manage menu items" on public.menu_items as PERMISSIVE for ALL to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
 
create policy "Public can read menu items" on public.menu_items as PERMISSIVE for SELECT to anon, authenticated using (true);
 
create policy "Admins can delete menu photos" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'menu-photos'::text) AND is_admin()));
 
create policy "Admins can update menu photos" on storage.objects as PERMISSIVE for UPDATE to authenticated using (((bucket_id = 'menu-photos'::text) AND is_admin())) with check (((bucket_id = 'menu-photos'::text) AND is_admin()));
 
create policy "Admins can upload menu photos" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'menu-photos'::text) AND is_admin()));
 
create policy "Public can view menu photos" on storage.objects as PERMISSIVE for SELECT to anon, authenticated using ((bucket_id = 'menu-photos'::text));
 
create policy "Staff can read order items" on public.order_items as PERMISSIVE for SELECT to authenticated using (( SELECT is_staff_or_admin() AS is_staff_or_admin));
 
create policy "Staff can read orders" on public.orders as PERMISSIVE for SELECT to authenticated using (( SELECT is_staff_or_admin() AS is_staff_or_admin));
 
create policy "Staff can update order status" on public.orders as PERMISSIVE for UPDATE to authenticated using (( SELECT is_staff_or_admin() AS is_staff_or_admin)) with check (( SELECT is_staff_or_admin() AS is_staff_or_admin));
 
create policy "Users can read their own profile" on public.profiles as PERMISSIVE for SELECT to authenticated using ((( SELECT auth.uid() AS uid) = id));
 
create policy "admin manages tables" on public.restaurant_tables as PERMISSIVE for ALL to authenticated using (is_admin()) with check (is_admin());
 
create policy "Staff can read service requests" on public.service_requests as PERMISSIVE for SELECT to authenticated using (( SELECT is_staff_or_admin() AS is_staff_or_admin));
 
create policy "Staff can update service request status" on public.service_requests as PERMISSIVE for UPDATE to authenticated using (( SELECT is_staff_or_admin() AS is_staff_or_admin)) with check (( SELECT is_staff_or_admin() AS is_staff_or_admin));
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.categories to anon;
 
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.categories to authenticated;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.item_option_choices to anon;
 
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.item_option_choices to authenticated;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.item_option_groups to anon;
 
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.item_option_groups to authenticated;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.menu_items to anon;
 
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.menu_items to authenticated;
 
grant REFERENCES, TRIGGER, TRUNCATE on public.order_items to anon;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.order_items to authenticated;
 
grant REFERENCES, TRIGGER, TRUNCATE on public.orders to anon;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.orders to authenticated;
 
grant REFERENCES, TRIGGER, TRUNCATE on public.profiles to anon;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.profiles to authenticated;
 
grant DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE on public.restaurant_tables to authenticated;
 
grant REFERENCES, TRIGGER, TRUNCATE on public.service_requests to anon;
 
grant REFERENCES, SELECT, TRIGGER, TRUNCATE on public.service_requests to authenticated;
 
grant UPDATE (status) on public.orders to authenticated;
 
grant UPDATE (updated_at) on public.orders to authenticated;
 
grant UPDATE (status) on public.service_requests to authenticated;
 
grant execute on function public.create_customer_order to anon;
 
grant execute on function public.create_customer_order to authenticated;
 
grant execute on function public.create_customer_order_idempotent to anon;
 
grant execute on function public.create_customer_order_idempotent to authenticated;
 
grant execute on function public.create_service_request to anon;
 
grant execute on function public.create_service_request to authenticated;
 
grant execute on function public.get_customer_order_status to anon;
 
grant execute on function public.get_customer_order_status to authenticated;
 
grant execute on function public.is_admin to authenticated;
 
grant execute on function public.is_staff_or_admin to authenticated;
 
grant execute on function public.set_item_availability to authenticated;