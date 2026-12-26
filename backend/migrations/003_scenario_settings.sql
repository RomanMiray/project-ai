ALTER TABLE scenarios
    ADD COLUMN media_type TEXT NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo', 'video')),
    ADD COLUMN provider TEXT NOT NULL DEFAULT '',
    ADD COLUMN model TEXT NOT NULL DEFAULT '',
    ADD COLUMN settings JSONB;

UPDATE scenarios SET settings = jsonb_build_object(
    'formats', jsonb_build_array(aspect_ratio),
    'fields', jsonb_build_array(jsonb_build_object(
        'key', 'photos', 'label', 'Исходные фотографии', 'kind', 'photo',
        'required', true, 'count', photo_count
    )),
    'shots', '[]'::jsonb,
    'duration', NULL::integer
);
