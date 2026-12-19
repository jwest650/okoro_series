import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_items_format" AS ENUM('print', 'ebook');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('pending', 'paid', 'fulfilled', 'failed', 'cancelled', 'refunded');
  CREATE TYPE "public"."enum_orders_payment_method" AS ENUM('online', 'invoice', 'whatsapp');
  CREATE TYPE "public"."enum_orders_provider" AS ENUM('paystack', 'stripe', 'test');
  CREATE TYPE "public"."enum_orders_currency" AS ENUM('USD', 'GMD', 'GHS', 'NGN', 'SLE');
  CREATE TYPE "public"."enum_orders_commission_status" AS ENUM('none', 'owed', 'paid', 'void');
  CREATE TYPE "public"."enum_download_logs_outcome" AS ENUM('downloaded', 'wrong-email', 'limit', 'locked');
  CREATE TYPE "public"."enum_download_logs_format" AS ENUM('pdf', 'epub');
  CREATE TYPE "public"."enum_books_category" AS ENUM('past-questions', 'essay-summary', 'grammar-lexis');
  CREATE TYPE "public"."enum_books_level" AS ENUM('junior', 'senior', 'final', 'teachers');
  CREATE TYPE "public"."enum_books_cover_color" AS ENUM('ink', 'oxblood', 'forest', 'amber');
  CREATE TYPE "public"."enum_books_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__books_v_version_category" AS ENUM('past-questions', 'essay-summary', 'grammar-lexis');
  CREATE TYPE "public"."enum__books_v_version_level" AS ENUM('junior', 'senior', 'final', 'teachers');
  CREATE TYPE "public"."enum__books_v_version_cover_color" AS ENUM('ink', 'oxblood', 'forest', 'amber');
  CREATE TYPE "public"."enum__books_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_agents_network_reach" AS ENUM('1-5', '6-15', '16+');
  CREATE TYPE "public"."enum_agents_status" AS ENUM('pending', 'approved', 'rejected', 'suspended');
  CREATE TYPE "public"."enum_agents_commission_tier" AS ENUM('standard', 'regional', 'lead');
  CREATE TYPE "public"."enum_commission_payouts_currency" AS ENUM('USD', 'GMD', 'GHS', 'NGN', 'SLE');
  CREATE TYPE "public"."enum_commission_payouts_method" AS ENUM('bank', 'momo', 'cash', 'other');
  CREATE TYPE "public"."enum_talk_packages_format" AS ENUM('in-person', 'online', 'both');
  CREATE TYPE "public"."enum_booking_requests_status" AS ENUM('new', 'quoted', 'confirmed', 'completed', 'declined');
  CREATE TYPE "public"."enum_booking_requests_format" AS ENUM('in-person', 'online', 'unsure');
  CREATE TYPE "public"."enum_posts_category" AS ENUM('tip', 'article', 'update', 'event');
  CREATE TYPE "public"."enum_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__posts_v_version_category" AS ENUM('tip', 'article', 'update', 'event');
  CREATE TYPE "public"."enum__posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_site_settings_socials_platform" AS ENUM('Facebook', 'Instagram', 'X', 'YouTube', 'TikTok', 'LinkedIn');
  CREATE TYPE "public"."enum_site_settings_checkout_mode" AS ENUM('whatsapp', 'online');
  CREATE TABLE "orders_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"book_id" integer,
  	"title" varchar NOT NULL,
  	"format" "enum_orders_items_format" NOT NULL,
  	"quantity" numeric NOT NULL,
  	"unit_price" numeric NOT NULL,
  	"discount_percent" numeric DEFAULT 0,
  	"line_total" numeric NOT NULL
  );
  
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_number" varchar NOT NULL,
  	"status" "enum_orders_status" DEFAULT 'pending' NOT NULL,
  	"payment_method" "enum_orders_payment_method" NOT NULL,
  	"provider" "enum_orders_provider",
  	"provider_reference" varchar,
  	"proforma" boolean DEFAULT false,
  	"customer_name" varchar NOT NULL,
  	"customer_email" varchar NOT NULL,
  	"customer_phone" varchar,
  	"customer_organisation" varchar,
  	"customer_country" varchar NOT NULL,
  	"customer_address" varchar,
  	"customer_notes" varchar,
  	"buyer" varchar,
  	"currency" "enum_orders_currency" NOT NULL,
  	"subtotal" numeric NOT NULL,
  	"discount_total" numeric DEFAULT 0,
  	"total" numeric NOT NULL,
  	"agent_id" integer,
  	"referral_code" varchar,
  	"commission_rate" numeric,
  	"commission_amount" numeric DEFAULT 0,
  	"commission_status" "enum_orders_commission_status" DEFAULT 'none',
  	"commission_payout_id" integer,
  	"paid_at" timestamp(3) with time zone,
  	"links_last_sent_at" timestamp(3) with time zone,
  	"download_version" numeric DEFAULT 0,
  	"downloads_reset_at" timestamp(3) with time zone,
  	"admin_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "download_logs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"summary" varchar,
  	"order_id" integer NOT NULL,
  	"book_id" integer,
  	"outcome" "enum_download_logs_outcome" NOT NULL,
  	"format" "enum_download_logs_format",
  	"country" varchar,
  	"ip" varchar,
  	"user_agent" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "books_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "books_bulk_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"min_quantity" numeric,
  	"discount_percent" numeric
  );
  
  CREATE TABLE "books" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"subtitle" varchar,
  	"category" "enum_books_category",
  	"badge" varchar,
  	"level" "enum_books_level",
  	"cover_id" integer,
  	"cover_color" "enum_books_cover_color" DEFAULT 'ink',
  	"summary" varchar,
  	"description" jsonb,
  	"excerpt" jsonb,
  	"sample_chapter_id" integer,
  	"pages" numeric,
  	"isbn" varchar,
  	"edition" varchar,
  	"print_available" boolean DEFAULT true,
  	"print_price_n_g_n" numeric,
  	"print_price_u_s_d" numeric,
  	"bulk_preset" numeric DEFAULT 20,
  	"ebook_available" boolean DEFAULT false,
  	"ebook_price_n_g_n" numeric,
  	"ebook_price_u_s_d" numeric,
  	"ebook_file_id" integer,
  	"epub_file_id" integer,
  	"featured" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 100,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_books_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "books_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_books_v_version_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_books_v_version_bulk_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"min_quantity" numeric,
  	"discount_percent" numeric,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_books_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_subtitle" varchar,
  	"version_category" "enum__books_v_version_category",
  	"version_badge" varchar,
  	"version_level" "enum__books_v_version_level",
  	"version_cover_id" integer,
  	"version_cover_color" "enum__books_v_version_cover_color" DEFAULT 'ink',
  	"version_summary" varchar,
  	"version_description" jsonb,
  	"version_excerpt" jsonb,
  	"version_sample_chapter_id" integer,
  	"version_pages" numeric,
  	"version_isbn" varchar,
  	"version_edition" varchar,
  	"version_print_available" boolean DEFAULT true,
  	"version_print_price_n_g_n" numeric,
  	"version_print_price_u_s_d" numeric,
  	"version_bulk_preset" numeric DEFAULT 20,
  	"version_ebook_available" boolean DEFAULT false,
  	"version_ebook_price_n_g_n" numeric,
  	"version_ebook_price_u_s_d" numeric,
  	"version_ebook_file_id" integer,
  	"version_epub_file_id" integer,
  	"version_featured" boolean DEFAULT false,
  	"version_sort_order" numeric DEFAULT 100,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__books_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_books_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "ebook_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"prefix" varchar DEFAULT 'ebooks',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "sample_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"prefix" varchar DEFAULT 'samples',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "agents_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "agents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"country" varchar NOT NULL,
  	"city" varchar,
  	"phone" varchar NOT NULL,
  	"whatsapp" varchar,
  	"organisation" varchar,
  	"role" varchar,
  	"network_reach" "enum_agents_network_reach",
  	"years_teaching" numeric,
  	"credentials" varchar,
  	"motivation" varchar,
  	"status" "enum_agents_status" DEFAULT 'pending' NOT NULL,
  	"referral_code" varchar,
  	"commission_tier" "enum_agents_commission_tier" DEFAULT 'standard',
  	"commission_rate" numeric,
  	"show_in_directory" boolean DEFAULT true,
  	"payout_details" varchar,
  	"admin_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "commission_payouts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"agent_id" integer NOT NULL,
  	"paid_on" timestamp(3) with time zone,
  	"amount" numeric,
  	"currency" "enum_commission_payouts_currency",
  	"method" "enum_commission_payouts_method" DEFAULT 'bank',
  	"reference" varchar,
  	"notes" varchar,
  	"notify_agent" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "commission_payouts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"orders_id" integer
  );
  
  CREATE TABLE "talk_packages_outcomes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "talk_packages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tag" varchar,
  	"title" varchar NOT NULL,
  	"slug" varchar,
  	"summary" varchar NOT NULL,
  	"duration" varchar,
  	"audience" varchar,
  	"format" "enum_talk_packages_format" DEFAULT 'both',
  	"price_note" varchar,
  	"highlighted" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 100,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "booking_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reference" varchar,
  	"status" "enum_booking_requests_status" DEFAULT 'new',
  	"organisation" varchar NOT NULL,
  	"contact_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"country" varchar NOT NULL,
  	"city" varchar,
  	"package_id" integer,
  	"exam_window" varchar,
  	"preferred_date" timestamp(3) with time zone,
  	"audience_size" numeric,
  	"format" "enum_booking_requests_format",
  	"message" varchar,
  	"admin_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"category" "enum_posts_category" DEFAULT 'tip',
  	"published_at" timestamp(3) with time zone,
  	"excerpt" varchar,
  	"read_minutes" numeric,
  	"cover_id" integer,
  	"content" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_category" "enum__posts_v_version_category" DEFAULT 'tip',
  	"version_published_at" timestamp(3) with time zone,
  	"version_excerpt" varchar,
  	"version_read_minutes" numeric,
  	"version_cover_id" integer,
  	"version_content" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"prefix" varchar DEFAULT 'media',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"orders_id" integer,
  	"download_logs_id" integer,
  	"books_id" integer,
  	"ebook_files_id" integer,
  	"sample_files_id" integer,
  	"agents_id" integer,
  	"commission_payouts_id" integer,
  	"talk_packages_id" integer,
  	"booking_requests_id" integer,
  	"posts_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"agents_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_settings_credentials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_hero_credentials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"value" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_testimonials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"quote" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar
  );
  
  CREATE TABLE "site_settings_default_bulk_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"min_quantity" numeric NOT NULL,
  	"discount_percent" numeric NOT NULL
  );
  
  CREATE TABLE "site_settings_ebook_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_socials" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_site_settings_socials_platform" NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"author_name" varchar DEFAULT 'Mr. Okoro' NOT NULL,
  	"author_title" varchar DEFAULT 'English Examiner & Author of the Okoro Series',
  	"portrait_id" integer,
  	"short_bio" varchar,
  	"bio" jsonb,
  	"announcement" varchar DEFAULT '2026/2027 Exam Season Bookings Now Open — Available for In-Person School Bootcamps & Virtual Masterclasses',
  	"announcement_link" varchar DEFAULT '/talks#book',
  	"hero_eyebrow" varchar DEFAULT 'Experienced English examiner',
  	"hero_headline" varchar DEFAULT 'Learn how the examiner marks — before the exam.',
  	"hero_subheadline" varchar DEFAULT 'Pre-exam talks for schools, and the Okoro Series of English books and past questions — written from years inside the marking room.',
  	"hero_primary_cta" varchar DEFAULT 'Book Pre-Final Exam Talk',
  	"hero_secondary_cta" varchar DEFAULT 'Order Books in Bulk',
  	"exchange_rates_ghs" numeric,
  	"exchange_rates_gmd" numeric,
  	"exchange_rates_sle" numeric,
  	"exchange_rates_ngn" numeric,
  	"default_commission_rate" numeric DEFAULT 10,
  	"checkout_mode" "enum_site_settings_checkout_mode" DEFAULT 'whatsapp',
  	"delivery_note" varchar DEFAULT 'Delivery of printed books is arranged after you order. We will confirm the delivery cost and timeline by email or WhatsApp. In countries with an agent, your agent may deliver.',
  	"bank_details" varchar,
  	"ebook_link_days" numeric DEFAULT 7,
  	"download_limit" numeric DEFAULT 5,
  	"email" varchar,
  	"phone" varchar,
  	"whatsapp" varchar,
  	"notification_email" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "site_settings_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "site_settings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"books_id" integer
  );
  
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_commission_payout_id_commission_payouts_id_fk" FOREIGN KEY ("commission_payout_id") REFERENCES "public"."commission_payouts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "download_logs" ADD CONSTRAINT "download_logs_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "download_logs" ADD CONSTRAINT "download_logs_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books_highlights" ADD CONSTRAINT "books_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "books_bulk_tiers" ADD CONSTRAINT "books_bulk_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "books" ADD CONSTRAINT "books_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books" ADD CONSTRAINT "books_sample_chapter_id_sample_files_id_fk" FOREIGN KEY ("sample_chapter_id") REFERENCES "public"."sample_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books" ADD CONSTRAINT "books_ebook_file_id_ebook_files_id_fk" FOREIGN KEY ("ebook_file_id") REFERENCES "public"."ebook_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books" ADD CONSTRAINT "books_epub_file_id_ebook_files_id_fk" FOREIGN KEY ("epub_file_id") REFERENCES "public"."ebook_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "books_texts" ADD CONSTRAINT "books_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_books_v_version_highlights" ADD CONSTRAINT "_books_v_version_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_books_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_books_v_version_bulk_tiers" ADD CONSTRAINT "_books_v_version_bulk_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_books_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_books_v" ADD CONSTRAINT "_books_v_parent_id_books_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."books"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_books_v" ADD CONSTRAINT "_books_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_books_v" ADD CONSTRAINT "_books_v_version_sample_chapter_id_sample_files_id_fk" FOREIGN KEY ("version_sample_chapter_id") REFERENCES "public"."sample_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_books_v" ADD CONSTRAINT "_books_v_version_ebook_file_id_ebook_files_id_fk" FOREIGN KEY ("version_ebook_file_id") REFERENCES "public"."ebook_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_books_v" ADD CONSTRAINT "_books_v_version_epub_file_id_ebook_files_id_fk" FOREIGN KEY ("version_epub_file_id") REFERENCES "public"."ebook_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_books_v_texts" ADD CONSTRAINT "_books_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_books_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "agents_sessions" ADD CONSTRAINT "agents_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."agents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commission_payouts" ADD CONSTRAINT "commission_payouts_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "commission_payouts_rels" ADD CONSTRAINT "commission_payouts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."commission_payouts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commission_payouts_rels" ADD CONSTRAINT "commission_payouts_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "talk_packages_outcomes" ADD CONSTRAINT "talk_packages_outcomes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."talk_packages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_package_id_talk_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."talk_packages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_parent_id_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_download_logs_fk" FOREIGN KEY ("download_logs_id") REFERENCES "public"."download_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_books_fk" FOREIGN KEY ("books_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ebook_files_fk" FOREIGN KEY ("ebook_files_id") REFERENCES "public"."ebook_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sample_files_fk" FOREIGN KEY ("sample_files_id") REFERENCES "public"."sample_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_agents_fk" FOREIGN KEY ("agents_id") REFERENCES "public"."agents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_commission_payouts_fk" FOREIGN KEY ("commission_payouts_id") REFERENCES "public"."commission_payouts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_talk_packages_fk" FOREIGN KEY ("talk_packages_id") REFERENCES "public"."talk_packages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_booking_requests_fk" FOREIGN KEY ("booking_requests_id") REFERENCES "public"."booking_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_agents_fk" FOREIGN KEY ("agents_id") REFERENCES "public"."agents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_credentials" ADD CONSTRAINT "site_settings_credentials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_hero_credentials" ADD CONSTRAINT "site_settings_hero_credentials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_stats" ADD CONSTRAINT "site_settings_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_testimonials" ADD CONSTRAINT "site_settings_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_default_bulk_tiers" ADD CONSTRAINT "site_settings_default_bulk_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_ebook_tags" ADD CONSTRAINT "site_settings_ebook_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_socials" ADD CONSTRAINT "site_settings_socials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings_texts" ADD CONSTRAINT "site_settings_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_rels" ADD CONSTRAINT "site_settings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_rels" ADD CONSTRAINT "site_settings_rels_books_fk" FOREIGN KEY ("books_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "orders_items_order_idx" ON "orders_items" USING btree ("_order");
  CREATE INDEX "orders_items_parent_id_idx" ON "orders_items" USING btree ("_parent_id");
  CREATE INDEX "orders_items_book_idx" ON "orders_items" USING btree ("book_id");
  CREATE UNIQUE INDEX "orders_order_number_idx" ON "orders" USING btree ("order_number");
  CREATE INDEX "orders_provider_reference_idx" ON "orders" USING btree ("provider_reference");
  CREATE INDEX "orders_agent_idx" ON "orders" USING btree ("agent_id");
  CREATE INDEX "orders_commission_payout_idx" ON "orders" USING btree ("commission_payout_id");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "download_logs_order_idx" ON "download_logs" USING btree ("order_id");
  CREATE INDEX "download_logs_book_idx" ON "download_logs" USING btree ("book_id");
  CREATE INDEX "download_logs_outcome_idx" ON "download_logs" USING btree ("outcome");
  CREATE INDEX "download_logs_updated_at_idx" ON "download_logs" USING btree ("updated_at");
  CREATE INDEX "download_logs_created_at_idx" ON "download_logs" USING btree ("created_at");
  CREATE INDEX "books_highlights_order_idx" ON "books_highlights" USING btree ("_order");
  CREATE INDEX "books_highlights_parent_id_idx" ON "books_highlights" USING btree ("_parent_id");
  CREATE INDEX "books_bulk_tiers_order_idx" ON "books_bulk_tiers" USING btree ("_order");
  CREATE INDEX "books_bulk_tiers_parent_id_idx" ON "books_bulk_tiers" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "books_slug_idx" ON "books" USING btree ("slug");
  CREATE INDEX "books_cover_idx" ON "books" USING btree ("cover_id");
  CREATE INDEX "books_sample_chapter_idx" ON "books" USING btree ("sample_chapter_id");
  CREATE INDEX "books_ebook_file_idx" ON "books" USING btree ("ebook_file_id");
  CREATE INDEX "books_epub_file_idx" ON "books" USING btree ("epub_file_id");
  CREATE INDEX "books_updated_at_idx" ON "books" USING btree ("updated_at");
  CREATE INDEX "books_created_at_idx" ON "books" USING btree ("created_at");
  CREATE INDEX "books__status_idx" ON "books" USING btree ("_status");
  CREATE INDEX "books_texts_order_parent" ON "books_texts" USING btree ("order","parent_id");
  CREATE INDEX "_books_v_version_highlights_order_idx" ON "_books_v_version_highlights" USING btree ("_order");
  CREATE INDEX "_books_v_version_highlights_parent_id_idx" ON "_books_v_version_highlights" USING btree ("_parent_id");
  CREATE INDEX "_books_v_version_bulk_tiers_order_idx" ON "_books_v_version_bulk_tiers" USING btree ("_order");
  CREATE INDEX "_books_v_version_bulk_tiers_parent_id_idx" ON "_books_v_version_bulk_tiers" USING btree ("_parent_id");
  CREATE INDEX "_books_v_parent_idx" ON "_books_v" USING btree ("parent_id");
  CREATE INDEX "_books_v_version_version_slug_idx" ON "_books_v" USING btree ("version_slug");
  CREATE INDEX "_books_v_version_version_cover_idx" ON "_books_v" USING btree ("version_cover_id");
  CREATE INDEX "_books_v_version_version_sample_chapter_idx" ON "_books_v" USING btree ("version_sample_chapter_id");
  CREATE INDEX "_books_v_version_version_ebook_file_idx" ON "_books_v" USING btree ("version_ebook_file_id");
  CREATE INDEX "_books_v_version_version_epub_file_idx" ON "_books_v" USING btree ("version_epub_file_id");
  CREATE INDEX "_books_v_version_version_updated_at_idx" ON "_books_v" USING btree ("version_updated_at");
  CREATE INDEX "_books_v_version_version_created_at_idx" ON "_books_v" USING btree ("version_created_at");
  CREATE INDEX "_books_v_version_version__status_idx" ON "_books_v" USING btree ("version__status");
  CREATE INDEX "_books_v_created_at_idx" ON "_books_v" USING btree ("created_at");
  CREATE INDEX "_books_v_updated_at_idx" ON "_books_v" USING btree ("updated_at");
  CREATE INDEX "_books_v_latest_idx" ON "_books_v" USING btree ("latest");
  CREATE INDEX "_books_v_texts_order_parent" ON "_books_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "ebook_files_updated_at_idx" ON "ebook_files" USING btree ("updated_at");
  CREATE INDEX "ebook_files_created_at_idx" ON "ebook_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "ebook_files_filename_idx" ON "ebook_files" USING btree ("filename");
  CREATE INDEX "sample_files_updated_at_idx" ON "sample_files" USING btree ("updated_at");
  CREATE INDEX "sample_files_created_at_idx" ON "sample_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "sample_files_filename_idx" ON "sample_files" USING btree ("filename");
  CREATE INDEX "agents_sessions_order_idx" ON "agents_sessions" USING btree ("_order");
  CREATE INDEX "agents_sessions_parent_id_idx" ON "agents_sessions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "agents_referral_code_idx" ON "agents" USING btree ("referral_code");
  CREATE INDEX "agents_updated_at_idx" ON "agents" USING btree ("updated_at");
  CREATE INDEX "agents_created_at_idx" ON "agents" USING btree ("created_at");
  CREATE UNIQUE INDEX "agents_email_idx" ON "agents" USING btree ("email");
  CREATE INDEX "commission_payouts_agent_idx" ON "commission_payouts" USING btree ("agent_id");
  CREATE INDEX "commission_payouts_updated_at_idx" ON "commission_payouts" USING btree ("updated_at");
  CREATE INDEX "commission_payouts_created_at_idx" ON "commission_payouts" USING btree ("created_at");
  CREATE INDEX "commission_payouts_rels_order_idx" ON "commission_payouts_rels" USING btree ("order");
  CREATE INDEX "commission_payouts_rels_parent_idx" ON "commission_payouts_rels" USING btree ("parent_id");
  CREATE INDEX "commission_payouts_rels_path_idx" ON "commission_payouts_rels" USING btree ("path");
  CREATE INDEX "commission_payouts_rels_orders_id_idx" ON "commission_payouts_rels" USING btree ("orders_id");
  CREATE INDEX "talk_packages_outcomes_order_idx" ON "talk_packages_outcomes" USING btree ("_order");
  CREATE INDEX "talk_packages_outcomes_parent_id_idx" ON "talk_packages_outcomes" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "talk_packages_slug_idx" ON "talk_packages" USING btree ("slug");
  CREATE INDEX "talk_packages_updated_at_idx" ON "talk_packages" USING btree ("updated_at");
  CREATE INDEX "talk_packages_created_at_idx" ON "talk_packages" USING btree ("created_at");
  CREATE UNIQUE INDEX "booking_requests_reference_idx" ON "booking_requests" USING btree ("reference");
  CREATE INDEX "booking_requests_package_idx" ON "booking_requests" USING btree ("package_id");
  CREATE INDEX "booking_requests_updated_at_idx" ON "booking_requests" USING btree ("updated_at");
  CREATE INDEX "booking_requests_created_at_idx" ON "booking_requests" USING btree ("created_at");
  CREATE UNIQUE INDEX "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX "posts_cover_idx" ON "posts" USING btree ("cover_id");
  CREATE INDEX "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");
  CREATE INDEX "posts__status_idx" ON "posts" USING btree ("_status");
  CREATE INDEX "_posts_v_parent_idx" ON "_posts_v" USING btree ("parent_id");
  CREATE INDEX "_posts_v_version_version_slug_idx" ON "_posts_v" USING btree ("version_slug");
  CREATE INDEX "_posts_v_version_version_cover_idx" ON "_posts_v" USING btree ("version_cover_id");
  CREATE INDEX "_posts_v_version_version_updated_at_idx" ON "_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_posts_v_version_version_created_at_idx" ON "_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_posts_v_version_version__status_idx" ON "_posts_v" USING btree ("version__status");
  CREATE INDEX "_posts_v_created_at_idx" ON "_posts_v" USING btree ("created_at");
  CREATE INDEX "_posts_v_updated_at_idx" ON "_posts_v" USING btree ("updated_at");
  CREATE INDEX "_posts_v_latest_idx" ON "_posts_v" USING btree ("latest");
  CREATE INDEX "_posts_v_autosave_idx" ON "_posts_v" USING btree ("autosave");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_download_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("download_logs_id");
  CREATE INDEX "payload_locked_documents_rels_books_id_idx" ON "payload_locked_documents_rels" USING btree ("books_id");
  CREATE INDEX "payload_locked_documents_rels_ebook_files_id_idx" ON "payload_locked_documents_rels" USING btree ("ebook_files_id");
  CREATE INDEX "payload_locked_documents_rels_sample_files_id_idx" ON "payload_locked_documents_rels" USING btree ("sample_files_id");
  CREATE INDEX "payload_locked_documents_rels_agents_id_idx" ON "payload_locked_documents_rels" USING btree ("agents_id");
  CREATE INDEX "payload_locked_documents_rels_commission_payouts_id_idx" ON "payload_locked_documents_rels" USING btree ("commission_payouts_id");
  CREATE INDEX "payload_locked_documents_rels_talk_packages_id_idx" ON "payload_locked_documents_rels" USING btree ("talk_packages_id");
  CREATE INDEX "payload_locked_documents_rels_booking_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("booking_requests_id");
  CREATE INDEX "payload_locked_documents_rels_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("posts_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_agents_id_idx" ON "payload_preferences_rels" USING btree ("agents_id");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "site_settings_credentials_order_idx" ON "site_settings_credentials" USING btree ("_order");
  CREATE INDEX "site_settings_credentials_parent_id_idx" ON "site_settings_credentials" USING btree ("_parent_id");
  CREATE INDEX "site_settings_hero_credentials_order_idx" ON "site_settings_hero_credentials" USING btree ("_order");
  CREATE INDEX "site_settings_hero_credentials_parent_id_idx" ON "site_settings_hero_credentials" USING btree ("_parent_id");
  CREATE INDEX "site_settings_stats_order_idx" ON "site_settings_stats" USING btree ("_order");
  CREATE INDEX "site_settings_stats_parent_id_idx" ON "site_settings_stats" USING btree ("_parent_id");
  CREATE INDEX "site_settings_testimonials_order_idx" ON "site_settings_testimonials" USING btree ("_order");
  CREATE INDEX "site_settings_testimonials_parent_id_idx" ON "site_settings_testimonials" USING btree ("_parent_id");
  CREATE INDEX "site_settings_default_bulk_tiers_order_idx" ON "site_settings_default_bulk_tiers" USING btree ("_order");
  CREATE INDEX "site_settings_default_bulk_tiers_parent_id_idx" ON "site_settings_default_bulk_tiers" USING btree ("_parent_id");
  CREATE INDEX "site_settings_ebook_tags_order_idx" ON "site_settings_ebook_tags" USING btree ("_order");
  CREATE INDEX "site_settings_ebook_tags_parent_id_idx" ON "site_settings_ebook_tags" USING btree ("_parent_id");
  CREATE INDEX "site_settings_socials_order_idx" ON "site_settings_socials" USING btree ("_order");
  CREATE INDEX "site_settings_socials_parent_id_idx" ON "site_settings_socials" USING btree ("_parent_id");
  CREATE INDEX "site_settings_portrait_idx" ON "site_settings" USING btree ("portrait_id");
  CREATE INDEX "site_settings_texts_order_parent" ON "site_settings_texts" USING btree ("order","parent_id");
  CREATE INDEX "site_settings_rels_order_idx" ON "site_settings_rels" USING btree ("order");
  CREATE INDEX "site_settings_rels_parent_idx" ON "site_settings_rels" USING btree ("parent_id");
  CREATE INDEX "site_settings_rels_path_idx" ON "site_settings_rels" USING btree ("path");
  CREATE INDEX "site_settings_rels_books_id_idx" ON "site_settings_rels" USING btree ("books_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "orders_items" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "download_logs" CASCADE;
  DROP TABLE "books_highlights" CASCADE;
  DROP TABLE "books_bulk_tiers" CASCADE;
  DROP TABLE "books" CASCADE;
  DROP TABLE "books_texts" CASCADE;
  DROP TABLE "_books_v_version_highlights" CASCADE;
  DROP TABLE "_books_v_version_bulk_tiers" CASCADE;
  DROP TABLE "_books_v" CASCADE;
  DROP TABLE "_books_v_texts" CASCADE;
  DROP TABLE "ebook_files" CASCADE;
  DROP TABLE "sample_files" CASCADE;
  DROP TABLE "agents_sessions" CASCADE;
  DROP TABLE "agents" CASCADE;
  DROP TABLE "commission_payouts" CASCADE;
  DROP TABLE "commission_payouts_rels" CASCADE;
  DROP TABLE "talk_packages_outcomes" CASCADE;
  DROP TABLE "talk_packages" CASCADE;
  DROP TABLE "booking_requests" CASCADE;
  DROP TABLE "posts" CASCADE;
  DROP TABLE "_posts_v" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "site_settings_credentials" CASCADE;
  DROP TABLE "site_settings_hero_credentials" CASCADE;
  DROP TABLE "site_settings_stats" CASCADE;
  DROP TABLE "site_settings_testimonials" CASCADE;
  DROP TABLE "site_settings_default_bulk_tiers" CASCADE;
  DROP TABLE "site_settings_ebook_tags" CASCADE;
  DROP TABLE "site_settings_socials" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "site_settings_texts" CASCADE;
  DROP TABLE "site_settings_rels" CASCADE;
  DROP TYPE "public"."enum_orders_items_format";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_payment_method";
  DROP TYPE "public"."enum_orders_provider";
  DROP TYPE "public"."enum_orders_currency";
  DROP TYPE "public"."enum_orders_commission_status";
  DROP TYPE "public"."enum_download_logs_outcome";
  DROP TYPE "public"."enum_download_logs_format";
  DROP TYPE "public"."enum_books_category";
  DROP TYPE "public"."enum_books_level";
  DROP TYPE "public"."enum_books_cover_color";
  DROP TYPE "public"."enum_books_status";
  DROP TYPE "public"."enum__books_v_version_category";
  DROP TYPE "public"."enum__books_v_version_level";
  DROP TYPE "public"."enum__books_v_version_cover_color";
  DROP TYPE "public"."enum__books_v_version_status";
  DROP TYPE "public"."enum_agents_network_reach";
  DROP TYPE "public"."enum_agents_status";
  DROP TYPE "public"."enum_agents_commission_tier";
  DROP TYPE "public"."enum_commission_payouts_currency";
  DROP TYPE "public"."enum_commission_payouts_method";
  DROP TYPE "public"."enum_talk_packages_format";
  DROP TYPE "public"."enum_booking_requests_status";
  DROP TYPE "public"."enum_booking_requests_format";
  DROP TYPE "public"."enum_posts_category";
  DROP TYPE "public"."enum_posts_status";
  DROP TYPE "public"."enum__posts_v_version_category";
  DROP TYPE "public"."enum__posts_v_version_status";
  DROP TYPE "public"."enum_site_settings_socials_platform";
  DROP TYPE "public"."enum_site_settings_checkout_mode";`)
}
