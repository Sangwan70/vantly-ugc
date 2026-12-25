-- Migration: register omnihuman-1.5 (now live on the loose surface) in
-- public.models, so generation_jobs.model_slug FK resolves. Without it every
-- generate_video job with model "omnihuman-1.5" fails at insert with
-- "Failed to create job" (DATABASE_ERROR).
--
-- Same pattern as 20260911120000_loose_surface_models.sql: routing/labelling
-- only — pricing lives in packages/schema/src/v2/models.ts — so is_active=false
-- keeps check_pricing_coverage() from requiring a model_pricing row.

INSERT INTO public.models (
  slug,
  display_name,
  description,
  media_type,
  provider_slug,
  provider_model_id,
  supports_text_to_video,
  supports_image_to_video,
  supports_text_to_image,
  max_duration_seconds,
  max_resolution,
  is_active
) VALUES (
  'omnihuman-1.5',
  'OmniHuman 1.5 (loose surface)',
  'Audio-driven lip sync for generate_video: one photo of a person plus one voice track (1 to 35 s), the clip as long as the audio. See packages/schema/src/v2/models.ts; pricing lives there, not in model_pricing.',
  'video',
  'evolink',
  'omnihuman-1.5',
  false, true, false,
  35, '720p', false
)
ON CONFLICT (slug) DO NOTHING;
