CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    role        VARCHAR(20)  NOT NULL CHECK (role IN ('ADMIN', 'WORKER')),
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE pitches (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(150)  NOT NULL,
    description     TEXT,
    price_per_hour  NUMERIC(12,2) NOT NULL CHECK (price_per_hour > 0),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE TABLE reservations (
    id              BIGSERIAL PRIMARY KEY,
    pitch_id        BIGINT       NOT NULL,
    client_name     VARCHAR(150) NOT NULL,
    client_phone    VARCHAR(50)  NOT NULL,
    start_time      TIMESTAMPTZ  NOT NULL,
    end_time        TIMESTAMPTZ  NOT NULL,
    total_price     NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
    payment_status  VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                    CHECK (payment_status IN ('PENDING', 'DEPOSIT_PAID', 'PAID')),
    is_completed    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT reservations_time_order CHECK (end_time > start_time),
    CONSTRAINT reservations_pitch_fk FOREIGN KEY (pitch_id)
        REFERENCES pitches (id) ON DELETE RESTRICT
);

CREATE INDEX idx_reservations_pitch_time
    ON reservations (pitch_id, start_time, end_time);
CREATE INDEX idx_reservations_live
    ON reservations (start_time, end_time, is_completed);

ALTER TABLE reservations
    ADD CONSTRAINT reservations_no_overlap
    EXCLUDE USING gist (
        pitch_id WITH =,
        tstzrange(start_time, end_time, '[)') WITH &&
    )
    WHERE (is_completed = false);
