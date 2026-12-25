CREATE TABLE scenarios (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    section TEXT NOT NULL DEFAULT 'new' CHECK (section IN ('new', 'popular')),
    prompt TEXT NOT NULL,
    photo_count INTEGER NOT NULL DEFAULT 1 CHECK (photo_count BETWEEN 1 AND 6),
    aspect_ratio TEXT NOT NULL DEFAULT '3:4',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    cover BYTEA NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX scenarios_catalog_idx ON scenarios (published, section, created_at DESC, id);
CREATE INDEX scenarios_category_idx ON scenarios (category);
